<template>
    <div>
        <a-upload
            :file-list="uploadFileMap[item.prop] || []"
            v-bind="item.options"
            :list-type="item.options?.listType || 'picture-card'"
            :before-upload="(file) => handleBeforeUpload(item, file)"
            :custom-request="handleCustomRequest"
            @change="handleUploadChange(item, $event)"
            @remove="handleUploadRemove(item, $event)"
            @preview="handleUploadPreview(item, $event)"
        >
            <template v-if="item.options?.slotButton">
                <slot :name="item.options.slotButton"></slot>
            </template>
            <template v-else>
                <div v-if="(item.options?.listType || 'picture-card') === 'picture-card'">
                    <plus-outlined />
                    <div style="margin-top: 8px">
                        上传
                    </div>
                </div>
                <a-button v-else>
                    <upload-outlined />
                    上传
                </a-button>
            </template>
        </a-upload>
        <!-- 手动上传按钮 - 仅当有文件且未全部上传成功时显示 -->
        <a-button
            v-if="item.options?.autoUpload === false && (uploadFileMap[item.prop] || []).length > 0 && !uploadSuccessMap[item.prop]"
            style="margin-top:8px"
            @click="handleManualUpload(item)"
        >
            开始上传
        </a-button>
        <!-- 图片预览 - a-image 原生预览，支持缩放/旋转，全屏居中 -->
        <a-image
            v-if="previewImage"
            :src="previewImage"
            :preview="{ visible: previewVisible, onVisibleChange: (v) => previewVisible = v }"
            style="width: 0; height: 0; overflow: hidden;"
        />
    </div>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue';
import { PlusOutlined, UploadOutlined } from '@ant-design/icons-vue'
import { createApi } from '@/hooks/useApi'

const props = defineProps({
    item: {
        type: Object,
        required: true
    },
    value: {
        type: [String, Number, Array, Object],
        default: ''
    }
})

const emit = defineEmits(['update:value'])

const uploadFileMap = ref({})
const uploadSuccessMap = ref({})
const manualUploading = ref({})
const previewVisible = ref(false)
const previewImage = ref('')

// 编辑已有数据时，将 value 初始化为上传文件列表
watch(
    () => props.value,
    (value) => {
        const prop = props.item.prop
        if (value === '' || value === undefined || value === null) return
        if ((uploadFileMap.value[prop] || []).length > 0) return

        const files = normalizeValueToFiles(value)
        if (files.length > 0) {
            uploadFileMap.value[prop] = files
            uploadSuccessMap.value[prop] = true
        }
    },
    { immediate: true }
)

function normalizeValueToFiles(value) {
    if (Array.isArray(value)) {
        return value.filter(v => v).map((v, index) => fileFromValue(v, index))
    }
    if (typeof value === 'string' && value) {
        return [fileFromValue(value, 0)]
    }
    if (value && typeof value === 'object' && value.url) {
        return [fileFromValue(value, 0)]
    }
    return []
}

function fileFromValue(value, index) {
    const url = typeof value === 'string' ? value : (value.url || value)
    const name = typeof value === 'string'
        ? (url.split('/').pop() || url)
        : (value.name || url)
    return {
        uid: typeof value === 'object' && value.uid ? value.uid : `existing-${index}`,
        name,
        url,
        status: 'done'
    }
}

// 上传前处理
function handleBeforeUpload(item, file) {
    const prop = item.prop
    if (!uploadFileMap.value[prop]) {
        uploadFileMap.value[prop] = []
    }
    // 手动模式：添加文件并阻止自动上传
    if (item.options?.autoUpload === false) {
        uploadSuccessMap.value[prop] = false
        const newFile = {
            originFileObj: file,
            name: file.name,
            uid: file.uid || Date.now(),
            size: file.size,
            type: file.type,
            status: 'ready'
        }
        const hasExistingDone = (uploadFileMap.value[prop] || []).some(f => f.status === 'done')
        if (item.options?.maxCount === 1 || hasExistingDone) {
            uploadFileMap.value[prop] = [newFile]
        } else {
            uploadFileMap.value[prop] = [...uploadFileMap.value[prop], newFile]
        }
        return false
    }
    return true
}

