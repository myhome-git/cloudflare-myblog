import { createApi } from '@/hooks/useApi'
export default createApi({
    page: '/admin/notepad/page',
    detail: '/admin/notepad/detail',
    post: '/admin/notepad',
    put: '/admin/notepad',
    delete: '/admin/notepad'
})