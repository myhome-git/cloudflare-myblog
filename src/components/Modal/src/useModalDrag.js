/**
 * 自定义模态框拖拽
 * - 基于 transform: translate() 移动，不改变 position（保持 fixed 布局）
 * - 全屏不可拖动，非全屏可拖动
 * - 弹出层 .el-overlay-dialog 尺寸变化（窗口变化）时自动恢复居中
 * - 全屏↔非全屏切换时自动恢复居中
 * - 通过 watch(modalTitleRef) 动态绑定/解绑，适配 destroy-on-close 生命周期
 */
import { watch, onUnmounted } from 'vue'

export default function useModalDrag(modalTitleRef, { isFullscreen }) {
    // 当前弹窗的弹出层容器（.el-overlay-dialog）
    let wrap = null
    // 拖拽过程中的起始坐标与起始偏移
    let startX = 0
    let startY = 0
    let startTranslateX = 0
    let startTranslateY = 0
    let isDragging = false
    // 当前偏移量
    let currentX = 0
    let currentY = 0
    // 弹出层尺寸观察器
    let resizeObserver = null

    // 设置 transform 偏移（偏移为 0 时清除，恢复居中）
    function setTranslate(x, y) {
        currentX = x
        currentY = y
        if (wrap) {
            wrap.style.transform = (x === 0 && y === 0) ? '' : `translate(${x}px, ${y}px)`
        }
    }

    // 恢复居中
    function resetPosition() {
        setTranslate(0, 0)
    }

    // 对称边界限制（留 20px 边距）
    function getLimit() {
        if (!wrap) {
            return { minX: 0, maxX: 0, minY: 0, maxY: 0 }
        }
        const modal = wrap.querySelector('.el-dialog')
        if (!modal) {
            return { minX: 0, maxX: 0, minY: 0, maxY: 0 }
        }
        const halfX = (wrap.offsetWidth - modal.offsetWidth) / 2
        const halfY = (wrap.offsetHeight - modal.offsetHeight) / 2
        const maxX = Math.max(halfX - 20, 0)
        const maxY = Math.max(halfY - 20, 0)
        return { minX: -maxX, maxX, minY: -maxY, maxY }
    }

    // 缓存边界限制，避免每帧从 DOM 读取布局属性
    let cachedLimit = null

    // rAF 节流：同一帧内只执行最后一次更新
    let rafId = null
    let pendingX = 0
    let pendingY = 0

    function flushTranslate() {
        rafId = null
        setTranslate(pendingX, pendingY)
    }

    // 鼠标移动：计算新位置并应用边界限制
    function handleMouseMove(e) {
        if (!isDragging) { return }
        // 使用缓存的边界限制，避免强制布局重排
        const newX = Math.min(Math.max(startTranslateX + (e.clientX - startX), cachedLimit.minX), cachedLimit.maxX)
        const newY = Math.min(Math.max(startTranslateY + (e.clientY - startY), cachedLimit.minY), cachedLimit.maxY)
        pendingX = newX
        pendingY = newY
        // rAF 节流：同一帧内多次移动只执行最后一次 setTranslate
        if (!rafId) {
            rafId = requestAnimationFrame(flushTranslate)
        }
    }

    // 鼠标松开：解绑全局事件，清除 rAF 和 will-change
    function handleMouseUp() {
        if (!isDragging) { return }
        isDragging = false
        if (rafId) {
            cancelAnimationFrame(rafId)
            rafId = null
        }
        // 立即应用最终位置，保证松开瞬间位置准确
        flushTranslate()
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
        // 移除 will-change 提示
        if (wrap) {
            wrap.style.willChange = ''
        }
    }

    // 鼠标按下：开始拖拽
    function handleMouseDown(e) {
        // 全屏模式不可拖动
        if (isFullscreen.value) { return }
        // 忽略标题栏按钮区域（全屏/关闭按钮）
        if (e.target.closest('button') || e.target.closest('.title-button')) { return }
        // 定位当前弹窗的弹出层（避免多弹窗选错）
        wrap = e.currentTarget.closest('.el-overlay-dialog')
        if (!wrap) { return }

        e.preventDefault()
        // 缓存边界限制（仅在拖拽开始时读取一次 DOM 布局属性）
        cachedLimit = getLimit()
        startX = e.clientX
        startY = e.clientY
        startTranslateX = currentX
        startTranslateY = currentY
        isDragging = true

        // 提示浏览器将 transform 提升到合成层，减少重绘
        wrap.style.willChange = 'transform'

        document.addEventListener('mousemove', handleMouseMove)
        document.addEventListener('mouseup', handleMouseUp)
    }

    // 弹窗打开/关闭时动态绑定/解绑 mousedown，并同步观察弹出层尺寸
    watch(modalTitleRef, (newEl, oldEl) => {
        // 解绑旧元素
        if (oldEl) {
            oldEl.removeEventListener('mousedown', handleMouseDown)
        }
        if (resizeObserver) {
            resizeObserver.disconnect()
            resizeObserver = null
        }
        // 清理拖拽状态
        isDragging = false
        if (rafId) {
            cancelAnimationFrame(rafId)
            rafId = null
        }
        if (wrap) {
            wrap.style.willChange = ''
        }
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
        wrap = null
        cachedLimit = null
        // 绑定新元素
        if (newEl) {
            newEl.addEventListener('mousedown', handleMouseDown)
            // 观察弹出层尺寸变化（窗口变化时 wrap 尺寸必然变化）→ 恢复居中
            wrap = newEl.closest('.el-overlay-dialog')
            if (wrap) {
                resizeObserver = new ResizeObserver(() => resetPosition())
                resizeObserver.observe(wrap)
            }
        }
    })

    // 全屏↔非全屏切换时恢复居中
    watch(isFullscreen, () => {
        resetPosition()
    })

    // 组件卸载时清理
    onUnmounted(() => {
        if (modalTitleRef.value) {
            modalTitleRef.value.removeEventListener('mousedown', handleMouseDown)
        }
        if (rafId) {
            cancelAnimationFrame(rafId)
            rafId = null
        }
        if (wrap) {
            wrap.style.willChange = ''
        }
        if (resizeObserver) {
            resizeObserver.disconnect()
            resizeObserver = null
        }
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
    })
}