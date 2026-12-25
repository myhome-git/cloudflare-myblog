import { ElMessage } from 'element-plus'
// const key = 'updatable'
const alertMessageError = (text, duration = 1) => {
    // Element 的 duration 单位是毫秒；grouping 合并内容相同的连续提示
    ElMessage.error({ message: text, duration: duration * 1000, grouping: true })
}

//引入axios
import axios from 'axios'
// 创建axios对象
const service = axios.create()

// 请求拦截器
// 登录态是 HttpOnly Cookie（user_token），由浏览器自动携带，前端不保存 token
service.interceptors.request.use(config => {
    return config
}, (error) => {
    return Promise.reject(error)
})

// 响应拦截器
service.interceptors.response.use((response) => {
    if (response.status === 200) {
        return response.config.responseCall ? response.config.responseCall(response) : response.data
    }
    // 非 200 状态，reject 给错误拦截器处理
    return Promise.reject(response)
}, (error) => {
    const status = error.response?.status || error.status
    if (status === 401) {
        location.href = `/login?timestamp=${Date.now()}`
        return Promise.reject(error)
    }

    // 判断是否显示消息（默认显示，传 _isShowMessage: false 可关闭）
    // eslint-disable-next-line no-underscore-dangle
    const isShowMessage = error.config?._isShowMessage !== false

    // 判断服务器是否有返回信息
    const res = error.response
    if (res) {
        if (res.data && res?.data?.message) {
            if (isShowMessage) {
                alertMessageError(res?.data?.message, 5)
            }
        }
        return Promise.reject(error.response)
    }
    const message = `Error：${error.status}，${error.message}`
    if (isShowMessage) {
        alertMessageError(message, 1)
    }
    return Promise.reject(error)
})

const requestWithTiming = (config) => {
    const { method, data } = config
    if(method === 'get'){
        config.params = data
        delete config.data
    }
    const originalPromise = service(config)
    return originalPromise
}

// 导出代理函数作为默认导出
export default requestWithTiming
