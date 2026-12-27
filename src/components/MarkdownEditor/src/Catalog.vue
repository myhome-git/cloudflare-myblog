<template>
    <div ref="slotRef" class="markdown-catalog-slot" :style="{ width: `${width}px` }">
        <CardShell
            class="markdown-catalog"
            :class="{ 'is-fixed': props.fixed }"
            :style="catalogStyle"
            padding="none"
            :scrollable="false"
        >
            <div class="markdown-catalog-head">
                文档目录
            </div>
            <div ref="innerRef" class="markdown-catalog-inner">
                <MdCatalog
                    :editor-id="editorId"
                    :theme="theme"
                    :catalog-max-depth="maxDepth"
                    :sync-with="syncWith"
                    :scroll-element="scrollElement"
                    :scroll-element-offset-top="scrollElementOffsetTop"
                    :on-active="onCatalogActive"
                    :on-click="onCatalogClick"
                />
            </div>
            <div
                class="markdown-catalog-resizer"
                title="拖动调整目录宽度"
                @pointerdown="onResizeStart"
            />
        </CardShell>
    </div>
</template>

<script lang="ts" setup>
import { ref, computed, nextTick, watch, onMounted, onBeforeUnmount } from 'vue'
import { MdCatalog } from 'md-editor-v3'
import CardShell from '@/components/CardShell/src/index.vue'

/**
 * 文档目录
 *
 * 独立组件：只负责目录渲染、高亮跟随、宽度拖拽与记忆，
 * 自身嵌套一层 CardShell 提供卡片外观，可放进任意卡片容器中使用。
 */
const props = defineProps({
    /** 与编辑器绑定的 id */
    editorId: {
        type: String,
        required: true
    },
    /** 明暗主题 */
    theme: {
        type: String,
        default: 'light'
    },
    /** 目录最大层级 */
    maxDepth: {
        type: Number,
        default: 5
    },
    /** 目录同步来源：preview=跟随预览，editor=跟随源码 */
    syncWith: {
        type: String,
        default: 'preview'
    },
    /** 目录高亮跟随的滚动容器：选择器或元素 */
    scrollElement: {
        type: [String, Object],
        default: undefined
    },
    /** 滚动容器固定顶部高度 */
    scrollElementOffsetTop: {
        type: Number,
        default: 0
    },
    /** 宽度记忆的 localStorage 键 */
    storageKey: {
        type: String,
        default: 'markdown-catalog-width'
    },
    /** 默认宽度 */
    defaultWidth: {
        type: Number,
        default: 220
    },
    /** 最小宽度 */
    minWidth: {
        type: Number,
        default: 160
    },
    /** 最大宽度 */
    maxWidth: {
        type: Number,
        default: 420
    },
    /** 是否使用 fixed 定位：页面滚动时目录停留在视口内 */
    fixed: {
        type: Boolean,
        default: false
    },
})

const emit = defineEmits<{
    (e: 'click', event: MouseEvent, tocItem: { line?: number }): void
}>()

const innerRef = ref<HTMLElement | null>(null)
const slotRef = ref<HTMLElement | null>(null)
const width = ref(readStoredWidth())

/* ---------------- fixed 定位 ---------------- */
const FIXED_TOP = 16
const FIXED_BOTTOM = 16
const fixedTop = ref(FIXED_TOP)
const fixedLeft = ref(0)
const fixedHeight = ref(0)

/** fixed 时按占位元素的实时位置定位，保持与内容区对齐 */
function updateFixedPosition() {
    const slot = slotRef.value
    if (!slot) {
        return
    }
    const rect = slot.getBoundingClientRect()
    // 全屏模式铺满视口，直接以窗口为边界；否则以实际滚动容器为边界（如前台 .front-main）
    const inFocus = !!slot.closest('.markdown-container.is-focus')
    const scroller = inFocus ? null : resolveScrollElement()
    const viewport = scroller
        ? scroller.getBoundingClientRect()
        : { top: 0, bottom: window.innerHeight }
    const top = Math.max(viewport.top + FIXED_TOP, rect.top)
    const viewportHeight = viewport.bottom - top - FIXED_BOTTOM
    const contentHeight = rect.bottom - top
    // 高度取「视口剩余」与「容器剩余」的较小值：容器底部滚出时目录跟着缩短滚出；
    // 不强制最小高度，否则剩余空间不足时目录会被顶到页头上面
    const height = Math.max(0, Math.min(viewportHeight, contentHeight))
    fixedHeight.value = height
    fixedLeft.value = rect.left
    fixedTop.value = top
}

