<template>
    <div class="markdown-container" :style="{ height: props.height ? props.height.toString() : '100%' }" @keydown="onKeydown">
        <MdEditor
            v-if="props.type !== 'view'"
            v-model="markdownValue"
            :editor-id="uuid"
            :theme="theme"
            :preview-theme="previewTheme"
            :language="language"
            :style="{ height: '100%' }"
            :on-change="onChange"
        />
        <template v-else>
            <div class="markdown-preview-layout">
                <div class="markdown-preview-content">
                    <MdPreview
                        :model-value="markdownValue"
                        :editor-id="uuid"
                        :theme="theme"
                        :preview-theme="previewTheme"
                        :language="language"
                        :on-change="onChange"
                    />
                </div>
                <template v-if="props.catalog">
                    <div class="markdown-preview-catalog" :style="{ top: props.catalogTop }">
                        <MdCatalog
                            :editor-id="uuid"
                            :theme="theme"
                            :catalog-max-depth="props.catalogMaxDepth"
                            :scroll-element="props.scrollElement"
                            :scroll-element-offset-top="props.scrollElementOffsetTop"
                        />
                    </div>
                </template>
            </div>
        </template>
    </div>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue'
import { MdEditor, MdPreview, MdCatalog } from 'md-editor-v3'
// @ts-ignore
import 'md-editor-v3/lib/style.css'
import { createUUID } from "@/utils/utils";

const emit = defineEmits<{
    (e: 'update:value', value: string): void
}>()

const props = defineProps({
    type: {
        type: String,
        default: 'edit&preview'
    },
    value: {
        type: String,
        default: ''
    },
    height: {
        type: String,
        default: '100%'
    },
    catalog: {
        type: Boolean,
        default: false
    },
    scrollElement: {
        type: String,
        default: '.markdown-preview-layout'
    },
    scrollElementOffsetTop: {
        type: Number,
        default: 0
    },
    // 目录最大层级：参考工程默认 5；前台文章页为保持旧观感传 3
    catalogMaxDepth: {
        type: Number,
        default: 5
    },
    // 目录吸顶位置：默认贴顶；前台文章页传 60px 让出站点头部
    catalogTop: {
        type: String,
        default: '0px'
    }
})
const markdownValue = ref(props.value);
watch(() => props.value, (newValue) => {
    markdownValue.value = newValue;
})

const uuid = `markdown-${createUUID()}`;
const theme = ref('light' as const);
const previewTheme = ref('github' as const);
const language = ref('zh-CN');

const onChange = (value: string) => {
    markdownValue.value = value;
    emit('update:value', value)
}

// 阻止 Esc 键冒泡，防止触发全局关闭事件
const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
        e.stopPropagation();
    }
}

// 设置内容
const setValue = (value: string) => {
    markdownValue.value = value;
}
const getValue = (): string => {
    return markdownValue.value || '';
}
const clearValue = () => {
    markdownValue.value = '';
}
const getHtml = () => {
    return '';
}
const getPreviewer = () => {
    return null;
}
const exportToFile = () => {
    // md-editor-v3 无内置导出功能
}

// 暴露给父组件的方法
defineExpose({ setValue, getValue, clearValue, getHtml, getPreviewer, exportToFile });
</script>
<style scoped>
.md-editor{
    background-color: transparent;
}
/* 代码块头部（语言标签 / 复制按钮）压在内容之上：
   旧的前台 Markdown 组件里有这条修复，收进组件库后前后台一致生效 */
:deep(.md-editor-preview) .md-editor-code .md-editor-code-head{
    z-index: 1;
}
.markdown-container {
    position: relative;
    height: 100%;
}

.markdown-preview-layout {
    display: flex;
    height: 100%;
    gap: 20px;
}

.markdown-preview-content {
    flex: 1;
    min-width: 0;
    min-height: 0;
    position: relative;
}

.markdown-preview-catalog {
    width: 200px;
    flex-shrink: 0;
    overflow-y: auto;
    position: sticky;
    top: 0px;
    align-self: flex-start;
    max-height: 100%;
    /* 跟随主题：目录与正文的分隔线，原硬编码 #eee */
    border-left: 1px solid var(--app-border, #eee);
    padding-left: 16px;
}
</style>