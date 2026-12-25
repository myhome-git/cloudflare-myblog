/**
 * 工具栏「上传文件」：点了直接弹系统文件选择框，选完即传
 *
 * 进度用顶部的 ElMessage 实时更新，失败逐个提示，不阻塞页面。
 */

import { ElMessage } from 'element-plus'
import { uploadFile } from '@/hooks/useUploadFile'

/** 隐藏 input 的固定 id：复用一个节点，避免每次都往 body 里塞新的 */
const INPUT_ID = 'c-files-upload-input'

/** message 的固定 key，用于原地更新同一条提示 */
const MESSAGE_KEY = 'c-files-upload'

/**
 * 弹出系统文件选择框
 * @param {object} [options]
 * @param {boolean} [options.multiple] 是否多选
 * @returns {Promise<File[]>} 用户选中的文件（取消则为空数组）
 */
export function pickFiles({ multiple = true } = {}) {
    return new Promise((resolve) => {
        let input = document.getElementById(INPUT_ID)
        if (!input) {
            input = document.createElement('input')
            input.type = 'file'
            input.id = INPUT_ID
            input.style.display = 'none'
            document.body.appendChild(input)
        }

        // 清空上次选择，否则选同一个文件不会触发 change
        input.value = ''
        input.multiple = multiple
        input.onchange = () => {
            const files = Array.from(input.files || [])
            input.onchange = null
            resolve(files)
        }
        input.click()
    })
}

/**
 * 选择并逐个上传
 *
 * 串行上传：并发分片会把带宽与请求数打满，且失败时更难定位。
 * @returns {Promise<number>} 成功上传的个数（0 表示用户取消或全部失败）
 */
export async function pickAndUpload() {
    const files = await pickFiles({ multiple: true })
    if (files.length === 0) {
        return 0
    }

    let successCount = 0

    for (let index = 0; index < files.length; index++) {
        const file = files[index]
        const prefix = `${index + 1}/${files.length}`
        try {
            await uploadFile(file, {
                onProgress({ percent }) {
                    ElMessage({
                        message: `${prefix} 正在上传「${file.name}」${percent}%`,
                        type: 'info',
                        duration: 0,
                        key: MESSAGE_KEY,
                        grouping: true
                    })
                }
            })
            successCount++
        } catch (error) {
            ElMessage.error({
                message: `「${file.name}」上传失败：${error?.data?.message || error?.message || '未知错误'}`,
                duration: 5000
            })
        }
    }

    ElMessage.closeAll(MESSAGE_KEY)
    if (successCount > 0) {
        ElMessage.success(`已上传 ${successCount} 个文件`)
    }

    return successCount
}

export default {
    pickFiles,
    pickAndUpload
}
