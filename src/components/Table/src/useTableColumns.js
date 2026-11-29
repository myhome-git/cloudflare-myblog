import { computed, unref } from 'vue'

/**
 * 列配置计算：统一列宽/对齐、为常规列生成过滤条件、isTransform 列插槽
 *
 * 对齐：默认**左对齐**，且表头跟随单元格（vxe 的 headerAlign 不设时跟随 align）。
 * 本工程约定所有表格统一左对齐，包括多选、序号、操作列；
 * 个别列若确需居中/右对齐，在 columns 里显式写 align/headerAlign 覆盖。
 */
export default function useTableColumns({ data, getGridOption }) {
    return computed(() => {
        return (unref(getGridOption().columns) || []).map((item) => {
            const align = item.align || 'left'
            // 表头显式跟随，避免依赖 vxe 的隐式继承
            item.headerAlign = item.headerAlign || align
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