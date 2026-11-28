import useTableActions from '@/hooks/useTableActions'
import useGrid from '@/hooks/useGrid'
import api from './api'
import { showModal } from '@/hooks/useModal'
import ModalAdd from './modal/add.vue'

export default function({ permission, pageData, gridRef }) {
    const tabKey = 'table'
    const { getTable } = useGrid({ ref: gridRef, tabKey })
    const { reload } = getTable(tabKey)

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
                        { status: 'edit', title: '编辑分类', width: 520 }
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
            title: '名称',
            field: 'name',
            align: 'left',
            minWidth: 160
        },
        {
            title: '排序',
            field: 'sort',
            width: '90px'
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
        title: '分类列表',
        tabKey,
        permission,
        columns,
        data: (params = {}) => {
            return api.page({ ...params, ...pageData })
        }
    }
}