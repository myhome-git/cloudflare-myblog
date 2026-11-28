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
                        { status: 'confirm', width: 460, height: 60, maskClosable: true }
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
                ...item,
                onClick: clickHandler
            }
            return h(resolveComponent('c-button'), buttonProps, () => [])
        })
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

                return h(
                    resolveComponent('a-space'),
                    { size, style: 'padding:0px 8px;' },
                    {
                        default: () => [refreshBtn, ...leftBtns]
                    }
                )
            },
            tools() {
                const rightBtns = createActionButtons(item => item.position === 'right' || !item.position)

                return h(
                    resolveComponent('a-space'),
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