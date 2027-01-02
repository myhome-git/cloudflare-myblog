import useTableActions from '@/hooks/useTableActions'
import useGrid from '@/hooks/useGrid'
import { createApp, h, reactive } from 'vue'
import { pickStorageNode } from '@/hooks/useStorageNodePicker'
import { formatFileSize } from '@/hooks/useUploadFile'
import DownloadMask from './DownloadMask.vue'
import api from './api'

/** 下载进度遮罩状态 */
const downloadState = reactive({
    name: '',
    percent: 0,
    sizeText: '',
    total: 0
})
let downloadMaskApp = null
let downloadMaskEl = null

/** 打开下载进度遮罩 */
function openDownloadMask(row) {
    downloadState.name = `${row.name}.sql`
    downloadState.percent = 0
    downloadState.total = Number(row.size) || 0
    downloadState.sizeText = downloadState.total > 0
        ? `0 B / ${formatFileSize(downloadState.total)}`
        : '--'
    if (!downloadMaskApp) {
        downloadMaskEl = document.createElement('div')
        document.body.appendChild(downloadMaskEl)
        downloadMaskApp = createApp({ render: () => h(DownloadMask, { state: downloadState }) })
        downloadMaskApp.mount(downloadMaskEl)
    }
}

/** 关闭下载进度遮罩 */
function closeDownloadMask() {
    if (downloadMaskApp) {
        downloadMaskApp.unmount()
        downloadMaskApp = null
    }
    downloadMaskEl?.remove()
    downloadMaskEl = null
}

/** 更新下载进度（axios onDownloadProgress 回调） */
function updateDownloadProgress(event) {
    const loaded = Number(event.loaded) || 0
    const size = Number(event.total) || downloadState.total
    downloadState.percent = size > 0 ? Math.min(loaded / size * 100, 100) : 0
    downloadState.sizeText = size > 0
        ? `${formatFileSize(loaded)} / ${formatFileSize(size)}`
        : formatFileSize(loaded)
}

/**
 * 备份大小展示：新记录是字节数，旧记录可能是格式化字符串（如 1.5MB）
 * @param {*} value 记录里的 size
 * @returns {string}
 */
function formatBackupSize(value) {
    if (typeof value === 'string' && value.trim() !== '' && Number.isNaN(Number(value))) {
        return value
    }
    return formatFileSize(Number(value) || 0)
}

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
                    // 透传给下载请求，用于展示下载进度
                    config: {
                        onDownloadProgress: updateDownloadProgress
                    },
                    api: ({ row, config }) => {
                        openDownloadMask(row)
                        return api.download({ id: row.id }, config).finally(closeDownloadMask)
                    }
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
            align: 'left'
        },
        {
            title: '大小',
            field: 'size',
            slots: {
                default({ row }) {
                    return formatBackupSize(row.size)
                }
            }
        },
        {
            title: '存储节点',
            field: 'node_name',
            align: 'left',
            slots: {
                default({ row }) {
                    return row.node_name || '-'
                }
            }
        },
        {
            title: 'MD5',
            field: 'md5',
            align: 'left'
        },
        {
            title: '备份时间',
            field: 'create_time'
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
                onClick() {
                    return pickStorageNode({ title: '选择备份节点', backupOnly: true }).then((node) => {
                        if (!node) {
                            // 取消选择节点：不弹「操作成功」
                            return { _isShowMessage: false }
                        }
                        return api.post({ nodeId: node.id }).then(() => {
                            reload()
                        })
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