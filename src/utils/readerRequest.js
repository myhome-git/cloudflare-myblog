/**
 * 读者侧请求封装（/api/app/reader/*）
 *
 * 与 utils/request.js 的区别：
 *   - 读者未登录是常态，**不能**像后台那样把 401 跳转到 /login
 *   - 登录态由 HttpOnly Cookie reader_token 自动携带，前端不保存 token
 *
 * 错误提示与后台保持一致：默认用 message.error 显示服务端 message，
 * 传 `_isShowMessage: false` 可关闭（例如「查询当前读者」这种静默探测）。
 */
import { message } from 'ant-design-vue'
import axios from 'axios'

const service = axios.create()

service.interceptors.response.use(
    (response) => {
        if (response.status === 200) {
            return response.data
        }
        throw new Error(`Error：${response.status}`)
    },
    (error) => {
        const config = error.config || {}
        // eslint-disable-next-line no-underscore-dangle
        const showMessage = config._isShowMessage !== false
        const text = error?.response?.data?.message
        if (showMessage && text) {
            message.error(text)
        }
        return Promise.reject(error.response || error)
    }
)

export default function readerRequest(config) {
    return service(config)
}