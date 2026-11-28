import { createApi } from '@/hooks/useApi'
export default createApi({
    page: '/admin/blogs/page',
    detail: '/admin/blogs/detail',
    post: '/admin/blogs',
    put: '/admin/blogs',
    delete: '/admin/blogs',
    readTop: {
        url: '/admin/blogs/readTop',
        method: 'put'
    },
    classList: {
        url: '/admin/blogClass/page',
        method: 'post'
    }
})