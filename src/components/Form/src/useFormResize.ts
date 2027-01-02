import { ref, onMounted, onUnmounted, unref } from 'vue'
import type { MaybeRef } from 'vue'

/**
 * 表单栅格自适应
 *
 * 按容器宽度决定每个表单项占几列（24 栅格制），容器尺寸变化时重算。
 */
export default function useFormResize(containerRef: MaybeRef<HTMLElement | null>) {
    const aFormItemSpan = ref(24)
    const loadingMask = ref(false)

    let resizeObserver: ResizeObserver | null = null
    let timer: ReturnType<typeof setTimeout> | null = null
    let measured = false

    const breakpoints = [
        { max: 480, span: 24 },
        { max: 768, span: 12 },
        { max: 1024, span: 8 },
        { max: 1400, span: 6 },
        { max: Infinity, span: 4 }
    ]

    function calcSpanByWidth(containerWidth: number) {
        if (!containerWidth) { return false }
        aFormItemSpan.value = breakpoints.find((bp) => containerWidth < bp.max)!.span
        return true
    }

    function calcItemSpan(entries: ResizeObserverEntry[]) {
        let updated = false
        for (const entry of entries) {
            if (calcSpanByWidth(entry.contentRect.width)) { updated = true }
        }
        return updated
    }

    const debouncedResizeHandler = (entries: ResizeObserverEntry[]) => {
        if (timer) { clearTimeout(timer) }
        loadingMask.value = false
        const apply = () => {
            if (calcItemSpan(entries)) { measured = true }
            setTimeout(() => { loadingMask.value = false }, 100)
        }
        // 弹窗内容挂载时可能仍处于 display:none，测到的宽度为 0，不能一直用默认值 24；
        // 首次拿到有效宽度时立即定档，后续尺寸变化再走防抖
        if (measured) {
            timer = setTimeout(apply, 100)
        } else {
            apply()
        }
    }

    onMounted(() => {
        const containerEl = unref(containerRef)
        if (containerEl) {
            if (calcSpanByWidth(containerEl.clientWidth)) { measured = true }
            resizeObserver = new ResizeObserver(debouncedResizeHandler)
            resizeObserver.observe(containerEl)
        }
        setTimeout(() => { loadingMask.value = false }, 500)
    })

    onUnmounted(() => {
        if (resizeObserver) { resizeObserver.disconnect() }
        if (timer) { clearTimeout(timer) }
    })

    return { aFormItemSpan, loadingMask }
}
