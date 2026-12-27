/**
 * 工具栏「上传文件」：点了直接弹系统文件选择框，选完即传
 *
 * 进度用顶部的 ElMessage 实时更新，失败逐个提示，不阻塞页面。
 */

import { h, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { uploadFile } from '@/hooks/useUploadFile'

/** 隐藏 input 的固定 id：复用一个节点，避免每次都往 body 里塞新的 */
const INPUT_ID = 'c-files-upload-input'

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
 * @param {object} [options]
 * @param {number} [options.folderId] 目标文件夹 id，缺省 0（根目录）
 * @returns {Promise<number>} 成功上传的个数（0 表示用户取消或全部失败）
 */
export async function pickAndUpload({ folderId = 0 } = {}) {
    const files = await pickFiles({ multiple: true })
    if (files.length === 0) {
        return 0
    }

    // 进度提示全程只保留一条：ElMessage 不支持按 key 原地更新内容，
    // 把文案放进响应式 ref，用渲染函数渲染，进度变化时同一条消息会就地刷新；
    // 上传结束后必须手动 close，否则 duration: 0 的消息会一直残留在页面上
    const progressText = ref('')
    let progressMessage = null

    function updateProgress(text) {
        progressText.value = text
        if (!progressMessage) {
            progressMessage = ElMessage({
                message: () => h('span', {}, progressText.value),
                type: 'info',
                duration: 0
            })
        }
    }

    function closeProgress() {
        if (progressMessage) {
            progressMessage.close()
            progressMessage = null
        }
    }

    let successCount = 0

    for (let index = 0; index < files.length; index++) {
        const file = files[index]
        const prefix = `${index + 1}/${files.length}`
        try {
            await uploadFile(file, {
                folderId,
                // 文件管理页上传不落 shared：按当前所在文件夹落点（根目录为 0）
                shared: false,
                onProgress({ percent }) {
                    updateProgress(`${prefix} 正在上传「${file.name}」${percent}%`)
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

    closeProgress()
    if (successCount > 0) {
        ElMessage.success(`已上传 ${successCount} 个文件`)
    }

    return successCount
}

export default {
    pickFiles,
    pickAndUpload
}
