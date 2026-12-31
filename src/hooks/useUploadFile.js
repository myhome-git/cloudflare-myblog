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
    presignComplete: '/admin/files/presign/complete',
    // 容量使用情况（只查 D1，毫秒级），用于选完文件就判断空间够不够
    usage: { url: '/admin/files/usage', method: 'get' }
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
 * @param {number} [folderId] 目标文件夹 id（>0 时按该文件夹）
 * @param {boolean} [shared] 是否允许落 shared，默认 true；传 false 表示不落 shared（按 folderId，0 为根目录）
 * @param {AbortSignal} [signal] 中止上传信号
 * @returns {Promise<object>} 服务端返回的文件记录
 */
async function uploadByPresign(file, onProgress, folderId, shared, signal) {
    const md5 = await md5OfFile(file, {
        onProgress: (percent) => onProgress?.({ percent: Math.round(percent * 0.3) })
    })
    const expname = extname(file.name)
    // 未指定文件夹时不传 folderId；shared 不传时服务端默认落 shared，传 false 表示不落 shared
    const targetFields = {}
    if (folderId !== undefined && folderId !== null) {
        targetFields.folderId = folderId
    }
    if (shared !== undefined && shared !== null) {
        targetFields.shared = shared
    }

    const init = await api.presignInit({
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
    for (let index = 0; index < total; index++) {
        const start = index * init.partSize
        const end = Math.min(start + init.partSize, file.size)
        const { url } = await api.presignPart({
            objectKey: init.objectKey,
            uploadId: init.uploadId,
            partNumber: index + 1
        }, { _isShowMessage: false, signal })

        // 分片直接 PUT 到 R2 的预签名地址：签名只签了 host，不要加业务请求头
        const resp = await fetch(url, { method: 'PUT', body: file.slice(start, end), signal })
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
        type: file.type,
        ...targetFields
    }, { _isShowMessage: false, signal })
    onProgress?.({ percent: 100 })
    return saved
}

/**
 * 中转：文件经 Worker 转发到 R2（受 Worker 请求体上限约束）
 * @param {File} file
 * @param {Function} [onProgress]
 * @param {number} [folderId] 目标文件夹 id（>0 时按该文件夹）
 * @param {boolean} [shared] 是否允许落 shared，默认 true；传 false 表示不落 shared（按 folderId，0 为根目录）
 * @param {AbortSignal} [signal] 中止上传信号
 * @returns {Promise<object>}
 */
async function uploadByWorker(file, onProgress, folderId, shared, signal) {
    const formData = new FormData()
    formData.append('file', file)
    // 服务端优先用这个字段作为原始文件名（中文名不会乱码）
    formData.append('name', file.name)
    // 未指定文件夹时不传 folderId；shared 不传时服务端默认落 shared，传 false 表示不落 shared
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
 * 字节数转容量文本（十进制）
 *
 * 与后端 usage.js 的 formatCapacity 保持一致：1 GB = 10^9 字节。
 * 存储上限（diskSaveMax）是按 Cloudflare 的十进制口径配置的，
 * 若用 1024 进制显示，10GB 会被写成 9.31GB，看起来像配置错了。
 *
 * @param {number} bytes
 * @returns {string}
 */
export function formatCapacity(bytes) {
    const value = Number(bytes) || 0
    if (value <= 0) {
        return '0 GB'
    }
    if (value >= 1e9) {
        return `${(value / 1e9).toFixed(2)} GB`
    }
    if (value >= 1e6) {
        return `${(value / 1e6).toFixed(2)} MB`
    }
    if (value >= 1e3) {
        return `${(value / 1e3).toFixed(2)} KB`
    }
    return `${value} B`
}

/** 容量缓存有效期：连传多个文件时不必每个都查一次 */
const USAGE_TTL = 15000

let usageCache = { at: 0, value: null }

/**
 * 取容量使用情况（带 15 秒缓存）
 * @returns {Promise<object>} { used, max, remaining, percent, limited }
 */
async function currentUsage() {
    const now = Date.now()
    if (usageCache.value && now - usageCache.at < USAGE_TTL) {
        return usageCache.value
    }

    const res = await api.usage(null, { _isShowMessage: false })
    const value = res?.result || res || {}
    usageCache = { at: now, value }
    return value
}

/**
 * 上传前的容量校验
 *
 * 服务端在 init / complete 两处都会拦，这里只是把提示提前到「选完文件」这一刻：
 * 大文件算 md5 要几十秒，等算完再报「空间不足」体验太差。
 *
 * 接口不可用时静默放行，交给服务端兜底 —— 预检失败不该阻断上传。
 *
 * @param {File} file
 */
async function assertCapacity(file) {
    let usage
    try {
        usage = await currentUsage()
    } catch {
        return
    }

    const max = Number(usage.max) || 0
    if (max <= 0) {
        return
    }

    const used = Number(usage.used) || 0
    if (used + file.size <= max) {
        return
    }

    throw new Error(
        `存储空间不足：「${file.name}」需要 ${formatCapacity(file.size)}，`
        + `上限 ${formatCapacity(max)}，已用 ${formatCapacity(used)}`
    )
}

/**
 * 上传一个文件（自动选择通道）
 * @param {File} file
 * @param {object} [options]
 * @param {Function} [options.onProgress] ({ percent }) => void
 * @param {number} [options.folderId] 目标文件夹 id（>0 时按该文件夹）
 * @param {boolean} [options.shared] 是否允许落 shared，默认 true；传 false 表示不落 shared（按 folderId，0 为根目录）
 * @param {AbortSignal} [options.signal] 中止上传信号
 * @returns {Promise<object>} 文件记录（含 id / apiURL / originalname 等）
 */
export async function uploadFile(file, { onProgress, folderId, shared, signal } = {}) {
    assertUploadable(file)
    await assertCapacity(file)

    try {
        const saved = await uploadByPresign(file, onProgress, folderId, shared, signal)
        usageCache = { at: 0, value: null }
        return saved
    } catch (error) {
        if (!isPresignUnavailable(error)) {
            throw error
        }
        const saved = await uploadByWorker(file, onProgress, folderId, shared, signal)
        usageCache = { at: 0, value: null }
        return saved
    }
}

export default {
    uploadFile,
    formatFileSize,
    formatCapacity,
    extname
}