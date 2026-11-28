import { createApi } from '@/hooks/useApi'
export default createApi({
    page: '/admin/link/page',
    detail: '/admin/link/detail',
    post: '/admin/link',
    put: '/admin/link',
    delete: '/admin/link'
})