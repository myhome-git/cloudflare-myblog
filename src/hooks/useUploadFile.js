/**
 * 文件上传（组合式函数）
 *
 * 供「文件管理」页与 Markdown 编辑器插图共用，避免视图之间互相引用。
 *
 * 云存储节点统一走 S3 API 预签名：
 *   ① presign/init      —— 传 nodeId / md5 / 扩展名 / 大小，换 uploadId（内容已存在时直接返回 needUpload=false）
 *   ② presign/part      —— 逐个分片换预签名 URL，浏览器 PUT 到节点
 *   ③ presign/complete  —— 提交各分片 ETag，服务端合并并写库
 *
 * 若浏览器直传失败（常见为节点桶 CORS 未放行 PUT），自动退回 Worker 中转。
 * 未传 nodeId 时会弹出节点选择框。
 */

import { md5OfFile } from '@/utils/md5'
import { createApi } from '@/hooks/useApi'
import { pickStorageNode } from '@/hooks/useStorageNodePicker'

const api = createApi({
    upload: '/admin/files/upload',
    presignInit: '/admin/files/presign/init',
    presignPart: '/admin/files/presign/part',
    presignComplete: '/admin/files/presign/complete'
})

/**
 * 字节数转可读文本（1024 进制）
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
    if (!bytes) {
        return '0 Bytes'
    }
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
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
 * 字节数转容量文本（十进制）
 * @param {number} bytes
 * @returns {string}
 */
export function formatCapacity(bytes) {
    const value = Number(bytes) || 0
    if (value <= 0) {
        return '0 GB'
    }
    const k = 1024
    if (value >= k ** 3) {
        return `${(value / k ** 3).toFixed(2)} GB`
    }
    if (value >= k ** 2) {
        return `${(value / k ** 2).toFixed(2)} MB`
    }
    if (value >= k) {
        return `${(value / k).toFixed(2)} KB`
    }
    return `${value} B`
}

/**
 * 判断错误是否适合退回 Worker 中转
 * @param {*} error
 * @returns {boolean}
 */
function isPresignUnavailable(error) {
    const text = `${error?.data?.message || ''}${error?.message || ''}`
    return text.includes('配置不完整')
        || text.includes('未配置')
        || text.includes('CORS')
        || text.includes('Failed to fetch')
        || text.includes('fetch failed')
}

/**
 * 直传：分片上传到云存储节点
 * @param {File} file 文件
 * @param {object} options 参数
 * @returns {Promise<object>} 服务端返回的文件记录
 */
async function uploadByPresign(file, { nodeId, onProgress, folderId, shared, signal }) {
    const md5 = await md5OfFile(file, {
        onProgress: (percent) => onProgress?.({ percent: Math.round((Number(percent) / 100) * 30) })
    })
    const expname = extname(file.name)
    const targetFields = {}
    if (folderId !== undefined && folderId !== null) {
        targetFields.folderId = folderId
    }
    if (shared !== undefined && shared !== null) {
        targetFields.shared = shared
    }

    const init = await api.presignInit({
        nodeId,
        md5,
        expname,
        size: file.size,
        ...targetFields,
        originalname: file.name,
        type: file.type
    }, { _isShowMessage: false, signal })
    if (!init.needUpload) {
        onProgress?.({ percent: 100 })
        return init
    }

    const parts = []
    const total = init.totalParts || 1
    const useNodeId = init.nodeId || nodeId
    for (let index = 0; index < total; index++) {
        const start = index * init.partSize
        const end = Math.min(start + init.partSize, file.size)
        const { url } = await api.presignPart({
            nodeId: useNodeId,
            objectKey: init.objectKey,
            uploadId: init.uploadId,
            partNumber: index + 1
        }, { _isShowMessage: false, signal })

        // 分片直接 PUT 到节点的预签名地址：签名只签了 host，不要加业务请求头
        const resp = await fetch(url, { method: 'PUT', body: file.slice(start, end), signal })
        if (!resp.ok) {
            throw new Error(`第 ${index + 1} 个分片上传失败（HTTP ${resp.status}），请检查桶的 CORS 是否放行 PUT`)
        }
        const etag = (resp.headers.get('ETag') || '').replace(/"/g, '')
        parts.push({ partNumber: index + 1, etag })
        onProgress?.({ percent: 30 + Math.round(((index + 1) / total) * 60) })
    }

    const saved = await api.presignComplete({
        nodeId: useNodeId,
        objectKey: init.objectKey,
        uploadId: init.uploadId,
        parts,
        md5,
        expname,
        size: file.size,
        originalname: file.name,
        type: file.type,
        ...targetFields
    }, { _isShowMessage: false, signal })
    onProgress?.({ percent: 100 })
    return saved
}

/**
 * 中转：文件经 Worker 转发到云存储节点
 * @param {File} file 文件
 * @param {object} options 参数
 * @returns {Promise<object>}
 */
async function uploadByWorker(file, { nodeId, onProgress, folderId, shared, signal }) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('name', file.name)
    formData.append('nodeId', nodeId)
    if (folderId !== undefined && folderId !== null) {
        formData.append('folderId', folderId)
    }
    if (shared !== undefined && shared !== null) {
        formData.append('shared', shared)
    }

    onProgress?.({ percent: 20 })
    const res = await api.upload(formData, { _isShowMessage: false, signal })
    onProgress?.({ percent: 100 })
    return res?.result || res
}

/**
 * 上传一个文件（自动选择通道）
 * @param {File} file 文件
 * @param {object} [options]
 * @param {number} [options.nodeId] 云存储节点 id；未传会弹出节点选择框
 * @param {Function} [options.onProgress] ({ percent }) => void
 * @param {number} [options.folderId] 目标文件夹 id
 * @param {boolean} [options.shared] 是否允许落 shared，默认 true；传 false 表示不落 shared
 * @param {AbortSignal} [options.signal] 中止上传信号
 * @returns {Promise<object>} 文件记录（含 id / apiURL / originalname 等）
 */
export async function uploadFile(file, { nodeId, onProgress, folderId, shared, signal } = {}) {
    assertUploadable(file)

    let targetNodeId = nodeId
    if (!targetNodeId) {
        const node = await pickStorageNode({ autoDefault: true })
        if (!node) {
            throw new Error('未选择云存储节点')
        }
        targetNodeId = node.id
    }

    try {
        return await uploadByPresign(file, { nodeId: targetNodeId, onProgress, folderId, shared, signal })
    } catch (error) {
        if (!isPresignUnavailable(error)) {
            throw error
        }
        return uploadByWorker(file, { nodeId: targetNodeId, onProgress, folderId, shared, signal })
    }
}

export default {
    uploadFile,
    formatFileSize,
    formatCapacity,
    extname
}
