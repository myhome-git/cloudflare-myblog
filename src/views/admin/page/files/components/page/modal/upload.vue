<script setup>
import { ref, computed } from 'vue'
import { message } from 'ant-design-vue'
import { InboxOutlined } from '@ant-design/icons-vue'
import { initModal } from '@/hooks/useModal'
import { formatFileSize, uploadFile } from '@/hooks/useUploadFile'

/**
 * 上传弹窗
 *
 * 交互：拖入/选择文件 → 自动按顺序逐个上传（大文件走分片直传）→ 全部结束后点「确定」关闭。
 * 上传中「确定」被禁用，避免误关闭导致看不到失败项。
 */

const queue = ref([])
const uploading = ref(false)

/** 单文件上限（登录时接口下发），仅用于提示文案 */
const maxSizeText = computed(() => {
    const value = Number(sessionStorage.getItem('file_upload_max_size'))
    return Number.isFinite(value) && value > 0 ? formatFileSize(value) : '由服务端控制'
})

// 串行队列：多个文件依次上传，避免并发分片把带宽与请求数打满
let chain = Promise.resolve()

/**
 * 追加一条待上传记录
 * @param {File} file
 * @returns {object} 队列项
 */
function createItem(file) {
    const item = {
        uid: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        name: file.name,
        sizeText: formatFileSize(file.size),
        percent: 0,
        status: 'active',
        error: ''
    }
    queue.value = [...queue.value, item]
    return item
}

/**
 * 上传单个队列项
 * @param {object} item 队列项
 * @param {File} file 源文件
 */
async function runItem(item, file) {
    uploading.value = true
    try {
        await uploadFile(file, {
            onProgress({ percent }) {
                item.percent = percent
            }
        })
        item.percent = 100
        item.status = 'success'
    } catch (error) {
        item.status = 'exception'
        item.percent = 100
        item.error = error?.data?.message || error?.message || '上传失败'
        message.error(`「${item.name}」上传失败：${item.error}`)
    } finally {
        uploading.value = queue.value.some((row) => row.status === 'active')
    }
}

/**
 * 选择文件后触发（返回 false 阻止组件自己的上传请求）
 * @param {File} file
 * @returns {boolean}
 */
function handleBeforeUpload(file) {
    const item = createItem(file)
    chain = chain.then(() => runItem(item, file))
    return false
}

initModal({
    confirmDisabled() {
        return uploading.value
    },
    confirm() {
        return Promise.resolve(true)
    }
})

defineExpose({ handleBeforeUpload, queue, uploading, maxSizeText })
</script>

<template>
    <div class="upload-modal">
        <a-upload-dragger
            :multiple="true"
            :show-upload-list="false"
            :before-upload="handleBeforeUpload"
            :disabled="uploading"
        >
            <p class="ant-upload-drag-icon">
                <inbox-outlined></inbox-outlined>
            </p>
            <p class="ant-upload-text">
                点击或拖拽文件到此处
            </p>
            <p class="ant-upload-hint">
                支持多选，逐个上传；单文件上限 {{ maxSizeText }}
            </p>
        </a-upload-dragger>

        <div v-if="queue.length" class="upload-queue">
            <div v-for="item in queue" :key="item.uid" class="queue-item">
                <div class="queue-head">
                    <span class="queue-name">{{ item.name }}</span>
                    <span class="queue-size">{{ item.sizeText }}</span>
                </div>
                <a-progress
                    :percent="item.percent"
                    :status="item.status"
                    size="small"
                />
                <div v-if="item.error" class="queue-error">
                    {{ item.error }}
                </div>
            </div>
        </div>

        <p class="upload-tip">
            相同内容的文件只会存一份；若服务端提示「该文件已存在」，说明库里已有同一份文件。
        </p>
    </div>
</template>

<style scoped>
.upload-queue {
    margin-top: 16px;
    max-height: 260px;
    overflow-y: auto;
}

.queue-item {
    margin-bottom: 10px;
}

.queue-head {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 13px;
    margin-bottom: 2px;
}

.queue-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.queue-size {
    flex-shrink: 0;
    opacity: 0.65;
}

.queue-error {
    color: #ff4d4f;
    font-size: 12px;
}

.upload-tip {
    margin-top: 12px;
    font-size: 12px;
    opacity: 0.65;
}
</style>