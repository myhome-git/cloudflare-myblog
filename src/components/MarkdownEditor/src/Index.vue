<template>
    <div
        ref="containerRef"
        class="markdown-container"
        :class="{ 'is-focus': focusMode, 'is-catalog-open': catalogOpen, 'is-view': isView, 'is-no-scroll': noScroll }"
        :style="containerStyle"
        @keydown="onKeydown"
        @click.capture="onContainerClickCapture"
    >
        <MarkdownToolbar
            v-model:view-mode="viewMode"
            :show-mode-switch="!isView"
            :catalog-open="catalogOpen"
            :focus-mode="focusMode"
            @toggle-catalog="toggleCatalog"
            @toggle-focus="toggleFocus"
            @copy="copyContent"
            @export="onExport"
        />

        <div class="markdown-body">
            <MarkdownCatalog
                v-if="catalogOpen"
                :class="{ 'is-plain-numbering': isView }"
                :editor-id="uuid"
                :theme="editorTheme"
                :sync-with="catalogSyncWith"
                :scroll-element="catalogScrollProps.scrollElement"
                :scroll-element-offset-top="catalogScrollProps.scrollElementOffsetTop"
                :storage-key="isView ? 'markdown-catalog-width-view' : 'markdown-catalog-width'"
                :default-width="isView ? 200 : 220"
                :fixed="catalogFixed"
                @click="onCatalogClick"
            />

            <CardShell
                class="markdown-main"
                :enabled="isView"
                padding="none"
                :scrollable="!isView"
            >
                <div :id="`${uuid}-main`" class="markdown-main-scroll">
                    <MdEditor
                        v-if="!isView"
                        ref="editorRef"
                        v-model="markdownValue"
                        :editor-id="uuid"
                        :theme="editorTheme"
                        :preview-theme="previewTheme"
                        :code-theme="codeTheme"
                        :language="language"
                        :style="{ height: '100%' }"
                        :update-setting="onEditorSettingChange"
                        :on-change="onChange"
                        :on-upload-img="onUploadImg"
                    />
                    <MdPreview
                        v-else
                        :model-value="markdownValue"
                        :editor-id="uuid"
                        :theme="editorTheme"
                        :preview-theme="previewTheme"
                        :code-theme="codeTheme"
                        :language="language"
                        :on-change="onChange"
                    />
                </div>
            </CardShell>
        </div>

        <div class="markdown-status-bar">
            <span>{{ stats.chars }} 字符</span>
            <span>{{ stats.words }} 词</span>
            <span>{{ stats.lines }} 行</span>
            <span>约 {{ stats.minutes }} 分钟读完</span>
        </div>

        <!-- 预览区图片灯箱：缩放、旋转、上一张 / 下一张，键盘与 Esc 由组件处理 -->
        <ElImageViewer
            v-if="viewerOpen"
            :url-list="viewerUrls"
            :initial-index="viewerIndex"
            :infinite="true"
            :hide-on-click-modal="true"
            :teleported="true"
            :show-progress="true"
            :zoom-rate="1.25"
            :min-scale="0.2"
            :max-scale="5"
            @close="closeImageViewer"
        />

        <!-- 上传遮罩：盖住编辑器所在的 CardShell 卡片，提示上传进度 -->
        <Teleport v-if="uploading && overlayTarget" :to="overlayTarget">
            <div class="markdown-upload-mask">
                <div class="markdown-upload-mask__inner">
                    <Loading class="markdown-upload-mask__icon" />
                    <span class="markdown-upload-mask__text">{{ uploadText }}</span>
                </div>
            </div>
        </Teleport>
    </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { MdEditor, MdPreview } from 'md-editor-v3'
