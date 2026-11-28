import { reactive, h, resolveComponent } from 'vue'
export default function(config = {}) {
    const { permission, actions = [], columnWidth, textShow } = config

    // 列默认宽度
    const defaultWidth = columnWidth > 0 ? columnWidth : 150

    // 是否锁定宽度
    const isLockWidth = columnWidth > 0

    // 默认偏移补偿值
    const offsetWidth = 40
    const column = reactive({
        title: '操作',
        field: '_action',
        fixed: 'right',
        width: defaultWidth,
        minWidth: defaultWidth,
        show: true,
        isLockWidth,
        showOverflow: false,
        slots: {
            default({ row, rowIndex }) {
                return h('div', { style: { padding: '0 10px', display: 'table-cell', height: '1px' } }, [
                    h(resolveComponent('c-table-action'), {
                        row,
                        rowIndex,
                        permission,
                        actions,
                        textShow,
                        onWidthChange(width) {
                            if(isLockWidth){
                                return
                            }
                            if (!width) {
                                return
                            }
                            const newWidth = width + offsetWidth
                            if (newWidth > column.width) {
                                column.width = newWidth
                            }
                        },
                        onButtonCountChange(count) {
                            column.show = count > 0
                        }
                    })
                ])
            }
        }
    })

        ;['permission', 'actions', 'columnWidth', 'textShow'].forEach(key => delete config[key])

    Object.assign(column, config)
    return column
}