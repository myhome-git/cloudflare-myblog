import { createApi } from '@/hooks/useApi'

/**
 * 顶栏账户菜单用到的接口
 *
 * 管理员模块挂在 /api/admin 本身，故 put/list 都是 /admin（不是 /admin/admin）。
 */
export default createApi({
    logout: {
        url: '/user/out',
        method: 'get'
    },
    put: '/admin',
    list: {
        url: '/admin',
        method: 'get'
    }
})