import type { ExposeParam } from 'md-editor-v3'
// @ts-ignore
import 'md-editor-v3/lib/style.css'
import { ElMessage, ElImageViewer } from 'element-plus'
import { Loading } from '@element-plus/icons-vue'
import MarkdownToolbar from './Toolbar.vue'
import MarkdownCatalog from './Catalog.vue'
import CardShell from '@/components/CardShell/src/index.vue'
import { createUUID } from '@/utils/utils'
import useTheme from '@/hooks/useTheme'
import { uploadFile } from '@/hooks/useUploadFile'
import { useImagePreview } from './useImagePreview'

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
    /** 显式高度；不传时自动探测剩余高度 */
    height: {
        type: String,
        default: ''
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
    /**
     * 不滚动条模式：容器高度随内容自适应，不出现内部滚动条，
     * 由外层页面（如前台文章详情）统一滚动。
     */
    noScroll: {
        type: Boolean,
        default: false
    },
    /** 目录 fixed 定位：页面滚动时目录固定在视口内 */
    catalogFixed: {
        type: Boolean,
        default: false
    }
})

const isView = computed(() => props.type === 'view')
const noScroll = computed(() => props.noScroll)

const markdownValue = ref(props.value)
watch(() => props.value, (newValue) => {
    markdownValue.value = newValue
})

const uuid = `markdown-${createUUID()}`
const containerRef = ref<HTMLElement | null>(null)

// 预览区图片灯箱：点击预览里的图片放大查看（缩放 / 旋转 / 上一张 / 下一张）
const {
    open: viewerOpen,
    urls: viewerUrls,
    index: viewerIndex,
    openAt: openImageViewer,
    close: closeImageViewer
} = useImagePreview(() => containerRef.value)

/* ---------------- 高度：默认自动探测剩余高度，传入 height 时按传入值 ---------------- */
const AUTO_MIN_HEIGHT = 200
const AUTO_GAP = 2
const autoHeight = ref<number | null>(null)
let autoObserver: ResizeObserver | null = null
let autoObservedEl: HTMLElement | null = null
let autoToken = 0

const containerStyle = computed(() => {
    if (noScroll.value) {
        return { height: 'auto' }
    }
    if (props.height) {
        return { height: String(props.height) }
    }
    return { height: autoHeight.value ? `${autoHeight.value}px` : '100%' }
})

/**
 * 测量编辑器可用高度：
 * 从容器向上找裁剪/滚动祖先，取其底边作为下边界（找不到则用视口底部）。
 * - 高度受外部约束的祖先（固定高度/弹性占位/滚动区）：直接取内容区底边；
 * - 内容撑高的祖先（如居中弹窗）：按 max-height 估算最大底边，并扣除其底边到编辑器底边的固定占用。
 */
function measureAvailableHeight(el: HTMLElement): { height: number; boundary: HTMLElement | null } {
    const containerRect = el.getBoundingClientRect()
    const prevInlineHeight = el.style.height

    interface Candidate {
        node: HTMLElement
        rect: DOMRect
        style: CSSStyleDeclaration
        clientHeight: number
        zeroBottom: number
        constrained: boolean
    }

    // 试探：临时把编辑器压到 0 和撑到很高，对比祖先高度是否变化，
    // 高度不随内容变化的祖先即为受限容器（同一帧内完成，不会闪烁）
    el.style.height = '0px'
    const zeroRect = el.getBoundingClientRect()
    const candidates: Candidate[] = []
    let node = el.parentElement
    while (node && node !== document.body && node !== document.documentElement) {
        const style = getComputedStyle(node)
        if (style.overflowY !== 'visible' || style.overflowX !== 'visible') {
            const rect = node.getBoundingClientRect()
            candidates.push({
                node,
                rect,
                style,
                clientHeight: node.clientHeight,
                zeroBottom: rect.bottom,
                constrained: false
            })
        }
        node = node.parentElement
    }
    el.style.height = '10000px'
    candidates.forEach((item) => {
        item.constrained = Math.abs(item.node.clientHeight - item.clientHeight) < 1
    })
    el.style.height = prevInlineHeight

    let limit = window.innerHeight
    let boundary: HTMLElement | null = null
    candidates.forEach((item) => {
        const style = item.style
        const rect = item.rect
        const paddingBottom = parseFloat(style.paddingBottom) || 0
        const borderBottom = parseFloat(style.borderBottomWidth) || 0
        let candidate: number | null = null
        if (item.constrained) {
            candidate = rect.bottom - borderBottom - paddingBottom
        } else {
            const maxHeight = parseFloat(style.maxHeight)
            const parentRect = item.node.parentElement?.getBoundingClientRect()
            if (Number.isFinite(maxHeight) && parentRect) {
                const maxBottom = parentRect.top + (parentRect.height + maxHeight) / 2
                candidate = maxBottom - (item.zeroBottom - zeroRect.bottom)
            }
        }
        if (candidate !== null && candidate < limit) {
            limit = candidate
            boundary = item.node
        }
    })
    const height = Math.max(AUTO_MIN_HEIGHT, Math.floor(limit - containerRect.top - AUTO_GAP))
    return { height, boundary }
}