const catalogStyle = computed(() => {
    if (!props.fixed) {
        return { width: `${width.value}px` }
    }
    return {
        position: 'fixed',
        top: `${fixedTop.value}px`,
        left: `${fixedLeft.value}px`,
        width: `${width.value}px`,
        height: `${fixedHeight.value}px`,
        zIndex: 20,
        // 容器剩余高度为 0（已完全滚出）时隐藏，避免只留一条边框
        display: fixedHeight.value > 0 ? undefined : 'none'
    }
})

function onViewportChange() {
    if (props.fixed) {
        updateFixedPosition()
    }
}

watch(() => props.fixed, (value) => {
    if (value) {
        nextTick(updateFixedPosition)
    }
})

watch(width, () => {
    if (props.fixed) {
        updateFixedPosition()
    }
})
let resizeStartX = 0
let resizeStartWidth = 0

function readStoredWidth() {
    const saved = Number(localStorage.getItem(props.storageKey))
    return saved >= props.minWidth && saved <= props.maxWidth ? saved : props.defaultWidth
}

/**
 * 首屏渲染时滚动容器位置尚未定稿，先不让目录跟随，
 * 等布局稳定后再按实际位置定位一次。
 */
let activeReady = false
let followTimer: ReturnType<typeof setTimeout> | undefined
/** 监听占位元素尺寸/位置变化（全屏切换、目录展开等）后校正 fixed 位置 */
let slotObserver: ResizeObserver | null = null
/** 当前已绑定 scroll 的容器，切换视图时可能变化 */
let boundScroller: HTMLElement | null = null

function resolveScrollElement(): HTMLElement | null {
    const target = props.scrollElement as unknown as string | HTMLElement | undefined
    if (!target) {
        return null
    }
    return typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
}

/** 目录项与正文标题是同一份标题列表，按文档顺序渲染，可按下标一一对应 */
function getCatalogLinks(): HTMLElement[] {
    const box = innerRef.value
    return box ? Array.from(box.querySelectorAll<HTMLElement>('.md-editor-catalog-link')) : []
}

