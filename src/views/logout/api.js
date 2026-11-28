import { createApi } from '@/hooks/useApi'
export default createApi({
    logout: {
        url: '/user/out',
        method: 'get'
    }
})