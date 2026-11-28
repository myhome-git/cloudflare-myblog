<template>
    <div class="markdown-preview-container">
        <div v-if="markdownContent" class="markdown-content">
            <MdPreview
                :model-value="markdownContent"
                :editor-id="editorId"
                theme="light"
                preview-theme="github"
                language="zh-CN"
            />
        </div>
        <a-empty v-else description="暂无数据" />
    </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { MdPreview } from 'md-editor-v3'
import 'md-editor-v3/lib/style.css'
import { createUUID } from '@/utils/utils'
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
    line-height: 1.8;
    font-size: 15px;
    /* 跟随主题：原硬编码 #333，深色下深字压深底看不见 */
    color: var(--app-text, #333);
}
</style>