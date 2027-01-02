/**
 * 云存储节点选择弹窗（独立挂载）
 *
 * 上传文件、数据库备份前调用，返回选中的节点对象；取消返回 null。
 */

import { createApp } from 'vue'
import StorageNodeDialog from '@/components/StorageNodeDialog.vue'

/**
 * 弹出节点选择框
 * @param {object} [options]
 * @param {string} [options.title] 弹窗标题
 * @param {boolean} [options.backupOnly] 只显示开启 allow_backup 的节点
 * @returns {Promise<object|null>} 选中的节点，取消返回 null
 */
export function pickStorageNode({ title = '选择云存储节点', backupOnly = false } = {}) {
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
