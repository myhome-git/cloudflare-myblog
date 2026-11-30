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
            :on-upload-img="onUploadImg"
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
        <!--
            图片上传遮罩：粘贴/选择图片后覆盖整个编辑器
            ① 阻止上传期间继续点击、拖拽、输入（避免重复粘贴或改乱正文位置）
            ② 把「正在上传」这一状态显式展示出来（原来只有上传结束才可能冒一条提示）
        -->
        <div v-if="uploading" class="image-upload-mask">
            <div class="image-upload-mask__panel">
                <span class="image-upload-mask__spinner"></span>
                <div class="image-upload-mask__title">图片上传中…</div>
                <div class="image-upload-mask__progress">
                    {{ uploadTotal > 1 ? `第 ${uploadCurrent}/${uploadTotal} 张 · ` : '' }}{{ uploadProgress }}%
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import { MdEditor, MdPreview, MdCatalog } from 'md-editor-v3'
// @ts-ignore
import 'md-editor-v3/lib/style.css'
import { createUUID } from "@/utils/utils";
import { uploadFile } from '@/hooks/useUploadFile'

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

// 图片上传状态：遮罩开关与进度（uploadProgress 为 0~100 的整体百分比）
const uploading = ref(false)
const uploadProgress = ref(0)
const uploadTotal = ref(0)
const uploadCurrent = ref(0)

const uuid = `markdown-${createUUID()}`;
const theme = ref('light' as const);
const previewTheme = ref('github' as const);
const language = ref('zh-CN');

const onChange = (value: string) => {
    markdownValue.value = value;
    emit('update:value', value)
}

/**
 * 编辑器内插图：把图片上传到「文件管理」模块，回填公开地址
 *
 * 交互约定：
 *   - 上传期间盖一层遮罩，挡住点击/输入，并展示整体进度
 *   - 结束只给「成功 / 失败」轻提示，不弹二次确认
 *   - 剪贴板里不是图片（files 为空）时静默放弃，由编辑器按普通文字处理
 *
 * 未配置 FILE_BASE_URL 时接口只返回相对路径，插进正文也打不开，
 * 因此这里只接受完整地址，并把「拿不到可访问地址」当作失败提示出来。
 *
 * @param {File[]} files 用户粘贴或选择的图片
 * @param {Function} callback md-editor-v3 回调，传入插入用的地址数组
 */
async function onUploadImg(files: File[], callback: (urls: string[]) => void) {
    const list = Array.isArray(files) ? files : []

    // 非图片文件被 md-editor-v3 过滤成空数组：静默丢弃，不打扰用户
    if (list.length < 1) {
        callback([])
        return
    }

    // 遮罩挡得住鼠标，但键盘仍可能触发粘贴：挡掉并发批次，避免遮罩状态错乱
    if (uploading.value) {
        message.warning('上一批图片还在上传，请稍候再粘贴')
        callback([])
        return
    }

    uploading.value = true
    uploadTotal.value = list.length
    uploadCurrent.value = 0
    uploadProgress.value = 0

    const urls: string[] = []
    const errors: string[] = []

    try {
        for (let index = 0; index < list.length; index++) {
            const file = list[index]
            uploadCurrent.value = index + 1
            try {
                const saved = await uploadFile(file, {
                    onProgress: (progress: { percent: number }) => {
                        const percent = Number(progress?.percent) || 0
                        uploadProgress.value = Math.round(((index + percent / 100) / list.length) * 100)
                    }
                })
                const url = saved?.apiURL || ''
                if (/^https?:\/\//i.test(url)) {
                    urls.push(url)
                } else {
                    errors.push(`「${file.name || '图片'}」未配置 FILE_BASE_URL，拿不到可访问地址`)
                }
            } catch (error: any) {
                errors.push(`「${file.name || '图片'}」${error?.data?.message || error?.message || '上传失败'}`)
            }
        }
    } finally {
        uploadProgress.value = 100
        uploading.value = false
    }

    if (urls.length > 0) {
        message.success(`图片已上传并插入${urls.length > 1 ? `（${urls.length} 张）` : ''}`)
    }
    if (errors.length > 0) {
        const first = errors[0]
        message.error(errors.length > 1 ? `${first}（共 ${errors.length} 张上传失败）` : first)
    }
    callback(urls)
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

/* ===== 图片上传遮罩 =====
   覆盖整个编辑器（工具栏 / 输入区 / 预览区），上传期间屏蔽点击与拖拽；
   中性半透明底 + 轻微模糊，明暗主题下都不突兀。
   注意必须压在编辑器之上：z-index 与编辑器内部工具栏的层级分开 */
.image-upload-mask {
    position: absolute;
    inset: 0;
    z-index: 999;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(128, 128, 128, 0.18);
    backdrop-filter: blur(1px);
    cursor: wait;
}

.image-upload-mask__panel {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 18px 26px;
    border-radius: 8px;
    background: var(--app-surface, #fff);
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.16);
    color: var(--app-text, #666);
}

.image-upload-mask__spinner {
    width: 24px;
    height: 24px;
    border: 3px solid rgba(128, 128, 128, 0.25);
    border-top-color: var(--app-primary, #1677ff);
    border-radius: 50%;
    animation: image-upload-spin 0.8s linear infinite;
}

.image-upload-mask__title {
    font-size: 14px;
    font-weight: 600;
}

.image-upload-mask__progress {
    font-size: 12px;
    color: var(--app-text-secondary, #999);
}

@keyframes image-upload-spin {
    to {
        transform: rotate(360deg);
    }
}
</style>