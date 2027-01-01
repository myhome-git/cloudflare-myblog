import { defineComponent, h, resolveComponent, unref } from 'vue'
import { ElMessage } from 'element-plus'
import { ArrowDown, Check, CopyDocument, Delete, Document, Download, EditPen, FolderOpened, Refresh, View } from '@element-plus/icons-vue'
import { showConfirmDialog } from '@/components/Modal/src/confirmDialog'

/**
 * 下拉菜单项图标（按 action 的 code 映射，未匹配的不显示图标）
 */
const ACTION_DROPDOWN_ICONS = {
    copy: CopyDocument,
    view: View,
    preview: View,
    detail: Document,
    edit: EditPen,
    fileDownload: Download,
    rename: EditPen,
    move: FolderOpened,
    remove: Delete
}

/**
 * 下拉操作菜单里的单个菜单项
 *
 * 单独做成组件是为了让 disabled 的计算保持响应式：
 * 菜单内容可能只渲染一次，直接渲染成静态 VNode 会导致勾选变化后禁用状态不更新。
 */
const ActionDropdownItem = defineComponent({
    name: 'ActionDropdownItem',
    props: {
        item: {
            type: Object,
            required: true
        },
        command: {
            type: String,
            required: true
        }
    },
    setup(props) {
        return () => {
            const options = props.item.options || {}
            // 支持 options.visible 为函数：按当前勾选行动态决定菜单项是否显示
            const visible = typeof options.visible === 'function' ? options.visible() : options.visible !== false
            if (!visible) {
                return null
            }
            const disabled = typeof options.disabled === 'function' ? options.disabled() : !!options.disabled
            // 支持 options.active 为函数：菜单项右侧显示勾选标记，用于单选类下拉
            const active = typeof options.active === 'function' ? !!options.active() : !!options.active
            const icon = ACTION_DROPDOWN_ICONS[props.item.code]
            const content = []
            if (icon) {
                content.push(h(resolveComponent('el-icon'), {}, () => [h(icon)]))
            }
            content.push(h('span', {}, props.item.title))
            if (active) {
                content.push(h(resolveComponent('el-icon'), {
                    style: { marginLeft: 'auto', color: 'var(--el-color-primary)' }
                }, () => [h(Check)]))
            }
            return h(resolveComponent('el-dropdown-item'), {
                command: props.command,
                disabled,
                divided: !!options.divided,
                class: options.danger ? 'is-danger' : undefined
            }, { default: () => content })
        }
    }
})

/**
 * 工具栏与操作按钮
 * - toolbarConfig：顶部/右侧操作按钮（含刷新按钮），包含渲染函数，不能放入 reactive
 * - createActionButtons：按 visible 与权限过滤 actions 并渲染按钮
 * - getSelectedRows：获取 xGrid 当前勾选行
 *
 * getGridOption / getReload 为延迟 getter，仅在渲染时才读取，
 * 用于避免与 useTableOption / useTableData 之间的循环依赖
 */
