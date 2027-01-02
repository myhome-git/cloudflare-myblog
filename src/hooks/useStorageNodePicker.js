/**
 * 云存储节点选择弹窗（独立挂载）
 *
 * 上传文件、数据库备份前调用，返回选中的节点对象；取消返回 null。
 * 节点列表由页面模块初始化时调用 loadStorageNodes() 拉取一次并缓存，
 * 弹窗只接收缓存结果展示（加载/错误/空态/列表），重试时再强制拉取。
 */

import { createApp, h, reactive } from 'vue'
import StorageNodeDialog from '@/components/StorageNodeDialog.vue'
import { createApi } from '@/hooks/useApi'

const api = createApi({
    options: { url: '/admin/storageNode/options', method: 'get' }
})

// 全站共享的节点选项缓存
const state = reactive({
    loading: false,
    loaded: false,
    errorMessage: '',
    list: []
})

let pending = null

function isFull(node) {
    const usage = node?.usage || {}
    if (!usage.limited) {
        return false
    }
    return Number(usage.used) >= Number(usage.max)
}

/**
 * 拉取云存储节点选项
 * @param {boolean} [force] 是否强制重新拉取（页面初始化 / 弹窗重试用）
 * @returns {Promise<void>}
 */
export function loadStorageNodes(force = false) {
    if (pending) {
        return pending
    }
    if (state.loaded && !force) {
        return Promise.resolve()
    }
    state.loading = true
    state.errorMessage = ''
    pending = api.options(null, { _isShowMessage: false })
        .then((res) => {
            state.list = res?.result || []
            state.loaded = true
        })
        .catch((error) => {
            state.list = []
            state.errorMessage = error?.data?.message || error?.message || '获取云存储节点失败'
        })
        .finally(() => {
            state.loading = false
            pending = null
        })
    return pending
}

function candidates(backupOnly) {
    // 备份节点（allow_backup）只用于备份，上传文件时只列普通文件节点
    return state.list.filter((item) => (backupOnly ? item.allow_backup : !item.allow_backup))
}

/**
 * 弹出节点选择框
 * @param {object} [options]
 * @param {string} [options.title] 弹窗标题
 * @param {boolean} [options.backupOnly] true 只显示开启 allow_backup 的备份节点；false（默认）只显示非备份的文件节点
 * @param {boolean} [options.autoSingle] 只有一个可选节点时直接返回该节点，不弹选择框
 * @param {boolean} [options.autoDefault] 存在可用默认节点时直接返回默认节点，不弹选择框
 * @returns {Promise<object|null>} 选中的节点，取消返回 null
 */
export async function pickStorageNode({ title = '选择云存储节点', backupOnly = false, autoSingle = false, autoDefault = false } = {}) {
    // 页面模块初始化时已预取；未加载过（如编辑器内上传）时这里补拉一次
    if (!state.loaded && !state.loading) {
        loadStorageNodes()
    }

    if (autoDefault || autoSingle) {
        if (state.loading) {
            await loadStorageNodes()
        }
        const list = candidates(backupOnly)
        if (!state.errorMessage) {
            if (autoDefault) {
                const defaultNode = list.find((item) => Number(item.is_default) === 1 && !isFull(item))
                if (defaultNode) {
                    return defaultNode
                }
            }
            if (autoSingle && list.length === 1 && !isFull(list[0])) {
                return list[0]
            }
        }
    }

    return new Promise((resolve) => {
        const mountEl = document.createElement('div')
        document.body.appendChild(mountEl)
        let app = null

        function cleanup(node) {
            if (app) {
                app.unmount()
                app = null
            }
            mountEl.remove()
            resolve(node)
        }

        app = createApp({
            render: () => h(StorageNodeDialog, {
                title,
                backupOnly,
                loading: state.loading,
                errorMessage: state.errorMessage,
                nodes: candidates(backupOnly),
                onRetry: () => loadStorageNodes(true),
                onConfirm: (node) => cleanup(node),
                onCancel: () => cleanup(null)
            })
        })
        app.mount(mountEl)
    })
}

export default pickStorageNode
