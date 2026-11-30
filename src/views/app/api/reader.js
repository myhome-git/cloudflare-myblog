/**
 * 读者接口（付费阅读）
 *
 * 路径统一走 process.env.API_PATH（构建期替换），与后台 createApi 保持一致。
 */
import readerRequest from '@/utils/readerRequest'

const API_PATH = `${process.env.API_PATH}`

/**
 * 发送邮箱验证码
 * @param {{ email: string, turnstileToken?: string }} data
 * @param {object} [config] axios 额外配置
 */
export function sendReaderCode(data, config = {}) {
    return readerRequest({
        url: `${API_PATH}/app/reader/email/send-code`,
        method: 'post',
        data,
        ...config
    })
}

/**
 * 校验验证码并登录（成功时服务端下发 reader_token Cookie）
 * @param {{ email: string, code: string }} data
 * @param {object} [config]
 */
export function verifyReaderCode(data, config = {}) {
    return readerRequest({
        url: `${API_PATH}/app/reader/email/verify`,
        method: 'post',
        data,
        ...config
    })
}

/**
 * 当前读者 + 已购文章（未登录时服务端返回 401，调用方可静默处理）
 * @param {object} [config]
 */
export function getReaderMe(config = {}) {
    return readerRequest({
        url: `${API_PATH}/app/reader/me`,
        method: 'get',
        ...config
    })
}

/**
 * 读者侧公开配置（Turnstile siteKey 等）
 * @param {object} [config]
 */
export function getReaderConfig(config = {}) {
    return readerRequest({
        url: `${API_PATH}/app/reader/config`,
        method: 'get',
        ...config
    })
}

/**
 * 退出登录
 * @param {object} [config]
 */
export function readerLogout(config = {}) {
    return readerRequest({
        url: `${API_PATH}/app/reader/logout`,
        method: 'post',
        ...config
    })
}