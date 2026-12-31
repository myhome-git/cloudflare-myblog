<template>
    <div
        class="files-upload-mask"
        :class="{ 'is-error': isError, 'files-upload-mask--fullscreen': fullscreen }"
    >
        <CardShell class="files-upload-panel" :scrollable="false">
            <div class="files-upload-panel-inner">
                <button
                    type="button"
                    class="files-upload-close"
                    title="关闭"
                    @click="emit('close')"
                >
                    ×
                </button>
                <div class="files-upload-head">
                    <span class="files-upload-spinner"></span>
                    <span class="files-upload-title">{{ isError ? '上传失败' : '正在上传' }}</span>
                </div>
                <template v-if="!isError">
                    <div class="files-upload-row">
                        <span class="files-upload-label">整体进度：</span>
                        <div class="files-upload-progress">
                            <div class="files-upload-progress-bar" :style="{ width: percentText }"></div>
                            <span class="files-upload-progress-text">{{ percentText }}</span>
                        </div>
                    </div>
                    <div class="files-upload-row">
                        <span class="files-upload-label">文件大小：</span>
                        <span class="files-upload-value">{{ state.sizeText }}</span>
                    </div>
                    <div class="files-upload-row">
                        <span class="files-upload-label">上传耗时：</span>
                        <span class="files-upload-value">{{ state.timeText }}</span>
                    </div>
                </template>
                <div class="files-upload-row">
                    <span class="files-upload-label">文件名称：</span>
                    <span class="files-upload-value files-upload-name" :title="file.name">{{ file.name }}</span>
                </div>
                <template v-if="isError">
                    <div class="files-upload-error">
                        失败原因：{{ state.errorMessage }}
                    </div>
                    <div class="files-upload-actions">
                        <button
                            type="button"
                            class="files-upload-btn files-upload-btn--primary"
                            @click="emit('retry')"
                        >
                            重试
                        </button>
                        <button
                            type="button"
                            class="files-upload-btn"
                            @click="emit('dismiss')"
                        >
                            关闭
                        </button>
                    </div>
                </template>
            </div>
        </CardShell>
    </div>
</template>
<script setup>
import { computed } from 'vue'
import CardShell from '@/components/CardShell/src/index.vue'

/**
 * 单文件上传遮罩：状态由 uploadTrigger 传入的响应式 state 驱动
 */
const props = defineProps({
    state: {
        type: Object,
        required: true
    },
    file: {
        type: Object,
        required: true
    },
    fullscreen: {
        type: Boolean,
        default: false
    }
})
const emit = defineEmits(['close', 'dismiss', 'retry'])

const isError = computed(() => props.state.status === 'error')
const percentText = computed(() => `${Math.max(0, Math.min(100, Math.round(props.state.percent)))}%`)
</script>
