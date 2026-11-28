import { createApi } from '@/hooks/useApi'
export default createApi({
    page: '/admin/database/page',
    detail: '/admin/database/detail',
    post: '/admin/database',
    delete: '/admin/database'
})