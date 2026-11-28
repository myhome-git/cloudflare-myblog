import useRequest from './useRequest'
import { getType } from '@/utils/utils'

/** axios 认识的四个方法名；这些键直接按自己的名字发请求 */
const METHODS = ['get', 'post', 'put', 'delete']

/**
 * 业务键 → 默认方法
 *
 * 后台接口契约只提供 `POST /page` 与 `POST /detail`（分页/详情都不走 GET + query），
 * 这里把这两个键显式钉成 post，而不是依赖「键名不在 METHODS 里就落 post」这种隐式兜底 ——
 * 后者读代码时看不出是刻意约定还是巧合，改一行 METHODS 就可能把分页静默改成 GET。
 *
 * 方法优先级：
 *   1. api 定义里显式写的 `method`（如 `isLogin: { url, method: 'get' }`）
 *   2. 本表（page / detail → post）
 *   3. 键名本身是 get / post / put / delete
 *   4. 其余一律 post
 * 调用时传入的 config 仍可覆盖（与原实现一致，便于个别请求临时改方法）。
 */
const DEFAULT_METHODS = {
    page: 'post',
    detail: 'post'
}

/**
 * 按「接口清单」生成一组请求函数
 *
 * @param {object} option 形如
 *   { page: '/admin/notice/page',
 *     detail: '/admin/notice/detail',
 *     post: '/admin/notice',
 *     isLogin: { url: '/sso/is-login', method: 'get' } }
 * @returns {object} 每个键一个 (data, config) => Promise 的函数
 */
export function createApi(option) {
    const req = {}

    Object.keys(option).forEach((key) => {
        req[key] = (data, config) => {
            const value = option[key]
            // 字符串 → 只有 url；对象 → url 及其它 axios 配置（method / responseCall / _isShowMessage …）
            const valueConf = getType(value) === 'object' ? value : { url: value }

            const method = valueConf.method
                || DEFAULT_METHODS[key]
                || (METHODS.includes(key) ? key : 'post')

            const defaultConf = {
                ...valueConf,
                method,
                data
            }

            Object.assign(defaultConf, config)
            defaultConf.url = `${process.env.API_PATH}${defaultConf.url}`
            return useRequest(defaultConf)
        }
    })

    return req
}

export default { createApi }