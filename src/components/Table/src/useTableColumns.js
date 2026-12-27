import { computed, unref } from 'vue'

/**
 * 列配置计算：统一列宽/对齐、为常规列生成过滤条件、isTransform 列插槽
 */
export default function useTableColumns({ data, getGridOption, columnAutoWidth }) {
    return computed(() => {
        // 对齐优先级：列级 > 表格级 > 兜底 left
        const tableAlign = unref(getGridOption().align) || 'left'
        // 列宽自适应开关：优先取外部传入的 computed，其次取 gridOption 配置，默认开启
        const isAutoWidth = columnAutoWidth
            ? unref(columnAutoWidth) !== false
            : unref(getGridOption().columnAutoWidth) !== false
        return (unref(getGridOption().columns) || []).map((item) => {
            const col = { ...item }
            const align = col.align ?? tableAlign
            const hasWidth = col.width !== undefined || col.minWidth !== undefined
            switch (col.type) {
                case 'checkbox':
                case 'radio':
                    if (!hasWidth) {
                        col.width = '40px'
                    }
                    col.align = 'center'
                    break
                case 'seq':
                    if (!hasWidth) {
                        col.minWidth = '60px'
                    }
                    col.align = align
                    break
                default: {
                    col.align = align
                    if (!isAutoWidth && !hasWidth) {
                        col.minWidth = '100px'
                    }
                    if (isAutoWidth && col.showOverflow === undefined) {
                        col.showOverflow = true
                    }
                    if (!col.filters && col.field && col.field !== '_action') {
                        const filterMap = new Map()
                        unref(data).forEach((row) => {
                            const value = row[col.field]
                            if (!filterMap.has(value)) {
                                const label = row[`${col.field}_fix_label`] || row[`${col.field}_name`] || value
                                filterMap.set(value, { label, value })
                            }
                        })
                        col.filters = [...filterMap.values()]
                    }
                    break
                }
            }
            if (!col.slots && !col.formatter && col.field) {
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
            return col
        })
    })
}
