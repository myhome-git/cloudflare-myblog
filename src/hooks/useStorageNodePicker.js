/**
 * 云存储节点选择弹窗（独立挂载）
 *
 * 上传文件、数据库备份前调用，返回选中的节点对象；取消返回 null。
 */

import { createApp } from 'vue'
import StorageNodeDialog from '@/components/StorageNodeDialog.vue'
import { createApi } from '@/hooks/useApi'

const api = createApi({
    options: { url: '/admin/storageNode/options', method: 'get' }
})

function isFull(node) {
    const usage = node?.usage || {}
    if (!usage.limited) {
        return false
    }
    return Number(usage.used) >= Number(usage.max)
}

/**
 * 弹出节点选择框
 * @param {object} [options]
 * @param {string} [options.title] 弹窗标题
 * @param {boolean} [options.backupOnly] true 只显示开启 allow_backup 的备份节点；false（默认）只显示非备份的文件节点
 * @param {boolean} [options.autoSingle] 只有一个可选节点时直接返回该节点，不弹选择框
 * @returns {Promise<object|null>} 选中的节点，取消返回 null
 */
export async function pickStorageNode({ title = '选择云存储节点', backupOnly = false, autoSingle = false } = {}) {
    if (autoSingle) {
        try {
            const res = await api.options(null, { _isShowMessage: false })
            const list = res?.result || []
            const candidates = backupOnly
                ? list.filter((item) => item.allow_backup)
                : list.filter((item) => !item.allow_backup)
            if (candidates.length === 1 && !isFull(candidates[0])) {
                return candidates[0]
            }
        } catch {
            // 查询失败时仍弹选择框，由弹窗自行提示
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

        app = createApp(StorageNodeDialog, {
            title,
            backupOnly,
            onConfirm: (node) => cleanup(node),
            onCancel: () => cleanup(null)
        })
        app.mount(mountEl)
    })
}

export default pickStorageNode
