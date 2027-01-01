import { createApi } from '@/hooks/useApi'

export default createApi({
    page: '/admin/system/page',
    post: '/admin/system',
    put: '/admin/system',
    delete: '/admin/system'
})