function observeAutoBoundary(boundary: HTMLElement | null) {
    if (!autoObserver) {
        autoObserver = new ResizeObserver(() => {
            updateAutoHeight()
        })
    }
    if (autoObservedEl === boundary) {
        return
    }
    if (autoObservedEl) {
        autoObserver.unobserve(autoObservedEl)
    }
    autoObservedEl = boundary
    if (boundary) {
        autoObserver.observe(boundary)
    }
}

async function updateAutoHeight() {
    const token = ++autoToken
    const el = containerRef.value
    if (!el || noScroll.value || props.height) {
        autoHeight.value = null
        observeAutoBoundary(null)
        return
    }
    // 居中弹窗改变高度时容器会跟着上移，多测几轮让高度收敛
    let boundary: HTMLElement | null = null
    for (let i = 0; i < 8; i++) {
        const measured = measureAvailableHeight(el)
        boundary = measured.boundary
        if (autoHeight.value === measured.height) {
            break
        }
        autoHeight.value = measured.height
        await nextTick()
        if (token !== autoToken) {
            return
        }
    }
    observeAutoBoundary(boundary)
}

watch(() => [props.height, noScroll.value], () => {
    nextTick(updateAutoHeight)
})
const editorRef = ref<ExposeParam | null>(null)

// 跟随站点明暗主题：原来写死 light，深色主题下编辑器整片发白
const { isDark } = useTheme()
const editorTheme = computed(() => (isDark.value ? 'dark' : 'light'))
const previewTheme = ref('github' as const)
const codeTheme = ref('atom' as const)
const language = ref('zh-CN')

/** 专注模式：编辑器铺满视口，只留当前内容 */
const focusMode = ref(false)
const toggleFocus = () => {
    focusMode.value = !focusMode.value
}

/** 文档规模统计：中文按字、英文按词，阅读速度取折中值 350 */
const stats = computed(() => {
    const text = markdownValue.value || ''
    const chars = text.length
    const cjk = (text.match(/[\u4e00-\u9fa5\u3040-\u30ff]/g) || []).length
    const latin = (text.match(/[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*/g) || []).length
    const words = cjk + latin
    const lines = text ? text.split(/\r\n|\r|\n/).length : 0
    const minutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 350))
    return { chars, words, lines, minutes }
})

/* ---------------- 目录列 ---------------- */
// 目录列默认收起（编辑态与查看态一致），需要时点工具栏「目录」按钮展开
const catalogOpen = ref(false)

/** 目录同步来源：编辑态跟随源码滚动，其余跟随预览滚动 */
const catalogSyncWith = computed(() => (!isView.value && viewMode.value === 'edit' ? 'editor' : 'preview'))

/**
 * 目录点击：编辑态没有预览，直接滚动左侧源码到对应行；
 * 分栏/仅预览/查看态保持 md-editor 默认的预览滚动
 */
