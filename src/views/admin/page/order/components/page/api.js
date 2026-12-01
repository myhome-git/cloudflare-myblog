import { createApi } from '@/hooks/useApi'
export default createApi({
    page: '/admin/order/page',
    complete: {
        url: '/admin/order/complete',
        method: 'put'
    },
    close: {
        url: '/admin/order/close',
        method: 'put'
    }
})