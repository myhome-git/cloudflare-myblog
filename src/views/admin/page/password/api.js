import { createApi } from '@/hooks/useApi'

/**
 * 修改密码用到的接口
 *
 * 管理员模块挂在 /api/admin 本身（不是 /api/admin/admin）：
 *   PUT /admin       改密码（password 为空时后端只改用户名，这里一定带上新密码）
 *   GET /admin       列表，仅在 sessionStorage 里缺 id / 用户名时用来定位当前账号
 */
export default createApi({
    put: '/admin',
    list: {
        url: '/admin',
        method: 'get'
    }
})
