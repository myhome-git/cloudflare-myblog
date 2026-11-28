import { computed, unref } from 'vue'

/**
 * 列配置计算：统一列宽/对齐、为常规列生成过滤条件、isTransform 列插槽
 */
export default function useTableColumns({ data, getGridOption }) {
    return computed(() => {
        return (unref(getGridOption().columns) || []).map((item) => {
            const align = item.align || 'center'
            switch (item.type) {
                case 'checkbox':
                    Object.assign(item, { width: '50px', align })
                    break
                case 'radio':
                    Object.assign(item, { width: '50px', align })
                    break
                case 'seq':
                    Object.assign(item, { minWidth: '60px', align })
                    break
                default:
                    Object.assign(item, {
                        minWidth: '100px', align,
                        filters: [...new Set(unref(data).map((i) => i[item.field]))].map((i) => ({ label: i, value: i }))
                    })
                    break
            }
            if (!!item.isTransform && !item.slots) {
                Object.assign(item, {
                    slots: {
                        default: ({ row, column }) => {
                            return row[`${column.field}Name`] || row[column.field]
                        }
                    }
                })
            }
            return item
        })
    })
}