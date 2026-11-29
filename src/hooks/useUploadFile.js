/**
 * 文件上传（组合式函数）
 *
 * 供「文件管理」页与 Markdown 编辑器插图共用，避免视图之间互相引用。
 *
 * 优先「分片直传」：文件本体不经过 Worker，不受其请求体上限约束；
 * 直传凭据未配置时（后端明确报「未配置 R2 直传凭据」）自动退回「中转上传」。
 *
 * 三步直传：
 *   ① presign/init      —— 传 md5/扩展名/大小，换 uploadId（内容已存在时直接返回 needUpload=false）
 *   ② presign/part      —— 逐个分片换预签名 URL，浏览器 PUT 到 R2
 *   ③ presign/complete  —— 提交各分片 ETag，服务端合并并写库
 */

import { md5OfFile } from '@/utils/md5'
import { createApi } from '@/hooks/useApi'

const api = createApi({
    upload: '/admin/files/upload',
    presignInit: '/admin/files/presign/init',
    presignPart: '/admin/files/presign/part',
    presignComplete: '/admin/files/presign/complete'
})

/** 直传不可用时的兜底判定依据：后端未配置 R2 三个 Secret */
const PRESIGN_MISSING = '未配置 R2 直传凭据'

/**
 * 字节数转可读文本
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
    if (!bytes) {
        return '0Bytes'
    }
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))}${sizes[i]}`
}

/**
 * 取扩展名（不含点）
 * @param {string} name 文件名
 * @returns {string}
 */
export function extname(name = '') {
    const index = String(name).lastIndexOf('.')
    return index > 0 ? String(name).slice(index + 1) : ''
}

/**
 * 单文件上限（登录时由接口下发，存进 sessionStorage）
 * @returns {number} 未取到时为 0，表示不做前置校验，交给服务端
 */
function maxUploadSize() {
    const value = Number(sessionStorage.getItem('file_upload_max_size'))
    return Number.isFinite(value) && value > 0 ? value : 0
}

/**
 * 上传前的本地校验
 * @param {File} file
 */
function assertUploadable(file) {
    if (!file || !file.size) {
        throw new Error('文件为空，无法上传')
    }
    const max = maxUploadSize()
    if (max > 0 && file.size > max) {
        throw new Error(`「${file.name}」超出单文件上限 ${formatFileSize(max)}`)
    }
}

/**
 * 判断错误是否属于「直传未配置」，这类错误应退回中转上传
 * @param {*} error
 * @returns {boolean}
 */
function isPresignUnavailable(error) {
    const text = `${error?.data?.message || ''}${error?.message || ''}`
    return text.includes(PRESIGN_MISSING)
}

/**
 * 直传：分片上传到 R2
 * @param {File} file
 * @param {Function} [onProgress] ({ percent }) => void
 * @returns {Promise<object>} 服务端返回的文件记录
 */
async function uploadByPresign(file, onProgress) {
    const md5 = await md5OfFile(file, {
        onProgress: (percent) => onProgress?.({ percent: Math.round(percent * 0.3) })
    })
    const expname = extname(file.name)

    const init = await api.presignInit({ md5, expname, size: file.size })
    if (!init.needUpload) {
        onProgress?.({ percent: 100 })
        return init
    }

    const parts = []
    const total = init.totalParts || 1
    for (let index = 0; index < total; index++) {
        const start = index * init.partSize
        const end = Math.min(start + init.partSize, file.size)
        const { url } = await api.presignPart({
            objectKey: init.objectKey,
            uploadId: init.uploadId,
            partNumber: index + 1
        })

        // 分片直接 PUT 到 R2 的预签名地址：签名只签了 host，不要加业务请求头
        const resp = await fetch(url, { method: 'PUT', body: file.slice(start, end) })
        if (!resp.ok) {
            throw new Error(`第 ${index + 1} 个分片上传失败（HTTP ${resp.status}），请检查桶的 CORS 是否放行 PUT`)
        }
        const etag = (resp.headers.get('ETag') || '').replace(/"/g, '')
        parts.push({ partNumber: index + 1, etag })
        onProgress?.({ percent: 30 + Math.round(((index + 1) / total) * 60) })
    }

    const saved = await api.presignComplete({
        objectKey: init.objectKey,
        uploadId: init.uploadId,
        parts,
        md5,
        expname,
        size: file.size,
        originalname: file.name,
        type: file.type
    })
    onProgress?.({ percent: 100 })
    return saved
}

/**
 * 中转：文件经 Worker 转发到 R2（受 Worker 请求体上限约束）
 * @param {File} file
 * @param {Function} [onProgress]
 * @returns {Promise<object>}
 */
async function uploadByWorker(file, onProgress) {
    const formData = new FormData()
    formData.append('file', file)
    // 服务端优先用这个字段作为原始文件名（中文名不会乱码）
    formData.append('name', file.name)

    onProgress?.({ percent: 20 })
    const res = await api.upload(formData)
    onProgress?.({ percent: 100 })
    return res?.result || res
}

/**
 * 上传一个文件（自动选择通道）
 * @param {File} file
 * @param {object} [options]
 * @param {Function} [options.onProgress] ({ percent }) => void
 * @returns {Promise<object>} 文件记录（含 id / apiURL / originalname 等）
 */
export async function uploadFile(file, { onProgress } = {}) {
    assertUploadable(file)
    try {
        return await uploadByPresign(file, onProgress)
    } catch (error) {
        if (!isPresignUnavailable(error)) {
            throw error
        }
        return uploadByWorker(file, onProgress)
    }
}

export default {
    uploadFile,
    formatFileSize,
    extname
}