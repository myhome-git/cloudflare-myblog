<template>
    <div class="markdown-preview-container">
        <div v-if="markdownContent" class="markdown-content">
            <MdPreview
                :model-value="markdownContent"
                :editor-id="editorId"
                :theme="editorTheme"
                preview-theme="github"
                code-theme="atom"
                language="zh-CN"
            />
        </div>
        <el-empty v-else description="暂无数据" />
    </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { MdPreview } from 'md-editor-v3'
import 'md-editor-v3/lib/style.css'
import { createUUID } from '@/utils/utils'
import useTheme from '@/hooks/useTheme'
import { initModal } from '@/hooks/useModal'

const props = defineProps({
    status: {
        type: String,
        required: false,
        default: () => ('add')
    },
    data: {
        type: Array,
        default: () => []
    }
})

const editorId = `markdown-preview-${createUUID()}`

// 跟随站点明暗主题：原来写死 light，深色主题下预览区整片发白
const { isDark } = useTheme()
const editorTheme = computed(() => (isDark.value ? 'dark' : 'light'))

// 将数组转换为 markdown 表格
function convertToMarkdownTable(list) {
    if (!Array.isArray(list) || list.length === 0) {
        return ''
    }
    const headers = Object.keys(list[0])
    let md = '| ' + headers.join(' | ') + ' |\n'
    md += '| ' + headers.map(() => '---').join(' | ') + ' |\n'
    list.forEach((item) => {
        md += '| ' + headers.map((h) => {
            const val = item[h]
            return val === null || val === undefined ? '' : String(val)
        }).join(' | ') + ' |\n'
    })
    return md
}

const markdownContent = computed(() => convertToMarkdownTable(props.data))

initModal({
    confirmDisabled() {
        return true
    }
})
</script>

<style scoped>
.markdown-preview-container {
    padding: 8px 0;
    min-height: 100px;
}

.markdown-content {
    font-size: 15px;
    line-height: 1.8;
    /* 跟随主题：原硬编码 #333，深色下深字压深底看不见 */
    color: var(--app-text, #333);
}

/* 预览排版与主编辑器保持一致 */
.markdown-content :deep(.md-editor-preview) {
    font-size: 15px;
    line-height: 1.8;
    color: var(--app-text, #333);
}

.markdown-content :deep(.md-editor-preview table) {
    border-collapse: collapse;
    width: 100%;
}

.markdown-content :deep(.md-editor-preview table th),
.markdown-content :deep(.md-editor-preview table td) {
    padding: 8px 12px;
    border: 1px solid var(--app-border, #e5e7eb);
}

.markdown-content :deep(.md-editor-preview table th) {
    background-color: var(--app-table-header-bg, #f6f7f9);
    color: var(--app-table-header-text, #909399);
    font-weight: 600;
}

/* 代码块长行自动换行 */
.markdown-content :deep(.md-editor-preview .md-editor-code pre),
.markdown-content :deep(.md-editor-preview .md-editor-code pre code) {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    word-break: break-word;
}
</style>