function onCatalogClick(event: MouseEvent, tocItem: { line?: number }) {
    if (isView.value || viewMode.value !== 'edit') {
        return
    }
    const view = editorRef.value?.getEditorView()
    if (!view || tocItem.line === undefined) {
        return
    }
    event.preventDefault()
    const lineInfo = view.state.doc.line(tocItem.line + 1)
    const top = view.lineBlockAt(lineInfo.from)?.top ?? 0
    view.scrollDOM.scrollTo({ top, behavior: 'smooth' })
}

/** 编辑态的滚动容器（CodeMirror 的 .cm-scroller），目录列的滚动跟随也监听它 */
const editScroller = ref<HTMLElement | null>(null)

function syncEditScroller() {
    editScroller.value = containerRef.value?.querySelector<HTMLElement>('.cm-scroller') || null
}

const catalogScrollProps = computed(() => {
    if (isView.value) {
        if (noScroll.value) {
            // 不滚动条模式：由外层滚动容器负责滚动，目录跟随外层
            return {
                scrollElement: props.scrollElement,
                scrollElementOffsetTop: props.scrollElementOffsetTop
            }
        }
        // 阅读模式滚动条在 markdown 内部，目录跟随内部容器
        return {
            scrollElement: `#${uuid}-main`,
            scrollElementOffsetTop: 20
        }
    }
    // 编辑态交给 CodeMirror 的滚动容器，与阅读模式同一套跟随逻辑
    return editScroller.value ? { scrollElement: editScroller.value } : {}
})

const toggleCatalog = () => {
    catalogOpen.value = !catalogOpen.value
}

/** 视图模式：编辑 / 分栏 / 仅预览（查看态不适用） */
const viewMode = ref<'edit' | 'split' | 'preview'>('edit')

const applyViewMode = (mode: 'edit' | 'split' | 'preview') => {
    const editor = editorRef.value
    if (!editor) {
        return
    }
    if (mode === 'edit') {
        editor.togglePreviewOnly(false)
        editor.togglePreview(false)
    } else if (mode === 'split') {
        editor.togglePreviewOnly(false)
        editor.togglePreview(true)
    } else {
        editor.togglePreviewOnly(true)
    }
}

watch(viewMode, (mode) => {
    if (!isView.value) {
        applyViewMode(mode)
    }
})

// 视图模式切换后 CodeMirror 的滚动节点可能变化，重新绑定目录跟随
watch([viewMode, isView], () => {
    nextTick(syncEditScroller)
})

/** 编辑器自身设置变化（含恢复上次状态）时同步视图模式按钮 */
function onEditorSettingChange(setting: { preview?: boolean; previewOnly?: boolean }) {
    if (isView.value || !setting) {
        return
    }
    if (setting.previewOnly) {
        viewMode.value = 'preview'
    } else if (setting.preview) {
        viewMode.value = 'split'
    } else {
        viewMode.value = 'edit'
    }
}

/** 复制 Markdown 原文到剪贴板 */
const copyContent = async () => {
    try {
        await navigator.clipboard.writeText(markdownValue.value || '')
        ElMessage.success('已复制 Markdown 内容')
    } catch {
        ElMessage.error('复制失败，请手动选择内容复制')
    }
}

const downloadFile = (filename: string, content: string, type: string) => {
    const blob = new Blob([content], { type })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
}

/** 导出：Markdown 原文 / 预览 HTML */
const onExport = (command: string) => {
    const name = `markdown-${Date.now()}`
    if (command === 'md') {
        downloadFile(`${name}.md`, markdownValue.value || '', 'text/markdown;charset=utf-8')
        return
    }
    const previewEl = document.getElementById(`${uuid}-preview-wrapper`)
    if (!previewEl) {
        ElMessage.warning('请先切换到分栏或仅预览模式，再导出 HTML')
        return
    }
    const html = `<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n<title>${name}</title>\n</head>\n<body>\n${previewEl.innerHTML}\n</body>\n</html>`
    downloadFile(`${name}.html`, html, 'text/html;charset=utf-8')
}