function getHeadingElements(scroller: HTMLElement): HTMLElement[] {
    const root = scroller.querySelector('.md-editor-preview') || scroller
    return Array.from(root.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5'))
}

/** md-editor 标在当前高亮项上的 class，运行时读取比缓存的回调参数更可靠 */
function getActiveLink(): HTMLElement | null {
    const box = innerRef.value
    return box ? box.querySelector<HTMLElement>('.md-editor-catalog-active') : null
}

/** 只把目录项挪进可视区，不做居中，避免目录来回跳动 */
function scrollItemIntoView(el: HTMLElement | null) {
    const box = innerRef.value
    if (!box || !el) {
        return
    }
    const boxRect = box.getBoundingClientRect()
    const elRect = el.getBoundingClientRect()
    const delta = elRect.top - boxRect.top
    if (delta >= 0 && delta + elRect.height <= boxRect.height) {
        return
    }
    const top = delta < 0
        ? box.scrollTop + delta - 8
        : box.scrollTop + delta - boxRect.height + elRect.height + 8
    box.scrollTo({ top, behavior: 'smooth' })
}

/**
 * 按实际滚动位置定位目录，不依赖 md-editor 抛出的中间态：
 * 预览态按标题位置自行计算当前章节，编辑态跟随它按源码行算好的高亮项。
 */
function syncCatalogScroll() {
    const box = innerRef.value
    const scroller = resolveScrollElement()
    if (!box) {
        return
    }
    if (scroller) {
        // 回到顶部时目录也回到顶部
        if (scroller.scrollTop <= 0) {
            if (box.scrollTop > 0) {
                box.scrollTo({ top: 0, behavior: 'smooth' })
            }
            return
        }
        const links = getCatalogLinks()
        const heads = getHeadingElements(scroller)
        if (links.length && links.length === heads.length) {
            const scrollerTop = scroller.getBoundingClientRect().top
            let activeIndex = 0
            heads.forEach((head, index) => {
                if (head.getBoundingClientRect().top - scrollerTop <= 20) {
                    activeIndex = index
                }
            })
            scrollItemIntoView(links[activeIndex])
            return
        }
    }
    // 编辑态：没有预览标题可算，直接跟随当前高亮项
    scrollItemIntoView(getActiveLink())
}

/** 滚动停下后再定位，避免滚动过程中频繁重排目录 */
function scheduleSync() {
    if (!activeReady) {
        return
    }
    clearTimeout(followTimer)
    followTimer = setTimeout(syncCatalogScroll, 120)
}

/** 绑定/切换滚动容器（阅读态是正文滚动容器，编辑态是 CodeMirror 的滚动节点） */
function bindScroller() {
    const next = resolveScrollElement()
    if (next === boundScroller) {
        return
    }
    boundScroller?.removeEventListener('scroll', scheduleSync)
    boundScroller = next
    boundScroller?.addEventListener('scroll', scheduleSync, { passive: true })
}

watch(() => props.scrollElement, () => {
    bindScroller()
    scheduleSync()
})

onMounted(async () => {
    await nextTick()
    window.addEventListener('scroll', onViewportChange, true)
    window.addEventListener('resize', onViewportChange)
    if (slotRef.value) {
        slotObserver = new ResizeObserver(onViewportChange)
        slotObserver.observe(slotRef.value)
    }
    if (props.fixed) {
        updateFixedPosition()
    }
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            if (!innerRef.value) {
                return
            }
            if (props.fixed) {
                updateFixedPosition()
            }
            activeReady = true
            bindScroller()
            syncCatalogScroll()
        })
    })
})

/** md-editor 抛出的高亮变化只作为触发信号，定位统一按 DOM 实况计算 */
function onCatalogActive() {
    scheduleSync()
}

function onCatalogClick(event: MouseEvent, tocItem: { line?: number }) {
    emit('click', event, tocItem)
}

function onResizeStart(event: PointerEvent) {
    if (event.button !== 0) {
        return
    }
    resizeStartX = event.clientX
    resizeStartWidth = width.value
    event.preventDefault()
    window.addEventListener('pointermove', onResizeMove)
    window.addEventListener('pointerup', onResizeEnd)
    window.addEventListener('pointercancel', onResizeEnd)
}

function onResizeMove(event: PointerEvent) {
    const raw = resizeStartWidth + event.clientX - resizeStartX
    width.value = Math.min(props.maxWidth, Math.max(props.minWidth, Math.round(raw)))
}

function stopResize() {
    window.removeEventListener('pointermove', onResizeMove)
    window.removeEventListener('pointerup', onResizeEnd)
    window.removeEventListener('pointercancel', onResizeEnd)
}

function onResizeEnd() {
    stopResize()
    localStorage.setItem(props.storageKey, String(width.value))
}

onBeforeUnmount(() => {
    stopResize()
    clearTimeout(followTimer)
    window.removeEventListener('scroll', onViewportChange, true)
    window.removeEventListener('resize', onViewportChange)
    slotObserver?.disconnect()
    slotObserver = null
    boundScroller?.removeEventListener('scroll', scheduleSync)
    boundScroller = null
})
</script>

<style scoped>
/* 占位元素：固定宽度撑住布局，目录 fixed 时正文位置不跳动 */
.markdown-catalog-slot {
    flex: none;
    align-self: stretch;
    min-width: 0;
}

/* 作为 flex 子项不参与拉伸，宽度由组件控制 */
.markdown-catalog {
    flex: none;
    width: 100%;
    height: 100%;
    overflow: hidden;
}

.markdown-catalog.is-fixed {
    box-shadow: var(--el-box-shadow-light, 0 4px 16px rgba(0, 0, 0, 0.08));
}

