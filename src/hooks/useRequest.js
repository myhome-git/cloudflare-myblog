import { message } from 'ant-design-vue'
// const key = 'updatable'
const alertMessageError = (text, duration = 1) => {
    const key = `${Date.now()}`
    message.error({ content: text, key, duration: duration })
}

//引入axios
import axios from 'axios'
import useStorage from './useStorage'
// 创建axios对象
const service = axios.create()
const storage = useStorage()

// 请求拦截器
service.interceptors.request.use(config => {
    // const isShowMessage = error.config?._isShowMessage !== false
    // if(isShowMessage){
    //     setTimeout(() => {
    //         message.loading({ content: 'Loading...', key, duration: 1 })
    //     }, 50)
    // }
    // console.log(`收到请求拦截`,config);
    const token = storage.getValue('token')
    if (token) {
        config.headers['Authorization'] = `Bearer ${token}`
    }
    return config
}, (error) => {
    return Promise.reject(error)
})

// 响应拦截器
service.interceptors.response.use((response) => {
    // Object.assign(response.config.headers, { reqEndTime: Date.now() })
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