/** 编辑器自带工具栏中与视图模式相关的按钮标题（中文由 md-editor-v3 固定输出） */
const MODE_TITLES = new Set(['预览', '仅预览'])

/** 根据编辑器工具栏按钮的激活状态回填视图模式，保持上方工具栏选中态一致 */
function syncViewModeFromToolbar() {
    const host = containerRef.value
    if (!host) {
        return
    }
    const isActive = (title: string) => !!host
        .querySelector(`.md-editor-toolbar-item[title="${title}"]`)
        ?.classList.contains('md-editor-toolbar-active')
    if (isActive('仅预览')) {
        viewMode.value = 'preview'
    } else if (isActive('预览')) {
        viewMode.value = 'split'
    } else {
        viewMode.value = 'edit'
    }
}

/** 拦截编辑器工具栏上的「目录」按钮，改为开合我们自己的独立目录列；预览里点击图片打开灯箱 */
function onContainerClickCapture(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    // 预览里点击图片：打开灯箱（缩放 / 上一张 / 下一张）
    const previewImg = target?.closest<HTMLImageElement>('.md-editor-preview img')
    if (previewImg && openImageViewer(previewImg)) {
        event.preventDefault()
        event.stopPropagation()
        return
    }
    const button = target?.closest<HTMLElement>('.md-editor-toolbar-item')
    if (!button) {
        return
    }
    const title = button.getAttribute('title') || button.getAttribute('aria-label') || ''
    if (title === '目录') {
        event.preventDefault()
        event.stopPropagation()
        toggleCatalog()
        return
    }
    if (MODE_TITLES.has(title)) {
        window.setTimeout(syncViewModeFromToolbar, 0)
    }
}

const onChange = (value: string) => {
    markdownValue.value = value
    emit('update:value', value)
}

/**
 * 判断是否为粘贴产生的图片（浏览器粘贴截图/图片时文件名固定为 image.png、blob 等）
 * @param {File} file
 * @returns {boolean}
 */
function isPastedImage(file: File) {
    const name = String(file.name || '').trim()
    if (!name || name === 'blob') {
        return true
    }
    return /^image\.(png|jpe?g|gif|webp|bmp)$/i.test(name)
}

/**
 * 为粘贴的图片生成随机文件名：paste-年月日时分秒-6位base36随机串.后缀名
 * @param {File} file
 * @returns {string}
 */
function randomPastedFileName(file: File) {
    const index = file.name.lastIndexOf('.')
    let ext = index > 0 ? file.name.slice(index + 1) : ''
    if (!ext && file.type) {
        ext = file.type.split('/')[1] || ''
    }
    ext = ext.replace(/[^a-zA-Z0-9]/g, '') || 'png'
    const now = new Date()
    const pad = (value: number) => String(value).padStart(2, '0')
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
    const random = Math.random().toString(36).slice(2, 8).padEnd(6, '0')
    return `paste-${stamp}-${random}.${ext}`
}

/**
 * 编辑器插图上传
 *
 * 走 useUploadFile（优先分片直传 R2，未配置直传凭据时自动退回 Worker 中转），
 * 上传完成后把公开地址回填到 Markdown 里。
 */
/** 上传遮罩状态：粘贴/选择图片开始上传时盖住编辑器所在的卡片 */
const uploading = ref(false)
const uploadText = ref('')
const overlayTarget = ref<HTMLElement | null>(null)

