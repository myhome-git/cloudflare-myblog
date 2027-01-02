import { h, resolveComponent } from 'vue'
import { ElMessage } from 'element-plus'
import { Folder } from '@element-plus/icons-vue'
import useGrid from '@/hooks/useGrid'
import api from './api'
import { showModal } from '@/hooks/useModal'
import { showConfirmDialog } from '@/components/Modal/src/confirmDialog'
import { pickAndUpload, pickAndUploadFolder } from './uploadTrigger'
import ModalRename from './modal/rename.vue'
import ModalFolder from './modal/folder.vue'
import ModalMove from './modal/move.vue'
import ModalAdd from './modal/add.vue'
import FolderBar from './FolderBar.vue'
import { renderTileCard, useFileViewMode } from './tileView'

/** 能在列表里直接出缩略图的图片扩展名 */
const IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico']

/** 不需要弹出「操作成功」提示的按钮返回该对象 */
const SILENT_SUCCESS = { _isShowMessage: false }

/** 顶级固定文件夹 shared：不允许重命名、移动、删除 */
function isSharedFolderRow(row) {
    return !!row?.isFolder && Number(row.parent_id || 0) === 0 && row.name === 'shared'
}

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
            ElMessage.success('地址已复制')
        }).catch(() => {
            ElMessage.warning('复制失败，请手动选中地址')
        })
        return
    }
    ElMessage.warning('当前浏览器不支持自动复制，请手动选中地址')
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

/**
 * 删除确认弹窗（复用系统统一样式）
 * @param {Array} rows 待删除行
 */
function confirmRemove(rows) {
    const count = rows.length
    return showConfirmDialog(`您确认要删除 ${count} 条数据吗？删除后不可恢复！`, {
        highlight: String(count)
    })
}

/**
 * 二次确认弹窗（自定义提示文案）
 * @param {string} message 提示文案
 */
function confirmMessage(message) {
    return showConfirmDialog(message)
}

