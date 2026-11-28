import Modal from '@/components/Modal/src/index.vue'
import { getCurrentInstance, reactive, defineComponent, h, shallowRef, computed } from 'vue'

// 存储所有动态模态框的仓库
const modalStore = reactive({
    modals: []
})

// 存储通过 initModal 注册的配置
const modalConfigs = reactive({})

// 动态应用组件，用于渲染所有模态框
export const dynamicApp = defineComponent({
    name: 'DynamicApp',
    setup() {
    // 使用 computed 缓存模态框列表，避免不必要的重新渲染
        const modalList = computed(() => modalStore.modals)

        return function() {
            return modalList.value.map((modalItem) => {
                const modalConf = modalConfigs[modalItem.id]
                const modalId = modalItem.id

                // 构建稳定的模态框配置（仅在依赖变化时重建）
                const modalConfig = {
                    ...modalConf,
                    ...modalItem.config,
                    open: modalItem.config.open,
                    'onUpdate:open': (val) => {
                        modalItem.config.open = val
                        if (!val) {
                            closeModal(modalId)
                        }
                    },
                    // 处理确认事件
                    handleClickOK: async(e) => {
                        const config = modalConfigs[modalId]
                        if (config?.confirm) {
                            const data = await config.confirm(e)
                            return modalItem.resolve(data)
                        }
                        console.warn('模块缺少配置项：confirm')
                        return Promise.reject(new Error('模块缺少配置项：confirm'))
                    },
                    // 处理取消事件
                    handleClickCancel: (e) => {
                        const config = modalConfigs[modalId]
                        if (config?.cancel) {
                            return config.cancel(e)
                        }
                        closeModal(modalId)
                        return Promise.resolve()
                    }
                }

                return h(
                    Modal,
                    {
                        key: modalId,
                        ...modalConfig
                    },
                    {
                        default: () => h(modalItem.component.value || modalItem.component, {
                            ...modalItem.props,
                            status: modalItem.config.status,
                            __uuid: modalId
                        })
                    }
                )
            })
        }
    }
})

// 生成唯一的模态框名称
function generateModalId() {
    return `${Date.now()}.${Math.floor(Math.random() * 1000000)}`
}

/**
 * 显示模态框
 * @param {Object} component - 要在模态框中显示的组件
 * @param {Object} props - 传递给组件的属性
 * @param {Object} config - 模态框配置
 * @param {Object} slots - 插槽配置
 * @returns {Object} 包含模态框操作方法的对象
 */
export function showModal(component, props = {}, propsConfig = {}, slots = {}) {
    const modalId = generateModalId()
    // 默认模态框配置
    const config = reactive({
        open: true,
        status: 'view',
        ...propsConfig
    })

    // 创建 Promise 以支持 then/catch/finally 方法
    const promise = new Promise((resolve, reject) => {
        modalStore.modals.push({
            id: modalId,
            component: shallowRef(component),
            props,
            config,
            resolve,
            reject,
            slots,
            // 特殊配置
            fullscreen: propsConfig.fullscreen
        })
    })

    return promise
}

/**
 * 移除指定的模态框
 * @param {string} modalId - 模态框名称
 */
export function closeModal(modalId) {
    const modalIndex = modalStore.modals.findIndex(item => item.id === modalId)
    if (modalIndex !== -1) {
        const modal = modalStore.modals[modalIndex]
        modal.config.open = false
        modalStore.modals.splice(modalIndex, 1)
        delete modalConfigs[modalId]
    }
}

/**
 * 初始化模态框配置
 * @param {Object} config - 配置对象
 */
export function initModal(config) {
    const instance = getCurrentInstance()
    // 将配置存储到 modalConfigs 中，使用父组件的名称作为 key
    if (instance && instance.parent) {
        // eslint-disable-next-line no-underscore-dangle
        const uuid = instance?.attrs?.__uuid
        if (uuid) {
            modalConfigs[uuid] = config
        }
    }
}

// HMR 支持
if (import.meta.hot) {
    import.meta.hot.on('vite:beforeUpdate', (data = {}) => {
        if (data.updates) {
            // eslint-disable-next-line no-underscore-dangle
            const modalPaths = modalStore.modals.map(item => item.component.__file?.split('/src')[1])
            const updatedModals = data.updates.filter(item => modalPaths.includes(item.path?.split('/src')[1]))
            if (updatedModals.length) {
                location.reload()
            }
        }
    })
}