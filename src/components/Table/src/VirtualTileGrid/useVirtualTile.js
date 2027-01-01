import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

/** 卡片固定高度 / 最小宽度 / 行列间距 / 容器内边距 / 上下多渲染的行数 / 距窗口边缘续接行数 */
const CARD_HEIGHT = 108
const CARD_MIN_WIDTH = 132
const GAP = 12
const PADDING = 12
const OVERSCAN = 2
const PREFETCH_ROWS = 2

/**
 * 平铺模式虚拟滚动计算：
 * 按容器宽度算列数，只渲染可视区域内的行（上下各多渲染 OVERSCAN 行）
 * - 虚拟高度按当前缓存窗口条数计算
 * - 数据变化（前置更旧页 / 追加更新页 / 裁剪远端页）时用「绝对行号 + 行内偏移」锚定视线，画面不跳
 * - 滚动接近窗口顶部/底部时由外层触发续接上一页/下一页
 */
export function useVirtualTile({ wrapRef, items, itemKey, selectedKeys, windowOffset }) {
    const scrollTop = ref(0)
    const viewportHeight = ref(0)
    const viewportWidth = ref(0)
    let resizeObserver = null

    const rowHeight = CARD_HEIGHT + GAP

    function measure() {
        const el = wrapRef.value
        if (!el) {
            return
        }
        viewportWidth.value = el.clientWidth
        viewportHeight.value = el.clientHeight
    }

    onMounted(() => {
        measure()
        resizeObserver = new ResizeObserver(measure)
        resizeObserver.observe(wrapRef.value)
    })

    onUnmounted(() => {
        resizeObserver?.disconnect()
        resizeObserver = null
    })

    const columns = computed(() => {
        const innerWidth = (viewportWidth.value || 0) - PADDING * 2
        if (innerWidth <= 0) {
            return 1
        }
        return Math.max(1, Math.floor((innerWidth + GAP) / (CARD_MIN_WIDTH + GAP)))
    })

    // 数据或窗口起点变化：按绝对行号锚定，前置/裁剪都不会让正在看的内容跳走
    watch([items, windowOffset], ([newItems, newOffset], [oldItems, oldOffset]) => {
        const el = wrapRef.value
        if (!oldItems?.length || !newItems?.length) {
            scrollTop.value = 0
            if (el) {
                el.scrollTop = 0
            }
            return
        }
        const cols = columns.value
        const oldScroll = scrollTop.value
        const oldRow = Math.max(0, Math.floor(oldScroll / rowHeight))
        const frac = oldScroll - oldRow * rowHeight
        const anchorAbs = (oldOffset || 0) + oldRow * cols
        const local = anchorAbs - (newOffset || 0)
        if (local < 0 || local >= newItems.length) {
            scrollTop.value = 0
            if (el) {
                el.scrollTop = 0
            }
            return
        }
        const nextScroll = Math.max(0, Math.floor(local / cols) * rowHeight + frac)
        scrollTop.value = nextScroll
        nextTick(() => {
            if (wrapRef.value) {
                wrapRef.value.scrollTop = nextScroll
            }
        })
    })

    const rowCount = computed(() => Math.ceil(items().length / columns.value))

    const totalHeight = computed(() => {
        if (rowCount.value === 0) {
            return 0
        }
        return PADDING * 2 + rowCount.value * rowHeight - GAP
    })

    const startRow = computed(() => {
        return Math.max(0, Math.floor(Math.max(0, scrollTop.value - PADDING) / rowHeight) - OVERSCAN)
    })

    const endRow = computed(() => {
        const h = viewportHeight.value || 400
        const last = Math.ceil((scrollTop.value + h) / rowHeight) + OVERSCAN
        return Math.min(rowCount.value - 1, last)
    })

    const selectedSet = computed(() => new Set(selectedKeys() || []))

    const visibleRows = computed(() => {
        const list = items()
        if (list.length === 0) {
            return []
        }
        const cols = columns.value
        const keyField = itemKey()
        const result = []
        for (let r = startRow.value; r <= endRow.value; r += 1) {
            const rowItems = []
            for (let c = 0; c < cols; c += 1) {
                const index = r * cols + c
                if (index >= list.length) {
                    break
                }
                const row = list[index]
                const key = row?.[keyField] ?? index
                rowItems.push({
                    row,
                    key,
                    selected: selectedSet.value.has(key)
                })
            }
            result.push({
                rowIndex: r,
                items: rowItems,
                placeholders: Math.max(0, cols - rowItems.length)
            })
        }
        return result
    })

    function rowStyle(rowIndex) {
        return {
            top: `${PADDING + rowIndex * rowHeight}px`,
            height: `${CARD_HEIGHT}px`,
            gap: `${GAP}px`
        }
    }

    const scrollDirection = ref('')

    function onScroll() {
        const next = wrapRef.value?.scrollTop || 0
        if (next > scrollTop.value + 1) {
            scrollDirection.value = 'down'
        } else if (next < scrollTop.value - 1) {
            scrollDirection.value = 'up'
        }
        scrollTop.value = next
    }

    /** 滚动接近窗口顶部：可续接上一页 */
    const nearTop = computed(() => {
        if (!items().length) {
            return false
        }
        return Math.max(0, scrollTop.value - PADDING) / rowHeight <= PREFETCH_ROWS
    })

    /** 滚动接近窗口底部：可续接下一页 */
    const nearBottom = computed(() => {
        if (!items().length) {
            return false
        }
        const h = viewportHeight.value || 400
        const bottomRow = (scrollTop.value + h - PADDING) / rowHeight
        return rowCount.value - bottomRow <= PREFETCH_ROWS
    })

    return {
        totalHeight,
        visibleRows,
        rowStyle,
        onScroll,
        scrollDirection,
        nearTop,
        nearBottom
    }
}
