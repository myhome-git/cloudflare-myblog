/**
 * 收银台接口（单篇解锁）
 */
import readerRequest from '@/utils/readerRequest'

const API_PATH = `${process.env.API_PATH}`

/**
 * 创建订单（需读者已登录）
 * @param {{ articleId: number }} data
 * @param {object} [config]
 */
export function createPayOrder(data, config = {}) {
    return readerRequest({
        url: `${API_PATH}/app/pay/order`,
        method: 'post',
        data,
        ...config
    })
}

/**
 * 查询订单状态
 * @param {number} id 订单 id
 * @param {object} [config]
 */
export function getPayOrder(id, config = {}) {
    return readerRequest({
        url: `${API_PATH}/app/pay/order`,
        method: 'get',
        params: { id },
        ...config
    })
}

/**
 * 卡密兑换
 * @param {{ code: string, articleId: number }} data
 * @param {object} [config]
 */
export function redeemPayCode(data, config = {}) {
    return readerRequest({
        url: `${API_PATH}/app/pay/redeem`,
        method: 'post',
        data,
        ...config
    })
}