import { computed, unref } from 'vue'

/**
 * 列配置计算：统一列宽/对齐、为常规列生成过滤条件、isTransform 列插槽
 */
export default function useTableColumns({ data, getGridOption }) {
    return computed(() => {
        // 对齐优先级：列级 > 表格级 > 兜底 left
        const tableAlign = unref(getGridOption().align) || 'left'
        return (unref(getGridOption().columns) || []).map((item) => {
            const align = item.align || tableAlign
            switch (item.type) {
                case 'checkbox':
                    Object.assign(item, { width: '40px', align: 'center' })
                    break
                case 'radio':
                    Object.assign(item, { width: '40px', align: 'center' })
                    break
                case 'seq':
                    Object.assign(item, { minWidth: '60px', align })
                    break
                default: {
                    const filterMap = new Map()
                    unref(data).forEach((row) => {
                        const value = row[item.field]
                        if (!filterMap.has(value)) {
                            const label = row[`${item.field}_fix_label`] || row[`${item.field}_name`] || value
                            filterMap.set(value, { label, value })
                        }
                    })
                    Object.assign(item, {
                        minWidth: '100px', align,
                        filters: [...filterMap.values()]
                    })
                    break
                }
            }
            if (!item.slots && !item.formatter && item.field) {
                Object.assign(item, {
                    slots: {
                        default: ({ row, column }) => {
                            const field = column.field
                            const fixLabel = row[`${field}_fix_label`]
                            if (fixLabel !== undefined && fixLabel !== null && fixLabel !== '') {
                                return fixLabel
                            }
                            if (!!item.isTransform && row[`${field}_name`]) {
                                return row[`${field}_name`]
                            }
                            return row[field]
                        }
                    }
                })
            }
            return item
        })
    })
}