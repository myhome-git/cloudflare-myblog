import useTableActions from '@/hooks/useTableActions'
import useGrid from '@/hooks/useGrid'
import api from './api'
import { showModal } from '@/hooks/useModal'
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
                        { status: 'edit', title: '编辑基础配置', width: 560 }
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
            fixed: 'left'
        },
        {
            title: 'ID',
            field: 'id',
            width: '80px'
        },
        {
            title: '类型',
            field: 'type',
            align: 'left',
            minWidth: 140
        },
        {
            title: '键',
            field: 'key',
            align: 'left',
            minWidth: 160
        },
        {
            title: '值',
            field: 'value',
            align: 'left',
            minWidth: 200
        },
        {
            title: '备注',
            field: 'remark',
            align: 'left',
            minWidth: 160
        },
        {
            title: '创建时间',
            field: 'create_time',
            width: '160px'
        },
        {
            title: '更新时间',
            field: 'update_time',
            width: '160px'
        }
    ]

    const syncCol = ref([])
    const columns = computed(() => {
        const permissionTableAction = tableAction.show ? [{ ...tableAction }] : []
        return beforeColumns.concat(unref(syncCol).concat(permissionTableAction))
    })

    return {
        title: '基础配置',
        tabKey,
        permission,
        actions: [
            {
                title: '新增',
                code: 'add',
                onClick() {
                    return showModal(
                        ModalAdd,
                        { data: {} },
                        { status: 'add', title: '新增基础配置', width: 560 }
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
            return api.page({ ...params, ...pageData })
        }
    }
}