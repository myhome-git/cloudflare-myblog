import { createApp } from 'vue'
import ConfirmDialog from './ConfirmDialog.vue'

/**
 * 打开确认/提示弹窗
 * @param {string} message 提示文案
 * @param {object} [options]
 * @param {string} [options.highlight] 需要标红高亮的文本片段
 * @param {string} [options.title] 弹窗标题
 * @param {string} [options.okText] 确定按钮文案
 * @param {string} [options.cancelText] 取消按钮文案
 * @param {number} [options.width] 弹窗宽度
 * @param {boolean} [options.maskClosable] 点击遮罩是否关闭
 * @param {boolean} [options.visible] 兼容旧 Modal 配置：false 时为纯提醒（隐藏底部按钮）
 * @param {boolean} [options.showOk] 是否显示确定按钮
 * @param {boolean} [options.showCancel] 是否显示取消按钮
 * @param {Function} [options.onCancel] 取消/关闭时的回调
 * @returns {Promise<void>} 确认后 resolve，取消/关闭不 resolve
 */
export function showConfirmDialog(message, options = {}) {
    const {
        highlight = '',
        title = '提示',
        okText = '确定',
        cancelText = '取消',
        width = 460,
        maskClosable = true,
        visible,
        showOk,
        showCancel,
        onCancel
    } = options || {}
    const isVisible = visible !== false
    const resolvedShowOk = showOk === undefined ? isVisible : showOk
    const resolvedShowCancel = showCancel === undefined ? isVisible : showCancel
    return new Promise((resolve) => {
        const mountEl = document.createElement('div')
        document.body.appendChild(mountEl)
        let app = null
        let resolved = false
        function finish(confirmed) {
            if (resolved) {
                return
            }
            resolved = true
            app?.unmount()
            app = null
            mountEl.remove()
            if (confirmed) {
                resolve()
            }
        }
        app = createApp(ConfirmDialog, {
            message,
            highlight,
            title,
            okText,
            cancelText,
            width,
            maskClosable,
            showOk: resolvedShowOk,
            showCancel: resolvedShowCancel,
            onConfirm: () => finish(true),
            onCancel: () => {
                finish(false)
                if (typeof onCancel === 'function') {
                    onCancel()
                }
            }
        })
        app.mount(mountEl)
    })
}
