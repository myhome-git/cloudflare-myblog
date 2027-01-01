<template>
    <div class="file-tile-card">
        <el-icon class="file-tile-card__icon" :style="{ color: iconInfo.color }">
            <component :is="iconInfo.icon" />
        </el-icon>
        <div class="file-tile-card__name" :title="displayName">
            {{ displayName }}
        </div>
        <div class="file-tile-card__size">
            {{ sizeText }}
        </div>
    </div>
</template>
<script setup>
import { computed } from 'vue'
import { Box, Document, Folder, Headset, Picture, VideoPlay } from '@element-plus/icons-vue'

/**
 * 平铺模式卡片内容：类型图标 + 文件名 + 大小
 */
const props = defineProps({
    row: {
        type: Object,
        required: true
    }
})

const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg', 'ico', 'tif', 'tiff']
const VIDEO_EXTS = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv', 'webm', 'm4v', '3gp', 'mpg', 'mpeg']
const AUDIO_EXTS = ['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'wma']
const ARCHIVE_EXTS = ['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz']

function getExt(name) {
    const text = String(name || '')
    const index = text.lastIndexOf('.')
    return index > -1 ? text.slice(index + 1).toLowerCase() : ''
}

const displayName = computed(() => {
    const row = props.row
    if (row?.isFolder) {
        return row.name || '未命名文件夹'
    }
    return row?.originalname || row?.name || '-'
})

const iconInfo = computed(() => {
    const row = props.row
    if (row?.isFolder) {
        return { icon: Folder, color: '#e6a23c' }
    }
    const ext = getExt(row?.originalname || row?.name)
    if (IMAGE_EXTS.includes(ext)) {
        return { icon: Picture, color: '#67c23a' }
    }
    if (VIDEO_EXTS.includes(ext)) {
        return { icon: VideoPlay, color: '#8e6cef' }
    }
    if (AUDIO_EXTS.includes(ext)) {
        return { icon: Headset, color: '#409eff' }
    }
    if (ARCHIVE_EXTS.includes(ext)) {
        return { icon: Box, color: '#e6a23c' }
    }
    return { icon: Document, color: '#409eff' }
})

const sizeText = computed(() => {
    const row = props.row
    if (row?.isFolder) {
        return '-'
    }
    // 与列表模式一致：size_format 形如 10.08KB，数字与单位之间补空格
    return String(row?.size_format || '').replace(/^([\d.]+)\s*([A-Za-z]+)$/, '$1 $2') || '-'
})
</script>
<style scoped>
.file-tile-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 100%;
    height: 100%;
    min-width: 0;
}
.file-tile-card__icon {
    font-size: 22px;
    flex-shrink: 0;
}
.file-tile-card__name {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13px;
    color: var(--el-text-color-primary, #303133);
}
.file-tile-card__size {
    font-size: 12px;
    color: var(--el-text-color-secondary, #909399);
}
</style>
