import { ref, reactive } from 'vue'

/**
 * Table 组件基础响应式状态与容器高度测量
 * - 通过 .c-ref-point 测量容器实际高度，动态传给 vxe-grid（不读取 vxe-grid 内部实现）
 */
export default function useTableStatus() {
    const emptyTop = ref('40px')
    const refPointEl = ref(null)
    const containerHeight = ref(0)
    const containerWidth = ref(0)
    const tableLoadingMask = ref(true)
    const data = ref([])
    const loaded = ref(false)

    // 错误显示
    const errorAlert = reactive({
        message: '',
        type: 'error'
    })

    const pager = reactive({
        total: 0,
        pageIndex: 1,
        pageSize: 50
    })

    let resizeObserver = null
    let lastWidth = 0

    // 容器尺寸变化时短暂显示遮罩，并将新高度/宽度同步给表格
    function initRefPointObserver() {
        const el = refPointEl.value
        if (!el || resizeObserver) { return }
        resizeObserver = new ResizeObserver((entries) => {
            for (const entry of entries) {
                const h = Math.trunc(entry.contentRect.height)
                if (h > 0 && h !== containerHeight.value) {
                    tableLoadingMask.value = true
                    setTimeout(() => {
                        containerHeight.value = h
                        setTimeout(() => tableLoadingMask.value = false, 100)
                    }, 100)
                }
                const w = Math.trunc(entry.contentRect.width)
                if (w > 0 && w !== lastWidth) {
                    lastWidth = w
                    containerWidth.value = w
                }
            }
        })
        resizeObserver.observe(el)
    }

    function disconnectRefPointObserver() {
        resizeObserver?.disconnect()
        resizeObserver = null
        lastWidth = 0
    }

    return {
        emptyTop,
        refPointEl,
        containerHeight,
        containerWidth,
        tableLoadingMask,
        data,
        loaded,
        errorAlert,
        pager,
        initRefPointObserver,
        disconnectRefPointObserver
    }
}