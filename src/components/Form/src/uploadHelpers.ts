/* eslint-disable no-unused-vars -- 本文件含函数类型签名；参数名会被基础规则误判 */
import { createApi } from '@/hooks/useApi'

/**
 * 上传字段的纯逻辑
 *
 * 值归一化与「统一走 createApi 上传」两段与 DOM/模板无关。
 */

/** 已有值（单值 / 数组 / 对象）→ el-upload 的 file-list 结构 */
export function normalizeValueToFiles(value: any): any[] {
    if (Array.isArray(value)) {
        return value.filter((v) => v).map((v, index) => fileFromValue(v, index))
    }
    if (typeof value === 'string' && value) {
        return [fileFromValue(value, 0)]
    }
    if (value && typeof value === 'object' && value.url) {
        return [fileFromValue(value, 0)]
    }
    return []
}

/** 单条已有值 → file 对象（el-upload 认 name / url / uid / status） */
export function fileFromValue(value: any, index: number): any {
    const url = typeof value === 'string' ? value : (value.url || value)
    const name = typeof value === 'string'
        ? (url.split('/').pop() || url)
        : (value.name || url)
    return {
        uid: typeof value === 'object' && value.uid ? value.uid : `existing-${index}`,
        name,
        url,
        status: 'success'
    }
}

export interface UploadAndNotifyOptions {
    item: any
    file: any
    emit: (event: 'update:value', value: any) => void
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
