import { h } from 'vue'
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
                        { status: 'edit', title: '编辑文章', width: 1000, height: 'auto', allowFullscreen: true }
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
            title: '分类',
            field: 'className',
            width: '140px',
            slots: {
                default({ row }) {
                    return row.className || '未分类'
                }
            }
        },
        {
            title: '标题',
            field: 'title',
            align: 'left',
            minWidth: 260,
            slots: {
                default({ row }) {
                    // 与旧后台一致：点标题在新窗口打开前台文章详情
                    return h('a', {
                        style: { color: 'var(--app-primary)' },
                        href: `/app/blog?id=${row.id}`,
                        target: '_blank',
                        rel: 'noopener noreferrer'
                    }, row.title)
                }
            }
        },
        {
            title: '标签',
            field: 'tags',
            align: 'left',
            minWidth: 140
        },
        {
            title: '付费',
            field: 'payMode',
            width: '110px',
            slots: {
                default({ row }) {
                    if (row.payMode !== 'paid') {
                        return '免费'
                    }
                    const yuan = (Number(row.price) || 0) / 100
                    return `¥${yuan.toFixed(2)}`
                }
            }
        },
        {
            title: '置顶',
            field: 'readTop',
            width: '80px',
            slots: {
                default({ row }) {
                    const active = row.readTop === true || row.readTop === 'true' || row.readTop === 1 || row.readTop === '1'
                    return h(resolveComponent('a-tag'), {
                        color: active ? 'green' : 'default'
                    }, () => (active ? '是' : '否'))
                }
            }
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
        title: '文章列表',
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
                        { status: 'add', title: '新增文章', width: 1000, height: 'auto', allowFullscreen: true }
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
                    // 标题在库里是加扰存储，列表展示前用该行 key 解码
                    try {
                        return handleDecodemultiple(item, item.key, ['title'])
                    } catch {
                        return item
                    }
                })
                return { content: rows, total: res?.total || 0 }
            })
        }
    }
}