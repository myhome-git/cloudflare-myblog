import { h } from 'vue'
import { message } from 'ant-design-vue'
import useTableActions from '@/hooks/useTableActions'
import useGrid from '@/hooks/useGrid'
import api from './api'
import { showModal } from '@/hooks/useModal'
import { pickAndUpload } from './uploadTrigger'
import ModalRename from './modal/rename.vue'

/** 能在列表里直接出缩略图的图片扩展名 */
const IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico']

/**
 * 判断是不是图片
 * @param {object} row
 * @returns {boolean}
 */
function isImage(row) {
    return IMAGE_EXTS.includes(String(row.expname || '').toLowerCase())
}

/**
 * apiURL 可能是相对路径（未配置 FILE_BASE_URL 时），这类值在浏览器里打不开
 * @param {object} row
 * @returns {string}
 */
function usableUrl(row) {
    const url = row.apiURL || ''
    return /^https?:\/\//i.test(url) ? url : ''
}

/**
 * 复制文本到剪贴板
 * @param {string} text
 */
function copyText(text) {
    if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            message.success('地址已复制')
        }).catch(() => {
            message.warning('复制失败，请手动选中地址')
        })
        return
    }
    message.warning('当前浏览器不支持自动复制，请手动选中地址')
}

/**
 * 用公开直链触发下载
 *
 * 不走接口取流（已取消 /api/admin/files/download）：
 *   - 直链是 R2 公开域名，浏览器直接下载，不占 Worker 配额
 *   - 跨域时 download 属性可能被忽略（浏览器会打开而不是保存），属预期
 *
 * @param {string} url 公开直链
 * @param {string} [filename] 建议文件名
 */
function triggerDownload(url, filename) {
    const link = document.createElement('a')
    link.href = url
    if (filename) {
        link.download = filename
    }
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
}

export default function({ permission, pageData, gridRef }) {
    const tabKey = 'table'
    const { getTable } = useGrid({ ref: gridRef, tabKey })
    const { reload, resetPage, checkboxData } = getTable(tabKey)

    const tableAction = useTableActions({
        permission,
        actions: [
            {
                title: '复制地址',
                // 注意：不能用 code 'download' —— c-table-action 对它做了特判，
                // 会替换成「经接口拿 blob 下载」，与这里的公开域名直链无关
                code: 'copy',
                onClick(row) {
                    const url = usableUrl(row)
                    if (!url) {
                        message.warning('尚未配置 FILE_BASE_URL，接口只返回了相对路径')
                        return Promise.resolve()
                    }
                    copyText(url)
                    return Promise.resolve()
                }
            },
            {
                title: '预览',
                code: 'view',
                onClick(row) {
                    const url = usableUrl(row)
                    if (!url) {
                        message.warning('尚未配置 FILE_BASE_URL，无法预览')
                        return Promise.resolve()
                    }
                    window.open(url, '_blank', 'noopener')
                    return Promise.resolve()
                }
            },
            {
                title: '下载',
                // 直接用公开直链下载；不能用 code 'download' ——
                // c-table-action 会把它特判成「经接口取 blob」，而这里要走直链
                code: 'fileDownload',
                onClick(row) {
                    const url = usableUrl(row)
                    if (!url) {
                        message.warning('尚未配置 FILE_BASE_URL，无法下载')
                        return Promise.resolve()
                    }
                    triggerDownload(url, row.originalname || row.name)
                    return Promise.resolve()
                }
            },
            {
                title: '重命名',
                code: 'rename',
                onClick(row) {
                    return showModal(
                        ModalRename,
                        { data: row },
                        { status: 'edit', title: '修改文件名', width: 480 }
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
            title: '文件名',
            field: 'originalname',
            align: 'left',
            minWidth: 240,
            slots: {
                default: ({ row }) => {
                    const url = usableUrl(row)
                    const children = []
                    if (isImage(row) && url) {
                        children.push(h('img', {
                            src: url,
                            style: { height: '28px', width: '28px', objectFit: 'cover', marginRight: '8px', borderRadius: '4px', verticalAlign: 'middle' }
                        }))
                    }
                    children.push(h('span', { style: { verticalAlign: 'middle' } }, row.originalname || row.name || '-'))
                    return h('div', { style: { display: 'flex', alignItems: 'center' } }, children)
                }
            }
        },
        {
            title: '类型',
            field: 'expname',
            width: '100px',
            slots: {
                default: ({ row }) => (row.expname ? String(row.expname).toUpperCase() : '-')
            }
        },
        {
            title: '大小',
            field: 'size_format',
            width: '110px'
        },
        {
            title: 'MD5',
            field: 'md5',
            align: 'left',
            minWidth: 260,
            showOverflow: 'tooltip'
        },
        {
            title: '上传时间',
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
        title: '文件列表',
        tabKey,
        permission,
        actions: [
            {
                title: '上传文件',
                code: 'add',
                onClick() {
                    // 直接弹系统文件选择框，选完即传（不再经过上传弹窗）
                    return pickAndUpload().then((count) => {
                        if (count > 0) {
                            reload()
                        }
                        return count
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
        },
        /**
         * 工具栏里的搜索框（原来在表格上方单独一行）
         *
         * c-table 在 buttons 区渲染它：输入框绑 pageData.searchText，
         * 回车 / 查询 / 重置都会回到第一页再取数，否则停在第 3 页搜索会直接落到空列表。
         */
        search: {
            model: pageData,
            prop: 'searchText',
            placeholder: '按展示名或原始文件名查询',
            onSearch() {
                resetPage()
                return reload()
            },
            onReset() {
                resetPage()
                return reload()
            }
        }
    }
}