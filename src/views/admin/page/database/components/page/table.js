import useTableActions from '@/hooks/useTableActions'
import useGrid from '@/hooks/useGrid'
import api from './api'

export default function({ permission, pageData, gridRef }) {
    const tabKey = 'table'
    const { getTable } = useGrid({ ref: gridRef, tabKey })
    const { reload, checkboxData } = getTable(tabKey)

    const tableAction = useTableActions({
        permission,
        actions: [
            {
                title: '下载',
                // code 'download' 是 c-table-action 的特判分支：
                // 它会忽略这里写的 onClick，改用 options.api({ row, config }) 取 blob 再触发保存
                code: 'download',
                options: {
                    api: ({ row, config }) => api.download({ id: row.id }, config)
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
            title: '备份名称',
            field: 'name',
            align: 'left',
            minWidth: 180
        },
        {
            title: '大小',
            field: 'size',
            width: '110px'
        },
        {
            title: 'MD5',
            field: 'md5',
            align: 'left',
            minWidth: 240
        },
        {
            title: '备份时间',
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
        title: '备份列表',
        tabKey,
        permission,
        actions: [
            {
                title: '备份数据库',
                code: 'backup',
                options: {
                    confirmText: '确定要立即备份数据库吗？'
                },
                onClick() {
                    return api.post().then(() => {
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