async function onUploadImg(files: File[], callback: (urls: string[]) => void) {
    const urls: string[] = []
    // 遮罩挂到编辑器所在的 CardShell（弹窗/表单卡片）上，找不到时退回编辑器自身容器
    overlayTarget.value = containerRef.value?.closest<HTMLElement>('.c-card-shell.style-enabled') || containerRef.value || null
    uploading.value = true
    uploadText.value = '正在上传图片 0%'

    for (let index = 0; index < files.length; index++) {
        const file = files[index]
        const prefix = files.length > 1 ? `${index + 1}/${files.length} ` : ''
        try {
            // 粘贴的图片原文件名都是 image.png，上传前换成随机文件名
            const target = isPastedImage(file)
                ? new File([file], randomPastedFileName(file), { type: file.type || 'image/png' })
                : file
            const saved = await uploadFile(target, {
                onProgress({ percent }: { percent: number }) {
                    uploadText.value = `${prefix}正在上传图片 ${percent}%`
                }
            })
            const raw = saved?.apiURL || saved?.url || ''
            if (!raw) {
                throw new Error('接口未返回文件地址')
            }
            urls.push(/^https?:\/\//i.test(raw) ? raw : `${location.origin}${raw}`)
        } catch (error: any) {
            ElMessage.error(`「${file.name}」上传失败：${error?.data?.message || error?.message || '未知错误'}`)
        }
    }
    uploading.value = false
    callback(urls)
}

// 阻止 Esc 键冒泡，防止触发全局关闭事件；专注模式下 Esc 先退出专注
const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
        if (focusMode.value) {
            focusMode.value = false
        }
        e.stopPropagation()
    }
}

// 设置内容
const setValue = (value: string) => {
    markdownValue.value = value
}
const getValue = (): string => {
    return markdownValue.value || ''
}
const clearValue = () => {
    markdownValue.value = ''
}
const getHtml = () => {
    return ''
}
const getPreviewer = () => {
    return null
}
const exportToFile = () => {
    // md-editor-v3 无内置导出功能
}

onMounted(() => {
    requestAnimationFrame(syncEditScroller)
    window.addEventListener('resize', updateAutoHeight)
    updateAutoHeight()
    if (isView.value) {
        return
    }
    // 编辑器会从本地恢复上次的预览设置，挂载后按实际状态回填，避免按钮选中态与实际不符
    nextTick(() => {
        window.setTimeout(syncViewModeFromToolbar, 0)
    })
})

onBeforeUnmount(() => {
    window.removeEventListener('resize', updateAutoHeight)
    autoObserver?.disconnect()
    autoObserver = null
    autoObservedEl = null
})

// 暴露给父组件的方法
defineExpose({ setValue, getValue, clearValue, getHtml, getPreviewer, exportToFile })
</script>

<style scoped>
.markdown-container {
    position: relative;
    display: flex;
    flex-direction: column;
    width: 100%;
    min-width: 0;
    height: 100%;
    min-height: 0;
}

.markdown-body {
    flex: 1;
    min-height: 0;
    display: flex;
    gap: 12px;
}

.markdown-main {
    flex: 1;
    min-width: 0;
    min-height: 0;
}

.markdown-main-scroll {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
}

.md-editor {
    background-color: transparent;
}