export default function({ permission, pageData, gridRef, folderId, folders, loadFolders, waitFoldersReady, navigate }) {
    const tabKey = 'table'
    const { getTable } = useGrid({ ref: gridRef, tabKey })
    const { reload, checkboxData } = getTable(tabKey)
    // 视图模式：列表模式（默认）/ 平铺模式（虚拟滚动）
    const { viewMode, setViewMode } = useFileViewMode()

    /** 当前文件夹下的子文件夹（仅第一页、非搜索状态插入列表顶部） */
    const subFolders = computed(() => unref(folders).filter((item) => Number(item.parent_id || 0) === unref(folderId)))

    /** 上传遮罩目标：表格内容区（工具栏 + 表格） */
    function getUploadMaskTarget() {
        return gridRef?.value?.$el?.querySelector('.table-container') || null
    }

    /** 当前勾选的行 */
    function getSelectedRows() {
        return unref(checkboxData) || []
    }

    /** 勾选行中是否包含文件夹（文件专属操作对文件夹不展示） */
    function hasFolderSelected() {
        return getSelectedRows().some((row) => row?.isFolder)
    }

    /** 恰好勾选一行时返回该行，否则返回 null */
    function getSingleSelected() {
        const rows = getSelectedRows()
        return rows.length === 1 ? rows[0] : null
    }

    /**
     * 按钮禁用判断：必须恰好选中一个文件
     * @returns {boolean}
     */
    function disableUnlessSingleFile() {
        const row = getSingleSelected()
        return !row || row.isFolder
    }

    /** 复制地址（可传指定行，不传则取勾选行；仅文件） */
    function handleCopy(targetRow) {
        const row = targetRow || getSingleSelected()
        if (!row || row.isFolder) {
            return Promise.resolve(SILENT_SUCCESS)
        }
        const url = usableUrl(row)
        if (!url) {
            ElMessage.warning('节点未配置公开访问域名，接口只返回了相对路径')
            return Promise.resolve(SILENT_SUCCESS)
        }
        copyText(url)
        return Promise.resolve(SILENT_SUCCESS)
    }

    /** 预览（可传指定行，不传则取勾选行；仅文件） */
    function handlePreview(targetRow) {
        const row = targetRow || getSingleSelected()
        if (!row || row.isFolder) {
            return Promise.resolve(SILENT_SUCCESS)
        }
        const url = usableUrl(row)
        if (!url) {
            ElMessage.warning('节点未配置公开访问域名，无法预览')
            return Promise.resolve(SILENT_SUCCESS)
        }
        window.open(url, '_blank', 'noopener')
        return Promise.resolve(SILENT_SUCCESS)
    }

    /** 平铺模式双击：文件夹进入，文件预览 */
    function handleTileDblclick(row) {
        if (!row) {
            return
        }
        if (row.isFolder) {
            navigate(row.id)
            return
        }
        handlePreview(row).catch(() => {})
    }

    /** 下载（可传指定行，不传则取勾选行；仅文件） */
    function handleDownload(targetRow) {
        const row = targetRow || getSingleSelected()
        if (!row || row.isFolder) {
            return Promise.resolve(SILENT_SUCCESS)
        }
        const url = usableUrl(row)
        if (!url) {
            ElMessage.warning('节点未配置公开访问域名，无法下载')
            return Promise.resolve(SILENT_SUCCESS)
        }
        triggerDownload(url, row.originalname || row.name)
        return Promise.resolve(SILENT_SUCCESS)
    }

    /** 查看文件属性（只读弹窗） */
    function handleDetail() {
        const row = getSingleSelected()
        if (!row || row.isFolder) {
            return Promise.resolve(SILENT_SUCCESS)
        }
        return showModal(
            ModalAdd,
            { data: row, canEdit: false },
            { status: 'view', title: '查看', width: 600, height: 400 }
        ).then(() => SILENT_SUCCESS)
    }

    /** 重命名（单个文件改原始文件名，单个文件夹改名） */
    function handleRename() {
        const row = getSingleSelected()
        if (!row) {
            return Promise.resolve(SILENT_SUCCESS)
        }
        if (row.isFolder) {
            if (isSharedFolderRow(row)) {
                ElMessage.warning('固定文件夹 shared 不允许重命名')
                return Promise.resolve(SILENT_SUCCESS)
            }
            return showModal(
                ModalFolder,
                { data: row },
                { status: 'edit', title: '重命名文件夹', width: 480 }
            ).then(() => loadFolders()).then(() => reload())
        }
        return showModal(
            ModalRename,
            { data: row },
            { status: 'edit', title: '修改文件名', width: 480 }
        ).then(() => reload())
    }

    /** 移动到其他文件夹（支持多选，文件/文件夹均可） */
    function handleMove() {
        const rows = getSelectedRows()
        if (rows.length === 0 || rows.some(isSharedFolderRow)) {
            return Promise.resolve(SILENT_SUCCESS)
        }
        return showModal(
            ModalMove,
            {
                rows,
                folders: unref(folders)
            },
            { status: 'edit', title: '移动到…', width: 480 }
        ).then(() => loadFolders()).then(() => reload())
    }

    /**
     * 删除选中的行（单个/多个，文件/文件夹混合均支持）
     * @param {Array} rows 待删除行
     */
    function deleteRows(rows) {
        // 固定文件夹 shared 不允许删除
        if (rows.some(isSharedFolderRow)) {
            ElMessage.warning('固定文件夹 shared 不允许删除')
            return Promise.resolve()
        }
        const folderRows = rows.filter((item) => item.isFolder)
        const fileRows = rows.filter((item) => !item.isFolder)

        // 全是文件：使用统一的批量删除确认
        if (folderRows.length === 0) {
            return confirmRemove(fileRows).then(() => api.delete(fileRows.map((item) => item.id)))
        }

        // 单个文件夹：提示会递归删除
        if (rows.length === 1) {
            const folder = folderRows[0]
            return confirmMessage(`确定删除文件夹「${folder.name || ''}」吗？其中的所有子文件夹和文件也会一并删除，且不可恢复。`)
                .then(() => api.folderDelete({ id: folder.id }))
        }

        // 多个行且包含文件夹：逐个删除文件夹（递归），再批量删除文件
        const names = folderRows.map((item) => `「${item.name || ''}」`).join('、')
        return confirmMessage(`确定删除选中的 ${rows.length} 项吗？其中文件夹 ${names} 及其子文件夹和文件会一并删除，且不可恢复。`)
            .then(() => {
                return folderRows.reduce((promise, folder) => {
                    return promise.then(() => api.folderDelete({ id: folder.id }))
                }, Promise.resolve()).then(() => {
                    return fileRows.length > 0 ? api.delete(fileRows.map((item) => item.id)) : null
                })
            })
    }

    /** 删除按钮 */
    function handleDelete() {
        const rows = getSelectedRows()
        if (rows.length === 0) {
            return Promise.resolve(SILENT_SUCCESS)
        }
        const hasFolder = rows.some((item) => item.isFolder)
        return deleteRows(rows)
            .then(() => (hasFolder ? loadFolders() : null))
            .then(() => reload())
    }

    const beforeColumns = [
        {
            type: 'checkbox',
            fixed: 'left'
        },
        {
            title: '文件名',
            field: 'originalname',
            align: 'left',
            slots: {
                default: ({ row }) => {
                    // 文件夹行：单击行切换选中，双击行进入文件夹
                    if (row.isFolder) {
                        return h('div', {
                            style: {
                                display: 'flex',
                                alignItems: 'center'
                            }
                        }, [
                            // 图标必须包在 el-icon 里，否则 svg 没有 1em 尺寸约束会被撑满整行
                            h(resolveComponent('el-icon'), {
                                style: { fontSize: '18px', marginRight: '6px', color: '#e6a23c', flexShrink: 0 }
                            }, () => [h(Folder)]),
                            h('span', { class: 'file-name-link' }, row.name || '未命名文件夹')
                        ])
                    }

                    const url = usableUrl(row)
                    const children = []
                    if (isImage(row) && url) {
                        children.push(h('img', {
                            src: url,
                            style: { height: '28px', width: '28px', objectFit: 'cover', marginRight: '8px', borderRadius: '4px', verticalAlign: 'middle' }
                        }))
                    }
                    children.push(h('span', { class: 'file-name-link', style: { verticalAlign: 'middle' } }, row.originalname || row.name || '-'))
                    return h('div', { style: { display: 'flex', alignItems: 'center' } }, children)
                }
            }
        },
        {
            title: '大小',
            field: 'size_format',
            slots: {
                default: ({ row }) => {
                    if (row.isFolder) {
                        return '-'
                    }
                    // 数据库里的 size_format 形如 10.08KB，数字与单位之间补一个空格更易读
                    return String(row.size_format || '').replace(/^([\d.]+)\s*([A-Za-z]+)$/, '$1 $2') || '-'
                }
            }
        },
        {
            title: '存储节点',
            field: 'node_name',
            slots: {
                default: ({ row }) => {
                    if (row.isFolder) {
                        return '-'
                    }
                    return row.node_name || '-'
                }
            }
        },
        {
            title: '上传时间',
            field: 'create_time'
        },
        {
            title: '操作',
            field: '_action',
            fixed: 'right',
            width: 150,
            slots: {
                default: ({ row }) => {
                    if (row.isFolder) {
                        return '-'
                    }
                    return h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, [
                        h(resolveComponent('el-button'), {
                            link: true,
                            type: 'primary',
                            size: 'small',
                            class: 'file-action-btn',
                            onClick: (event) => {
                                event.stopPropagation()
                                handleCopy(row)
                            }
                        }, () => '复制地址'),
                        h(resolveComponent('el-button'), {
                            link: true,
                            type: 'primary',
                            size: 'small',
                            class: 'file-action-btn',
                            onClick: (event) => {
                                event.stopPropagation()
                                handleDownload(row).catch(() => {})
                            }
                        }, () => '下载')
                    ])
                }
            }
        }
    ]

    const syncCol = ref([])
    const columns = computed(() => beforeColumns.concat(unref(syncCol)))

    /**
     * 列表取数：文件夹行与文件行合并展示
     *
     * 文件夹行只在第一页且非搜索状态插入顶部（搜索为跨文件夹全局结果）。
     * 注意：这里不能用 async 函数 —— 表格组件用 getType(data) === 'function' 判断取数函数，
     * async 函数的 toStringTag 是 AsyncFunction，会被当成静态数据。
     * @param {object} params 分页参数（pageIndex / pageSize）
     */
    function fetchList(params = {}) {
        const isSearching = !!String(pageData.searchText ?? '').trim()
        // 首次取数先等文件夹列表加载完，否则合并不到文件夹行（表现为首次进入暂无数据）
        return Promise.resolve(waitFoldersReady && waitFoldersReady())
            .then(() => api.page({ ...params, ...pageData, folderId: unref(folderId) }))
            .then((res) => {
                // 行 key 带类型前缀，避免文件夹与文件 id 相同导致勾选状态串行
                const fileRows = (res.content || []).map((item) => ({
                    ...item,
                    folder_id: Number(item.folder_id) || 0,
                    _rowKey: `file-${item.id}`
                }))
                if (isSearching || Number(params.pageIndex) > 1) {
                    return { ...res, content: fileRows }
                }

                const folderRows = subFolders.value.map((item) => ({
                    ...item,
                    isFolder: true,
                    _rowKey: `folder-${item.id}`,
                    size_format: '-'
                }))

                return {
                    ...res,
                    content: [...folderRows, ...fileRows]
                }
            })
    }

    return {
        title: '文件列表',
        tabKey,
        permission,
        // 挂到 .c-table 根节点上，用于单独弱化这个表格的选中行底色
        tableClass: 'files-table',
        // 仅保留外框与表头分隔线，取消表格内部单元格边框线
        border: 'outer',
        // 关闭工具栏右侧的列设置按钮
        toolbarCustom: false,
        // 文件夹导航（返回上级 + 面包屑）并入表格工具栏
        toolbarPrefix() {
            return h(FolderBar, {
                folderId: unref(folderId),
                folders: unref(folders),
                searching: !!String(pageData.searchText ?? '').trim(),
                onNavigate: navigate
            })
        },
        // 行 key 用 _rowKey（folder-/file- 前缀），刷新后勾选状态不会错位到其他行
        'row-config': {
            useKey: true,
            keyField: '_rowKey',
            isHover: true,
            height: 36,
            isCurrent: true
        },
        // 单击行切换勾选（点击选中），双击文件夹行（除勾选列外）进入文件夹
        checkboxConfig: {
            highlight: false,
            range: false,
            trigger: 'row'
        },
        onCellDblclick: ({ row, column }) => {
            if (!row?.isFolder) {
                return
            }
            if (column?.type === 'checkbox') {
                return
            }
            navigate(row.id)
        },
        actions: [
            {
                title: '上传',
                code: 'upload',
                visible: true,
                options: {
                    // 鼠标悬浮即展开上传方式下拉
                    trigger: 'hover'
                },
                children: [
                    {
                        title: '上传文件',
                        code: 'uploadFile',
                        visible: true,
                        onClick() {
                            // 直接弹系统文件选择框，选完即传，落到当前文件夹
                            return pickAndUpload({
                                folderId: unref(folderId),
                                target: getUploadMaskTarget()
                            }).then((count) => {
                                // 上传成功后刷新表格
                                if (count > 0) {
                                    return reload().then(() => SILENT_SUCCESS)
                                }
                                // 上传结果由 pickAndUpload 自己提示，避免再弹一条「操作成功」
                                return SILENT_SUCCESS
                            })
                        }
                    },
                    {
                        title: '上传文件夹',
                        code: 'uploadFolder',
                        visible: true,
                        onClick() {
                            // 保留目录层级：缺失文件夹按需创建后再上传文件
                            return pickAndUploadFolder({
                                folderId: unref(folderId),
                                target: getUploadMaskTarget()
                            }).then((count) => {
                                // 上传成功后刷新文件夹与表格
                                if (count > 0) {
                                    return loadFolders()
                                        .then(() => reload())
                                        .then(() => SILENT_SUCCESS)
                                }
                                // 上传结果由 pickAndUploadFolder 自己提示，避免再弹一条「操作成功」
                                return SILENT_SUCCESS
                            })
                        }
                    }
                ]
            },
            {
                title: '新建文件夹',
                code: 'newFolder',
                onClick() {
                    return showModal(
                        ModalFolder,
                        { data: { parent_id: unref(folderId) } },
                        { status: 'add', title: '新建文件夹', width: 480 }
                    ).then(() => loadFolders()).then(() => reload())
                }
            },
            {
                // 视图切换：独立按钮，自带下拉菜单
                title: '视图',
                code: 'viewMode',
                visible: true,
                children: [
                    {
                        title: '列表模式',
                        code: 'viewList',
                        visible: true,
                        options: {
                            active() {
                                return viewMode.value === 'list'
                            }
                        },
                        onClick() {
                            setViewMode('list')
                            return Promise.resolve(SILENT_SUCCESS)
                        }
                    },
                    {
                        title: '平铺模式（虚拟滚动）',
                        code: 'viewTile',
                        visible: true,
                        options: {
                            active() {
                                return viewMode.value === 'tile'
                            }
                        },
                        onClick() {
                            setViewMode('tile')
                            return Promise.resolve(SILENT_SUCCESS)
                        }
                    }
                ]
            },
            {
                // 行操作合并为一个下拉菜单，避免工具栏按钮过多（固定放在最后）
                title: '操作',
                visible: true,
                options: {
                    disabled() {
                        return getSelectedRows().length < 1
                    }
                },
                children: [
                    {
                        title: '复制地址',
                        code: 'copy',
                        options: {
                            visible() {
                                return !hasFolderSelected()
                            },
                            disabled() {
                                return disableUnlessSingleFile()
                            }
                        },
                        onClick: handleCopy
                    },
                    {
                        title: '预览',
                        code: 'view',
                        options: {
                            visible() {
                                return !hasFolderSelected()
                            },
                            disabled() {
                                return disableUnlessSingleFile()
                            }
                        },
                        onClick: handlePreview
                    },
                    {
                        title: '下载',
                        code: 'fileDownload',
                        options: {
                            visible() {
                                return !hasFolderSelected()
                            },
                            disabled() {
                                return disableUnlessSingleFile()
                            }
                        },
                        onClick: handleDownload
                    },
                    {
                        title: '查看',
                        code: 'detail',
                        options: {
                            visible() {
                                return !hasFolderSelected()
                            },
                            disabled() {
                                return disableUnlessSingleFile()
                            }
                        },
                        onClick: handleDetail
                    },
                    {
                        title: '重命名',
                        code: 'rename',
                        options: {
                            disabled() {
                                const row = getSingleSelected()
                                return !row || isSharedFolderRow(row)
                            }
                        },
                        onClick: handleRename
                    },
                    {
                        title: '移动到…',
                        code: 'move',
                        options: {
                            disabled() {
                                const rows = getSelectedRows()
                                return rows.length < 1 || rows.some(isSharedFolderRow)
                            }
                        },
                        onClick: handleMove
                    },
                    {
                        title: '删除',
                        code: 'remove',
                        options: {
                            danger: true,
                            divided: true,
                            // 删除逻辑里已自带单文件/文件夹/多选混合的确认弹窗
                            selfConfirm: true,
                            disabled() {
                                const rows = getSelectedRows()
                                return rows.length < 1 || rows.some(isSharedFolderRow)
                            }
                        },
                        onClick: handleDelete
                    }
                ]
            }
        ],
        filterConfig: {
            showIcon: false
        },
        viewMode,
        tileRender: renderTileCard,
        tileDblclick: handleTileDblclick,
        columns,
        data: fetchList
    }
}
