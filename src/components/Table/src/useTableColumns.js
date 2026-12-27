import { computed, unref } from 'vue'

const MEASURE_FONT = '13px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Helvetica, Arial, sans-serif'
const MIN_AUTO_WIDTH = 60
const MAX_AUTO_WIDTH = 400
// 单元格左右 padding 20 + 安全余量 8
const CELL_EXTRA_WIDTH = 28
const FILTER_ICON_WIDTH = 22
const SORT_ICON_WIDTH = 18

let measureContext = null

function parsePx(value) {
    if (value === undefined || value === null || value === '') {
        return null
    }
    const num = typeof value === 'number' ? value : parseFloat(String(value))
    return Number.isFinite(num) && num > 0 ? num : null
}

function getTextWidth(text) {
    if (text === undefined || text === null || text === '') {
        return 0
    }
    const str = String(text)
    if (typeof document === 'undefined') {
        return str.length * 13
    }
    if (!measureContext) {
        measureContext = document.createElement('canvas').getContext('2d')
    }
    if (!measureContext) {
        return str.length * 13
    }
    measureContext.font = MEASURE_FONT
    return measureContext.measureText(str).width
}

function getCellText(row, column) {
    const field = column.field
    if (!field) {
        return ''
    }
    const fixLabel = row[`${field}_fix_label`]
    if (fixLabel !== undefined && fixLabel !== null && fixLabel !== '') {
        return fixLabel
    }
    if (column.isTransform && row[`${field}_name`]) {
        return row[`${field}_name`]
    }
    const value = row[field]
    if (value === undefined || value === null || typeof value === 'object') {
        return ''
    }
    return value
}

function buildFilters(col, rows) {
    const filterMap = new Map()
    rows.forEach((row) => {
        const value = row[col.field]
        if (!filterMap.has(value)) {
            const label = row[`${col.field}_fix_label`] || row[`${col.field}_name`] || value
            filterMap.set(value, { label, value })
        }
    })
    return [...filterMap.values()]
}

function applySeqWidth(col, rows) {
    // 序号列按表头与序号内容估算宽度，不参与剩余宽度均分
    let maxWidth = getTextWidth(col.title ?? '序号')
    const seqWidth = getTextWidth(String(rows.length || 1))
    if (seqWidth > maxWidth) {
        maxWidth = seqWidth
    }
    col.width = `${Math.min(Math.max(Math.ceil(maxWidth) + CELL_EXTRA_WIDTH, 40), 200)}px`
}

function applyAutoWidth(col, rows, showFilterIcon) {
    // 按表头 + 内容估算列宽，作为 vxe 自动分配的基础最小宽度
    let maxWidth = getTextWidth(col.title ?? col.field)
    rows.forEach((row) => {
        const width = getTextWidth(getCellText(row, col))
        if (width > maxWidth) {
            maxWidth = width
        }
    })
    let extra = CELL_EXTRA_WIDTH
    if (col.filters && showFilterIcon) {
        extra += FILTER_ICON_WIDTH
    }
    if (col.sortable) {
        extra += SORT_ICON_WIDTH
    }
    const contentWidth = Math.ceil(maxWidth) + extra
    const maxWidthLimit = parsePx(col.maxWidth)
    if (maxWidthLimit !== null) {
        // 配置 maxWidth 时使用固定宽度，避免 vxe 分配剩余宽度时突破上限
        col.width = `${Math.min(Math.max(contentWidth, MIN_AUTO_WIDTH), maxWidthLimit)}px`
    } else {
        col.minWidth = Math.min(Math.max(contentWidth, MIN_AUTO_WIDTH), MAX_AUTO_WIDTH)
    }
}

function addDefaultSlot(col) {
    if (col.slots || col.formatter || !col.field) {
        return
    }
    col.slots = {
        default: ({ row, column }) => {
            const field = column.field
            const fixLabel = row[`${field}_fix_label`]
            if (fixLabel !== undefined && fixLabel !== null && fixLabel !== '') {
                return fixLabel
            }
            if (!!col.isTransform && row[`${field}_name`]) {
                return row[`${field}_name`]
            }
            return row[field]
        }
    }
}

/**
 * 列配置计算：统一列宽/对齐、为常规列生成过滤条件、isTransform 列插槽
 */
export default function useTableColumns({ data, getGridOption, columnAutoWidth }) {
    return computed(() => {
        const gridOption = unref(getGridOption())
        // 对齐优先级：列级 > 表格级 > 兜底 left
        const tableAlign = gridOption.align || 'left'
        // 列宽自适应开关：优先取外部传入的 computed，其次取 gridOption 配置，默认开启
        const isAutoWidth = columnAutoWidth
            ? unref(columnAutoWidth) !== false
            : gridOption.columnAutoWidth !== false
        const showFilterIcon = gridOption.filterConfig?.showIcon !== false
        const rows = unref(data) || []
        return (unref(gridOption.columns) || []).map((item) => {
            const col = { ...item }
            const align = col.align ?? tableAlign
            const hasWidth = col.width !== undefined || col.minWidth !== undefined
            if (col.type === 'checkbox' || col.type === 'radio') {
                if (!hasWidth) {
                    col.width = '40px'
                }
                col.align = 'center'
            } else if (col.type === 'seq') {
                if (!hasWidth) {
                    applySeqWidth(col, rows)
                }
                col.align = align
            } else {
                col.align = align
                if (!isAutoWidth && !hasWidth) {
                    col.minWidth = '100px'
                }
                if (isAutoWidth && col.showOverflow === undefined) {
                    col.showOverflow = true
                }
                if (!col.filters && col.field && col.field !== '_action') {
                    col.filters = buildFilters(col, rows)
                }
                if (isAutoWidth && !hasWidth && col.field !== '_action') {
                    applyAutoWidth(col, rows, showFilterIcon)
                }
            }
            addDefaultSlot(col)
            return col
        })
    })
}
