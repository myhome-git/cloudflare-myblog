import useTableActions from '@/hooks/useTableActions'
import useGrid from '@/hooks/useGrid'
import { showModal } from '@/hooks/useModal'
import { handleDecodemultiple } from '@/utils/utils'
import api from './api'
import ModalAdd from './modal/add.vue'

export default function({ permission, pageData, gridRef }) {
    const tabKey = 'table'
    const { getTable } = useGrid({ ref: gridRef, tabKey })
    const { reload, checkboxData } = getTable(tabKey)

    const tableAction = useTableActions({
        permission,
        actions: [
            {
                title: '编辑',
                code: 'edit',
                onClick(row) {
                    return showModal(
                        ModalAdd,
                        { data: row },
                        { status: 'edit', title: '编辑日记', width: 1000, height: 768 }
                    ).then(() => {
                        reload()
                    })
                }
            },
            {
                title: '删除',
                code: 'remove',
                onClick(row) {
                    return api.delete([row.id]).then(() => {
                        reload()
                    })
                }
            }
        ]
    })

    const beforeColumns = [
        {
            type: 'checkbox',
            fixed: 'left'
        },
        {
            type: 'seq',
            title: '序号',
            fixed: 'left',
            width: '70px'
        },
        {
            title: 'ID',
            field: 'id',
            width: '80px'
        },
        {
            title: '内容摘要',
            field: 'jianshu',
            align: 'left',
            minWidth: 320
        },
        {
            title: '创建时间',
            field: 'create_time',
            width: '160px'
        }
    ]

    const syncCol = ref([])
    const columns = computed(() => {
        const permissionTableAction = tableAction.show ? [{ ...tableAction }] : []
        return beforeColumns.concat(unref(syncCol).concat(permissionTableAction))
    })

    return {
        title: '日常记事',
        tabKey,
        permission,
        actions: [
            {
                title: '新增',
                code: 'add',
                position: 'left',
                onClick() {
                    return showModal(
                        ModalAdd,
                        { data: {} },
                        { status: 'add', title: '新增日记', width: 1000, height: 768 }
                    ).then(() => {
                        reload()
                    })
                }
            },
            {
                title: '批量删除',
                code: 'remove',
                options: {
                    disabled() {
                        return unref(checkboxData).length < 1
                    }
                },
                onClick() {
                    return api.delete(unref(checkboxData).map((item) => item.id)).then(() => {
                        reload()
                    })
                }
            }
        ],
        columns,
        data: (params = {}) => {
            return api.page({ ...params, ...pageData }).then((res) => {
                const rows = (res?.content || []).map((item) => {
                    // 正文是加扰存储：先解码，再截取前 50 字作为列表摘要
                    try {
                        const decoded = handleDecodemultiple({ content: item.content }, item.key, ['content'])
                        return { ...item, jianshu: (decoded.content || '').slice(0, 50) }
                    } catch {
                        return { ...item, jianshu: item.jianshu || '' }
                    }
                })
                return { content: rows, total: res?.total || 0 }
            })
        }
    }
}