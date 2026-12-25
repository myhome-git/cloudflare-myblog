<template>
    <div>
        <el-upload
            :file-list="uploadFileMap[item.prop] || []"
            v-bind="uploadOptions"
            :list-type="listType"
            :auto-upload="isAutoUpload"
            :before-upload="(file) => handleBeforeUpload(item, file)"
            :http-request="handleCustomRequest"
            :on-change="(file, files) => handleUploadChange(item, file, files)"
            :on-remove="(file) => handleUploadRemove(item, file)"
            :on-preview="(file) => handleUploadPreview(file)"
        >
            <template v-if="item.options?.slotButton">
                <slot :name="item.options.slotButton"></slot>
            </template>
            <template v-else>
                <div v-if="listType === 'picture-card'">
                    <el-icon>
                        <Plus />
                    </el-icon>
                    <div style="margin-top: 8px">
                        上传
                    </div>
                </div>
                <el-button v-else>
                    <el-icon>
                        <Upload />
                    </el-icon>
                    上传
                </el-button>
            </template>
        </el-upload>
        <!-- 手动上传按钮 - 仅当有文件且未全部上传成功时显示 -->
        <el-button
            v-if="item.options?.autoUpload === false && (uploadFileMap[item.prop] || []).length > 0 && !uploadSuccessMap[item.prop]"
            style="margin-top:8px"
            @click="handleManualUpload(item)"
        >
            开始上传
        </el-button>
        <!-- 图片预览：复用 el-image 自带的预览层（缩放 / 旋转 / 全屏居中） -->
        <el-image
            ref="previewImageRef"
            :src="previewImage"
            :preview-src-list="previewSrcList"
            :initial-index="0"
            preview-teleported
            fit="contain"
            style="width: 0; height: 0; overflow: hidden;"
        />
    </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch, nextTick } from 'vue';
import { Plus, Upload } from '@element-plus/icons-vue'
import { normalizeValueToFiles, uploadAndNotify } from './uploadHelpers'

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

const uploadFileMap = ref<Record<string, any[]>>({})
const uploadSuccessMap = ref<Record<string, boolean>>({})
const manualUploading = ref<Record<string, boolean>>({})
const previewImage = ref('')
const previewImageRef = ref<any>(null)
const previewSrcList = computed(() => (previewImage.value ? [previewImage.value] : []))

const listType = computed(() => props.item.options?.listType || 'picture-card')
const isAutoUpload = computed(() => props.item.options?.autoUpload !== false)

/** antd 的上传配置 → el-upload 认的属性（其余不认识的键不透传） */
const uploadOptions = computed(() => {
    const source = props.item.options || {}
    const result: Record<string, any> = {}
    if (source.accept) { result.accept = source.accept }
    if (source.multiple) { result.multiple = source.multiple }
    if (source.disabled) { result.disabled = source.disabled }
    if (source.name) { result.name = source.name }
    const limit = source.limit ?? source.maxCount
    if (limit) { result.limit = limit }
    return result
})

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

/** 手动模式下 el-upload 不会自动发请求，文件只登记到列表里 */
function handleBeforeUpload(item: any, _file: any) {
    if (item.options?.autoUpload === false) {
        const limit = item.options?.limit ?? item.options?.maxCount
        if (limit && (uploadFileMap.value[item.prop] || []).length >= limit) {
            return false
        }
    }
    return true
}

/** 自定义上传：交给我们自己的 createApi 发请求 */
function handleCustomRequest(options: any) {
    return uploadAndNotify({ item: props.item, file: options.file, emit })
        .then((result) => {
            uploadSuccessMap.value[props.item.prop] = true
            return result
        })
}

// 手动触发上传
async function handleManualUpload(item: any) {
    const prop = item.prop
    if (manualUploading.value[prop]) return
    manualUploading.value[prop] = true

    const files = uploadFileMap.value[prop] || []
    const readyFiles = files.filter((f) => f.status === 'ready' || f.status === 'fail' || f.status === 'error')
    if (readyFiles.length === 0) {
        manualUploading.value[prop] = false
        return
    }

    // 状态改为上传中
    uploadFileMap.value[prop] = files.map((f) =>
        readyFiles.includes(f) ? { ...f, status: 'uploading' } : f
    )

    let allSuccess = true
    for (const file of readyFiles) {
        try {
            const result = await uploadAndNotify({ item, file: file.raw || file, emit })
            uploadFileMap.value[prop] = uploadFileMap.value[prop].map((f) =>
                f.uid === file.uid ? { ...f, status: 'success', response: result } : f
            )
        } catch (error) {
            allSuccess = false
            uploadFileMap.value[prop] = uploadFileMap.value[prop].map((f) =>
                f.uid === file.uid ? { ...f, status: 'fail' } : f
            )
            console.error(`文件 ${file.name} 上传失败:`, error)
        }
    }

    uploadSuccessMap.value[prop] = allSuccess
    manualUploading.value[prop] = false
}

/** 文件列表变化：以 el-upload 回传的列表为准（含状态流转） */
function handleUploadChange(item: any, file: any, files: any[]) {
    const prop = item.prop
    uploadFileMap.value[prop] = [...(files || [])]
    if (file?.status === 'success') {
        uploadSuccessMap.value[prop] = true
    } else if (item.options?.autoUpload === false) {
        uploadSuccessMap.value[prop] = false
    }
}

// 删除文件
function handleUploadRemove(item: any, file: any) {
    const prop = item.prop
    const newList = (uploadFileMap.value[prop] || []).filter((f) => f.uid !== file.uid)
    uploadFileMap.value[prop] = newList

    // 对外暴露 onUploadRemove 回调，由使用者自行处理绑定值/业务数据
    if (typeof item.onUploadRemove === 'function') {
        item.onUploadRemove({ file, newList })
    }
}

// 预览处理：交给 el-image 的预览层
function handleUploadPreview(file: any) {
    previewImage.value = file.url || (file.raw ? URL.createObjectURL(file.raw) : '')
    nextTick(() => {
        previewImageRef.value?.showPreview?.()
    })
}
</script>