/* 专注模式：铺满视口，盖住弹窗/页面其他内容 */
.markdown-container.is-focus {
    position: fixed;
    inset: 0;
    z-index: 3000;
    height: 100vh !important;
    padding: 12px;
    box-sizing: border-box;
    background-color: var(--app-surface, #fff);
}

.markdown-container.is-view .markdown-main-scroll {
    padding: 0 16px;
    /* 阅读模式：滚动条在正文卡片内部；定位供目录计算偏移 */
    position: relative;
    overflow-y: auto;
    min-height: 0;
}

/* 不滚动条模式：高度随内容撑开，内部不滚动，交给外层页面滚动 */
.markdown-container.is-no-scroll {
    height: auto;
}

.markdown-container.is-no-scroll .markdown-body {
    flex: none;
    min-height: 0;
}

/* 主区域保持 flex:1 + min-width:0，宽度贴合容器，避免 flex:none 被内容撑宽导致横向错位 */
.markdown-container.is-no-scroll .markdown-main {
    flex: 1;
    min-width: 0;
}

.markdown-container.is-no-scroll .markdown-main-scroll {
    overflow-y: visible;
    overflow-x: hidden;
    min-height: 0;
}

/* 长内容自动换行，避免撑出横向滚动条 */
.markdown-container.is-no-scroll :deep(.md-editor-preview) {
    overflow-wrap: anywhere;
    word-break: break-word;
}

/* 全屏查看时容器固定视口高度，需要恢复内部纵向滚动 */
.markdown-container.is-focus.is-no-scroll {
    height: 100vh !important;
}

.markdown-container.is-focus.is-no-scroll .markdown-body {
    flex: 1;
    min-height: 0;
}

.markdown-container.is-focus.is-no-scroll .markdown-main {
    flex: 1;
    min-height: 0;
}

.markdown-container.is-focus.is-no-scroll .markdown-main-scroll {
    overflow-y: auto;
}

/* 隐藏编辑器内置目录面板，统一由独立目录列渲染 */
.markdown-container :deep(.md-editor-catalog-editor),
.markdown-container :deep(.md-editor-catalog-flat) {
    display: none !important;
}

/* ---------------- 预览排版 ---------------- */
.markdown-container :deep(.md-editor-preview) {
    font-size: 15px;
    line-height: 1.8;
    color: var(--app-text, #333);
}

.markdown-container :deep(.md-editor-preview h1) {
    font-size: 26px;
}

.markdown-container :deep(.md-editor-preview h2) {
    font-size: 22px;
}

.markdown-container :deep(.md-editor-preview h3) {
    font-size: 18px;
}

.markdown-container :deep(.md-editor-preview table) {
    border-collapse: collapse;
    width: 100%;
}

.markdown-container :deep(.md-editor-preview table th),
.markdown-container :deep(.md-editor-preview table td) {
    padding: 8px 12px;
    border: 1px solid var(--app-border, #e5e7eb);
}

.markdown-container :deep(.md-editor-preview table th) {
    background-color: var(--app-table-header-bg, #f6f7f9);
    color: var(--app-table-header-text, #909399);
    font-weight: 600;
}

/* 代码块长行自动换行，避免横向滚动 */
.markdown-container :deep(.md-editor-preview .md-editor-code pre),
.markdown-container :deep(.md-editor-preview .md-editor-code pre code) {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    word-break: break-word;
}

/* 关闭输入 ``` 等触发的补全弹层，保持纯文本输入 */
.markdown-container :deep(.cm-tooltip-autocomplete) {
    display: none !important;
}

/* ---------------- 状态栏 ---------------- */
.markdown-status-bar {
    flex: none;
    display: flex;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
    box-sizing: border-box;
    height: 30px;
    padding: 0 12px;
    font-size: 12px;
    color: var(--app-text-dim, #6b7280);
    font-variant-numeric: tabular-nums;
}

/* ---------------- 上传遮罩 ---------------- */
/* 盖住编辑器所在的卡片外壳（CardShell），文字居中，使用主题主色而非灰色 */
.markdown-upload-mask {
    position: absolute;
    inset: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: inherit;
    background-color: rgba(255, 255, 255, 0.82);
    background-color: color-mix(in srgb, var(--app-surface, #ffffff) 82%, transparent);
    cursor: progress;
}

.markdown-upload-mask__inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    color: var(--el-color-primary, #409eff);
    font-size: 14px;
    font-weight: 500;
    letter-spacing: 0.02em;
}

.markdown-upload-mask__icon {
    width: 30px;
    height: 30px;
    color: var(--el-color-primary, #409eff);
    animation: markdown-upload-spin 1s linear infinite;
}

@keyframes markdown-upload-spin {
    from {
        transform: rotate(0deg);
    }
    to {
        transform: rotate(360deg);
    }
}

</style>