export default function useTableActions({ size, xGrid, getGridOption, getReload }) {
    // 创建统一的 onClick 处理器
    const createOnClickHandler = (originalOnClick) => {
        return function() {
            if (originalOnClick) {
                return originalOnClick().catch((error) => Promise.reject(error))
            }
            // throw new Error('未定义 originalOnClick')
            return Promise.resolve(new Error('未定义 originalOnClick'))
        }
    }

    // 获得 xGrid 选中的行数据
    function getSelectedRows() {
        return unref(xGrid)?.getCheckboxRecords?.() || []
    }

    // 判断 action 是否显示：visible 优先，否则走权限
    const isActionVisible = (item) => {
        // 规则1：有 visible 时，直接按 visible 决定（不走权限逻辑）
        if (item.visible !== undefined) {
            return !!item.visible
        }
        if (item.options?.visible !== undefined) {
            return !!item.options.visible
        }

        // 规则2：没有 visible 时，走权限判断，有权限则显示
        const permission = getGridOption().permission
        if (item.code && permission && item.code in permission) {
            return !!permission[item.code]
        }

        // 没有权限定义，默认不显示
        return false
    }

    // 解析 action 的点击处理（含删除确认、上传选择文件、文案确认等内置包装）
    const resolveClickHandler = (item) => {
        if (item.code === 'remove' && !item.options?.selfConfirm) {
            return () => {
                const count = (getSelectedRows() || []).length
                return showConfirmDialog(`您确认要删除 ${count} 条数据吗？删除后不可恢复！`, {
                    highlight: String(count)
                }).then(() => {
                    return item.onClick()
                })
            }
        }
        if (item.code === 'import' || item.code === 'upload') {
            return () => {
                return new Promise((resolve) => {
                    const input = document.createElement('input')
                    input.setAttribute('type', 'file')
                    input.setAttribute('hidden', 'true')
                    input.setAttribute('accept', item.accept)
                    const handleFileChange = async() => {
                        const file = input.files[0]
                        input.removeEventListener('change', handleFileChange)
                        item.onClick({ file }).then(() => resolve())
                    }
                    input.addEventListener('change', handleFileChange)
                    input.click()
                })
            }
        }
        if (item.options && item.options.confirmText) {
            return () => {
                return showConfirmDialog(
                    item.options.confirmText,
                    item.options.confirmProps || {}
                ).then(() => {
                    return item.onClick()
                })
            }
        }
        return createOnClickHandler(item.onClick)
    }

    // 下拉菜单点击：与 c-button 一致，成功后默认提示「操作成功」
    const runDropdownAction = (item) => {
        const clickHandler = resolveClickHandler(item)
        Promise.resolve(clickHandler()).then((option) => {
            // eslint-disable-next-line no-underscore-dangle
            if (option?._isShowMessage === false) {
                return
            }
            ElMessage.success('操作成功')
        }).catch(() => {})
    }

    // 生成「操作」下拉：actions 项带 children 时渲染为下拉菜单
    const createDropdown = (item) => {
        const children = (item.children || []).filter(isActionVisible)
        if (children.length === 0) {
            return null
        }

        const commandMap = new Map()
        children.forEach((child, index) => {
            commandMap.set(String(index), child)
        })

        const trigger = h(resolveComponent('c-button'), {
            size,
            compact: true,
            options: { ...(item.options || {}) },
            onClick: () => Promise.resolve({ _isShowMessage: false })
        }, () => [
            h('span', {}, item.title),
            h(resolveComponent('el-icon'), { style: { marginLeft: '4px' } }, () => [h(ArrowDown)])
        ])

        return h(resolveComponent('el-dropdown'), {
            trigger: item.options?.trigger || 'click',
            popperClass: 'table-action-dropdown',
            onCommand: (command) => {
                const child = commandMap.get(String(command))
                if (child) {
                    runDropdownAction(child)
                }
            }
        }, {
            default: () => trigger,
            dropdown: () => h(resolveComponent('el-dropdown-menu'), {}, {
                default: () => children.map((child, index) => h(ActionDropdownItem, {
                    key: child.code || String(index),
                    item: child,
                    command: String(index)
                }))
            })
        })
    }

    // 根据过滤条件生成 action 按钮列表
    const createActionButtons = (filterFn) => {
        const gridOption = getGridOption()
        return (gridOption.actions || []).filter(filterFn).filter(isActionVisible).map((item) => {
            if (Array.isArray(item.children)) {
                return createDropdown(item)
            }

            const buttonProps = {
                size,
                compact: true,
                ...item,
                onClick: resolveClickHandler(item)
            }
            return h(resolveComponent('c-button'), buttonProps, () => [])
        })
    }

    /**
     * 工具栏内的搜索框（可选）
     *
     * 由表格配置里的 `search` 开启：
     *   search: { model, prop = 'searchText', placeholder = '请输入内容', onSearch }
     * 搜索框并进「刷新 / 上传文件」这一条工具栏，不再单独占一行。
     *
     * 输入框是受控的：读的是 model[prop]（通常是页面的 pageData），
     * 而 toolbar 的插槽函数是在 vxe-grid 的 render effect 里执行的，
     * 因此改 model 会触发工具栏重渲染。
     *
     * @returns {object|null} 未配置 search 时返回 null
     */
    function createSearchBar() {
        const search = getGridOption().search
        if (!search) {
            return null
        }

        const { model, prop = 'searchText', placeholder = '请输入内容', onSearch } = search

        // c-button 的 onClick 必须返回 Promise，且要带上 _isShowMessage:false，
        // 否则每次点「查询」都会弹一个「操作成功」
        const searchAction = () => {
            return Promise.resolve(onSearch ? onSearch() : undefined).then(() => ({ _isShowMessage: false }))
        }

        return h(
            resolveComponent('el-space'),
            { size, style: 'padding-right: 8px;' },
            {
                default: () => [
                    h(resolveComponent('el-input'), {
                        modelValue: model ? (model[prop] ?? '') : '',
                        placeholder,
                        size,
                        clearable: true,
                        style: 'width: 180px;',
                        'onUpdate:modelValue': (value) => {
                            if (model) {
                                model[prop] = value
                            }
                        },
                        onKeyup: (event) => {
                            if (event?.key === 'Enter') {
                                searchAction()
                            }
                        }
                    }),
                    h(resolveComponent('c-button'), {
                        size,
                        code: 'search',
                        title: '查询',
                        onClick: searchAction
                    }, () => [])
                ]
            }
        )
    }

    // toolbarConfig 包含渲染函数，不能放在 reactive 中
    const toolbarConfig = {
        custom: true,
        title: '',
        style: 'padding:0.6em;',
        slots: {
            buttons() {
                // 工具栏左侧自定义内容（可选）：由表格配置里的 toolbarPrefix 提供，
                // 例如文件管理页的文件夹导航（返回上级 + 面包屑）
                const toolbarPrefix = getGridOption().toolbarPrefix
                const prefixNodes = typeof toolbarPrefix === 'function' ? (toolbarPrefix() || []) : []
                const prefixList = Array.isArray(prefixNodes) ? prefixNodes : [prefixNodes]
                const hasPrefix = prefixList.length > 0

                const reloadAction = function() {
                    return getReload().then(() => {
                        return Promise.resolve({ _isShowMessage: false })
                    })
                }

                // 有自定义前缀（文件管理页）时，刷新改为无边框文字按钮，并用竖线与面包屑隔开
                const refreshBtn = hasPrefix
                    ? h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: '8px' } }, [
                        h('span', {
                            style: {
                                width: '1px',
                                height: '14px',
                                background: 'var(--app-border, #e5e7eb)',
                                flexShrink: 0
                            }
                        }),
                        h(resolveComponent('el-button'), {
                            size: 'small',
                            link: true,
                            type: 'primary',
                            class: 'toolbar-refresh-link',
                            onClick: reloadAction
                        }, () => [
                            h(resolveComponent('el-icon'), { style: { marginRight: '4px' } }, () => [h(Refresh)]),
                            h('span', {}, '刷新')
                        ])
                    ])
                    : h(resolveComponent('c-button'), {
                        size,
                        compact: true,
                        code: 'refresh',
                        title: '刷新',
                        status: 'success',
                        onClick: reloadAction
                    }, () => [])

                const leftBtns = createActionButtons(item => item.position === 'left')

                // 左侧留白 = 表格单元格左内边距(10px) - 工具栏自身内边距(0.6em)，
                // 让首个按钮左边缘与首列 checkbox 左对齐；
                // 有自定义前缀（如文件夹导航）时放在刷新按钮前面，刷新按钮紧随其后
                const leftGroup = h(
                    resolveComponent('el-space'),
                    { size, style: 'padding:0px 8px 0px calc(10px - 0.6em);' },
                    {
                        default: () => [...prefixList, refreshBtn, ...leftBtns]
                    }
                )

                const searchBar = createSearchBar()
                if (!searchBar) {
                    return leftGroup
                }

                // 按钮区（.vxe-buttons--wrapper）本身就是 flex-grow:1，
                // 这里用弹性占位把搜索框推到这一区的右端，紧邻右侧的动作按钮
                return h('div', { style: 'display: flex; align-items: center; width: 100%;' }, [
                    leftGroup,
                    h('div', { style: 'flex: 1;' }),
                    searchBar
                ])
            },
            tools() {
                const rightBtns = createActionButtons(item => item.position === 'right' || !item.position)

                return h(
                    resolveComponent('el-space'),
                    { size, style: 'padding:0px 8px;' },
                    {
                        default: () => rightBtns
                    }
                )
            }
        }
    }

    return {
        getSelectedRows,
        createActionButtons,
        toolbarConfig
    }
}