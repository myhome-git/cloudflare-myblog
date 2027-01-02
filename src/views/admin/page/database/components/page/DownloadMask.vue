<template>
    <div class="files-upload-mask files-upload-mask--fullscreen">
        <CardShell class="files-upload-panel" :scrollable="false">
            <div class="files-upload-panel-inner">
                <div class="files-upload-head">
                    <span class="files-upload-spinner"></span>
                    <span class="files-upload-title">正在下载</span>
                </div>
                <div class="files-upload-row">
                    <span class="files-upload-label">下载进度：</span>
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
                    <span class="files-upload-label">文件名称：</span>
                    <span class="files-upload-value files-upload-name" :title="state.name">{{ state.name }}</span>
                </div>
            </div>
        </CardShell>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import CardShell from '@/components/CardShell/src/index.vue'

/**
 * 数据库备份下载进度遮罩：复用文件管理上传遮罩的全局样式
 */
const props = defineProps({
    state: {
        type: Object,
        required: true
    }
})

const percentText = computed(() => `${Math.max(0, Math.min(100, Math.round(props.state.percent)))}%`)
</script>
