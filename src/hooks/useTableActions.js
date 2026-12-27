import { reactive, h, resolveComponent } from 'vue'

export default function(config = {}) {
    const {
        permission,
        actions = [],
        columnWidth,
        width,
        minWidth,
        fixed = 'right',
        align = 'center',
        autoWidth = true,
        textShow,
        ...rest
    } = config

    // 兜底宽度：显式 columnWidth / width 优先，否则默认 150
    const explicitWidth = columnWidth > 0 ? columnWidth : width
    const fallbackWidth = 150
    const initialWidth = explicitWidth ?? fallbackWidth
    const initialMinWidth = minWidth ?? initialWidth

    // 是否锁定宽度：显式指定宽度或关闭自动测量时，不再回写列宽
    const isLockWidth = explicitWidth !== undefined || minWidth !== undefined || autoWidth === false

    // 单元格左右内边距补偿
    const offsetWidth = 20
    const column = reactive({
        title: '操作',
        field: '_action',
        fixed: fixed === false ? undefined : fixed,
        align,
        width: initialWidth,
        minWidth: initialMinWidth,
        show: true,
        showOverflow: false,
        slots: {
            default({ row, rowIndex }) {
                return h('div', { style: { display: 'table-cell', height: '1px' } }, [
                    h(resolveComponent('c-table-action'), {
                        row,
                        rowIndex,
                        permission,
                        actions,
                        textShow,
                        onWidthChange(width) {
                            if (isLockWidth) {
                                return
                            }
                            if (!width) {
                                return
                            }
                            column.width = width + offsetWidth
                            column.minWidth = column.width
                        },
                        onButtonCountChange(count) {
                            column.show = count > 0
                        }
                    })
                ])
            }
        }
    })

    Object.assign(column, rest)
    return column
}