// 使用 createApi 统一上传，上传成功后调用 onUploadSuccess
async function uploadAndNotify({ file, action }) {
    // 支持 onBeforeUpload 回调动态修改 URL
    let uploadUrl = action || '/upload'
    if (typeof props.item.options?.onBeforeUpload === 'function') {
        const newAction = props.item.options.onBeforeUpload(file)
        if (newAction && typeof newAction === 'string') {
            uploadUrl = newAction
        }
    }

    const uploadApi = createApi({ upload: uploadUrl })
    const formData = new FormData()
    formData.append('file', file)
    const result = await uploadApi.upload(formData)

    // 上传成功后统一交给 onUploadSuccess 处理
    if (typeof props.item.onUploadSuccess === 'function') {
        const value = await props.item.onUploadSuccess(result)
        emit('update:value', value)
    }
    return result
}

// 自定义上传请求（自动模式由 Ant Design 调用）
// 只负责发起上传请求，文件列表由 handleUploadChange（change 事件）统一维护，
// 避免两处同时操作 uploadFileMap 导致同一 uid 文件重复出现（Duplicate keys 警告）
function handleCustomRequest(options) {
    const { file, onProgress, onSuccess, onError } = options
    const prop = props.item.prop

    if (onProgress) {
        onProgress({ percent: 0 })
    }

    uploadAndNotify({ file: file.originFileObj || file, action: props.item.options?.action })
        .then((result) => {
            uploadSuccessMap.value[prop] = true
            if (onProgress) {
                onProgress({ percent: 100 })
            }
            if (onSuccess) {
                onSuccess(result, file)
            }
        })
        .catch((error) => {
            if (onError) {
                onError(error)
            }
        })

    return {
        abort() {}
    }
}

// 手动触发上传
async function handleManualUpload(item) {
    const prop = item.prop
    if (manualUploading.value[prop]) return
    manualUploading.value[prop] = true

    const files = uploadFileMap.value[prop] || []
    const readyFiles = files.filter(f => f.status === 'ready' || f.status === 'error')
    if (readyFiles.length === 0) {
        manualUploading.value[prop] = false
        return
    }

    // 状态改为上传中
    uploadFileMap.value[prop] = files.map(f =>
        (f.status === 'ready' || f.status === 'error') ? { ...f, status: 'uploading' } : f
    )

    // 逐个上传，每个成功文件都调用 uploadAndNotify（内部已处理 onUploadSuccess）
    let allSuccess = true
    for (const file of readyFiles) {
        try {
            const result = await uploadAndNotify({ file: file.originFileObj || file, action: item.options?.action })
            uploadFileMap.value[prop] = uploadFileMap.value[prop].map(f =>
                f.uid === file.uid ? { ...f, status: 'done', response: result } : f
            )
        } catch (error) {
            allSuccess = false
            uploadFileMap.value[prop] = uploadFileMap.value[prop].map(f =>
                f.uid === file.uid ? { ...f, status: 'error' } : f
            )
            console.error(`文件 ${file.name} 上传失败:`, error)
        }
    }

    uploadSuccessMap.value[prop] = allSuccess
    manualUploading.value[prop] = false
}

// 上传文件变化处理（仅自动模式使用，仅更新文件列表）
function handleUploadChange(item, info) {
    if (item.options?.autoUpload === false) return
    uploadFileMap.value[item.prop] = info.fileList
}

// 删除文件
function handleUploadRemove(item, file) {
    const prop = item.prop
    const newList = (uploadFileMap.value[prop] || []).filter(f => f.uid !== file.uid)
    uploadFileMap.value[prop] = newList

    // 对外暴露 onUploadRemove 回调，由使用者自行处理绑定值/业务数据
    if (typeof item.onUploadRemove === 'function') {
        item.onUploadRemove({ file, newList })
    }
    return false
}

// 预览处理
function handleUploadPreview(_item, file) {
    previewImage.value = file.url || (file.originFileObj ? URL.createObjectURL(file.originFileObj) : file.thumbUrl)
    previewVisible.value = true
}
</script>