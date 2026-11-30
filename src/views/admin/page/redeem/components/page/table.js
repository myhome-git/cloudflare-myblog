import { h, resolveComponent } from 'vue'
import useTableActions from '@/hooks/useTableActions'
import useGrid from '@/hooks/useGrid'
import { showModal } from '@/hooks/useModal'
import api from './api'
import ModalGenerate from './modal/generate.vue'

/** 卡密状态 → 展示文案与颜色 */
const STATUS_MAP = {
    unused: { label: '未使用', color: 'green' },
    used: { label: '已使用', color: 'default' },
    void: { label: '已作废', color: 'red' }
}

export default function({ permission, pageData, gridRef }) {
    const tabKey = 'table'
    const { getTable } = useGrid({ ref: gridRef, tabKey })
    const { reload, checkboxData } = getTable(tabKey)

    const tableAction = useTableActions({
        permission,
        actions: [
            {
                title: '作废',
                code: 'edit',
                onClick(row) {
                    return api.void({ id: row.id }).then(() => {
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
            title: '兑换码',
            field: 'code',
            align: 'left',
            minWidth: 180
        },
        {
            title: '状态',
            field: 'status',
            width: '110px',
            slots: {
                default({ row }) {
                    const item = STATUS_MAP[row.status] || { label: row.status || '-', color: 'default' }
                    return h(resolveComponent('a-tag'), { color: item.color }, () => item.label)
                }
            }
        },
        {
            title: '批次',
            field: 'batch_no',
            align: 'left',
            minWidth: 150
        },
        {
            title: '使用时间',
            field: 'used_time',
            width: '160px'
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
        title: '兑换码',
        tabKey,
        permission,
        actions: [
            {
                title: '生成卡密',
                code: 'add',
                onClick() {
                    return showModal(
                        ModalGenerate,
                        { data: {} },
                        { status: 'add', title: '生成兑换码', width: 560 }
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