.markdown-catalog-head {
    flex: none;
    display: flex;
    align-items: center;
    height: 35px;
    box-sizing: border-box;
    padding: 0 12px;
    border-bottom: 1px solid var(--app-border, #eee);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.04em;
    color: var(--app-text-dim, #6b7280);
    white-space: nowrap;
}

.markdown-catalog-inner {
    flex: 1;
    min-height: 0;
    overflow-x: hidden;
    overflow-y: auto;
    padding: 8px 10px 16px;
}

/* 目录定位条：md-editor 默认绝对定位到最近的定位祖先，
   这里把 catalog 设为定位容器，竖线才会贴着目录列内部而不是跑到页面下方 */
.markdown-catalog-inner :deep(.md-editor-catalog) {
    position: relative;
    direction: ltr;
    padding-left: 10px;
    font-size: 13px;
    line-height: 1.5;
}

.markdown-catalog-inner :deep(.md-editor-catalog-indicator) {
    left: 0;
}

/* 右侧宽度拖拽条：覆盖在目录与内容区接缝上 */
.markdown-catalog-resizer {
    position: absolute;
    top: 0;
    right: -3px;
    bottom: 0;
    z-index: 5;
    width: 6px;
    cursor: col-resize;
    touch-action: none;
}

.markdown-catalog-resizer::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 2px;
    width: 2px;
    background-color: transparent;
    transition: background-color 0.15s;
}

.markdown-catalog-resizer:hover::after {
    background-color: var(--el-color-primary, #409eff);
}

/* 目录层级序号：顶级 1.，子级 1.1 / 1.1.1 … 按标题嵌套深度自动编号 */
.markdown-catalog-inner :deep(.md-editor-catalog-container) {
    counter-reset: toc1;
    font-variant-numeric: tabular-nums;
}

/* 每进入一个父级就重置它下面的各级计数器，保证同级连续、子级从头开始 */
.markdown-catalog-inner :deep(.md-editor-catalog-container > .md-editor-catalog-link) {
    counter-reset: toc2 toc3 toc4 toc5 toc6;
}
.markdown-catalog-inner :deep(.md-editor-catalog-container > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link) {
    counter-reset: toc3 toc4 toc5 toc6;
}
.markdown-catalog-inner :deep(.md-editor-catalog-container > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link) {
    counter-reset: toc4 toc5 toc6;
}
.markdown-catalog-inner :deep(.md-editor-catalog-container > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link) {
    counter-reset: toc5 toc6;
}
.markdown-catalog-inner :deep(.md-editor-catalog-container > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link) {
    counter-reset: toc6;
}

.markdown-catalog-inner :deep(.md-editor-catalog-container > .md-editor-catalog-link > span)::before {
    counter-increment: toc1;
    content: counter(toc1) ".";
    margin-right: 4px;
    color: var(--app-text-placeholder, #cbd5e1);
}
.markdown-catalog-inner :deep(.md-editor-catalog-container > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > span)::before {
    counter-increment: toc2;
    content: counter(toc1) "." counter(toc2);
    margin-right: 4px;
    color: var(--app-text-placeholder, #cbd5e1);
}
.markdown-catalog-inner :deep(.md-editor-catalog-container > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > span)::before {
    counter-increment: toc3;
    content: counter(toc1) "." counter(toc2) "." counter(toc3);
    margin-right: 4px;
    color: var(--app-text-placeholder, #cbd5e1);
}
.markdown-catalog-inner :deep(.md-editor-catalog-container > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > span)::before {
    counter-increment: toc4;
    content: counter(toc1) "." counter(toc2) "." counter(toc3) "." counter(toc4);
    margin-right: 4px;
    color: var(--app-text-placeholder, #cbd5e1);
}
.markdown-catalog-inner :deep(.md-editor-catalog-container > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > .md-editor-catalog-wrapper > .md-editor-catalog-link > span)::before {
    counter-increment: toc5;
    content: counter(toc1) "." counter(toc2) "." counter(toc3) "." counter(toc4) "." counter(toc5);
    margin-right: 4px;
    color: var(--app-text-placeholder, #cbd5e1);
}

/* 阅读模式标题本身已带序号（如「5.1」），由外层加 class 关闭自动编号 */
.markdown-catalog.is-plain-numbering .markdown-catalog-inner :deep(.md-editor-catalog-container .md-editor-catalog-link > span)::before {
    content: none;
    counter-increment: none;
}
</style>
