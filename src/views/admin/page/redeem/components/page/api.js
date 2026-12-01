import { createApi } from '@/hooks/useApi'
export default createApi({
    page: '/admin/redeem/page',
    generate: {
        url: '/admin/redeem/generate',
        method: 'post'
    },
    void: {
        url: '/admin/redeem/void',
        method: 'put'
    },
    delete: '/admin/redeem'
})