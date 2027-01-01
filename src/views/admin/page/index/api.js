import { createApi } from '@/hooks/useApi'
export default createApi({
    stats: {
        url: '/admin/index',
        method: 'get'
    },
    blogs: '/admin/blogs/page',
    trend: {
        url: '/admin/blogs/trend',
        method: 'get'
    }
})