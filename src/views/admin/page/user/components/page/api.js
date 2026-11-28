import { createApi } from '@/hooks/useApi'

/**
 * 管理员（账户）接口
 *
 * 注意挂载点：blog-api 把管理员模块挂在 /api/admin 本身（不是 /api/admin/admin），
 * 所以这里的 URL 是 /admin/page、/admin/detail、/admin……
 */
export default createApi({
    page: '/admin/page',
    detail: '/admin/detail',
    post: '/admin',
    put: '/admin',
    delete: '/admin'
})