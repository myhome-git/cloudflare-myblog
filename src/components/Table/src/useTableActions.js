import { h, resolveComponent, unref } from 'vue'
import { showModal } from '@/hooks/useModal'
import ModalConfirmDelete from '@/components/Modal/src/confirmDelete.vue'
import ModalConfirmValue from '@/components/Modal/src/confirmValue.vue'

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

    // 根据过滤条件生成 action 按钮列表
    const createActionButtons = (filterFn) => {
        const gridOption = getGridOption()
        return (gridOption.actions || []).filter(filterFn).filter((item) => {
            // 规则1：有 visible 时，直接按 visible 决定（不走权限逻辑）
            if (item.visible !== undefined) {
                return !!item.visible
            }
            if (item.options?.visible !== undefined) {
                return !!item.options.visible
            }

            // 规则2：没有 visible 时，走权限判断，有权限则显示
            const permission = gridOption.permission
            if (item.code && permission && item.code in permission) {
                return !!permission[item.code]
            }

            // 没有权限定义，默认不显示
            return false
        }).map((item) => {
            let clickHandler = item.onClick
            if (item.code === 'remove') {
                clickHandler = () => {
                    return showModal(
                        ModalConfirmDelete,
                        { data: getSelectedRows() || [] },
                        { status: 'confirm', width: 460, height: 60, maskClosable: true, cardShell: false }
                    ).then(() => {
                        return item.onClick()
                    })
                }
            } else if (item.code === 'import' || item.code === 'upload') {
                clickHandler = () => {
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
            } else if (item.options && item.options.confirmText) {
                clickHandler = () => {
                    return showModal(
                        ModalConfirmValue,
                        { data: item.options.confirmText },
                        {
                            status: 'confirm',
                            width: 460,
                            maskClosable: true,
                            // 纯文案确认提示不套父层 CardShell，由弹窗正文直接展示
                            cardShell: false,
                            ...(item.options.confirmProps || {})
                        }
                    ).then(() => {
                        return item.onClick()
                    })
                }
            } else {
                clickHandler = createOnClickHandler(item.onClick)
            }

            const buttonProps = {
                size,
                compact: true,
                ...item,
                onClick: clickHandler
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
                const refreshBtn = h(resolveComponent('c-button'), {
                    size,
                    compact: true,
                    code: 'refresh',
                    title: '刷新',
                    status: 'success',
                    onClick: function() {
                        return getReload().then(() => {
                            return Promise.resolve({ _isShowMessage: false })
                        })
                    }
                }, () => [])

                const leftBtns = createActionButtons(item => item.position === 'left')

                // 左侧留白 = 表格单元格左内边距(10px) - 工具栏自身内边距(0.6em)，
                // 让刷新按钮左边缘与首列 checkbox 左对齐
                const leftGroup = h(
                    resolveComponent('el-space'),
                    { size, style: 'padding:0px 8px 0px calc(10px - 0.6em);' },
                    {
                        default: () => [refreshBtn, ...leftBtns]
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