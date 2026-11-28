import request from '@/utils/request.js'

/**
 * 管理员账号校验
 * 接口与旧版登录页保持一致：POST /api/user/accountVerification
 * @param {{ username: string, password: string, remember: boolean }} data
 * @returns {Promise<any>} 响应体，result 为登录用户信息
 */
export function accountVerification(data) {
    return request({
        url: '/api/user/accountVerification',
        method: 'post',
        data
    })
}