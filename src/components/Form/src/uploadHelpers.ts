/* eslint-disable no-unused-vars -- 本文件含函数类型签名；参数名会被基础规则误判 */
import { createApi } from '@/hooks/useApi'

/**
 * 上传字段的纯逻辑
 *
 * 值归一化与「统一走 createApi 上传」两段与 DOM/模板无关。
 */

/** el-upload 认的 file-list 项 */
export interface UploadFileItem {
    uid: string | number
    name: string
    url: string
    status: 'success'
}

/** 已有值（单值 / 数组 / 对象）→ el-upload 的 file-list 结构 */
export function normalizeValueToFiles(value: unknown): UploadFileItem[] {
    if (Array.isArray(value)) {
        return (value as unknown[]).filter((v) => v).map((v, index) => fileFromValue(v, index))
    }
    if (typeof value === 'string' && value) {
        return [fileFromValue(value, 0)]
    }
    if (value && typeof value === 'object' && 'url' in value && value.url) {
        return [fileFromValue(value, 0)]
    }
    return []
}

/** 单条已有值 → file 对象（el-upload 认 name / url / uid / status） */
export function fileFromValue(value: unknown, index: number): UploadFileItem {
    const source = (value && typeof value === 'object' ? value : {}) as {
        url?: string
        name?: string
        uid?: string | number
    }
    const url = typeof value === 'string' ? value : String(source.url || value)
    const name = typeof value === 'string'
        ? (url.split('/').pop() || url)
        : String(source.name || url)
    return {
        uid: source.uid ? source.uid : `existing-${index}`,
        name,
        url,
        status: 'success'
    }
}

export interface UploadFormItem {
    options?: {
        action?: string
        onBeforeUpload?: (file: File) => unknown
    }
    onUploadSuccess?: (result: unknown) => unknown
}

export interface UploadAndNotifyOptions {
    item: UploadFormItem
    file: File
    emit: (event: 'update:value', value: unknown) => void
}

/**
 * 统一上传入口
 *
 * 支持 item.options.onBeforeUpload 在发请求前动态改写地址（旧接口保留）；
 * 上传成功后交给 item.onUploadSuccess 处理业务，并回写 v-model 的值。
 */
export async function uploadAndNotify({ item, file, emit }: UploadAndNotifyOptions) {
    let uploadUrl = item.options?.action || '/upload'
    if (typeof item.options?.onBeforeUpload === 'function') {
        const newAction = item.options.onBeforeUpload(file)
        if (newAction && typeof newAction === 'string') {
            uploadUrl = newAction
        }
    }

    const uploadApi = createApi({ upload: uploadUrl })
    const formData = new FormData()
    formData.append('file', file)
    const result = await uploadApi.upload(formData)

    if (typeof item.onUploadSuccess === 'function') {
        const value = await item.onUploadSuccess(result)
        emit('update:value', value)
    }
    return result
}
