import { h } from 'vue'
import useTableActions from '@/hooks/useTableActions'
import useGrid from '@/hooks/useGrid'
import api from './api'
import { showModal } from '@/hooks/useModal'
import ModalAdd from './modal/add.vue'

/** 打开方式：blog-api 没有 LOV 字典，这里用固定枚举 */
export const TARGET_OPTIONS = [
    { value: '_blank', label: '新窗口' },
    { value: '_self', label: '当前窗口' }
]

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
                        { status: 'edit', title: '编辑友情链接', width: 560 }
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
            minWidth: 140
        },
        {
            title: '地址',
            field: 'link_url',
            align: 'left',
            minWidth: 240,
            slots: {
                default: ({ row }) => {
                    if (!row.link_url) {
                        return ''
                    }
                    return h('a', {
                        href: row.link_url,
                        target: row.target || '_blank',
                        rel: 'noopener noreferrer'
                    }, row.link_url)
                }
            }
        },
        {
            title: '打开方式',
            field: 'target',
            width: '110px',
            slots: {
                default: ({ row }) => {
                    const matched = TARGET_OPTIONS.find((item) => item.value === row.target)
                    return matched ? matched.label : (row.target || '-')
                }
            }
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
        title: '友情链接',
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
                        { status: 'add', title: '新增友情链接', width: 560 }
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