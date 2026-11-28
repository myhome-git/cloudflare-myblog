import { createApi } from '@/hooks/useApi'
export default createApi({
    page: '/admin/blogClass/page',
    detail: '/admin/blogClass/detail',
    post: '/admin/blogClass',
    put: '/admin/blogClass',
    delete: '/admin/blogClass'
})