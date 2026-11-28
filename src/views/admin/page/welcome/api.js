import { createApi } from '@/hooks/useApi'
export default createApi({
    stats: {
        url: '/admin/welcome',
        method: 'get'
    },
    blogs: '/admin/blogs/page'
})