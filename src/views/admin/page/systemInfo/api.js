import { createApi } from '@/hooks/useApi'

export default createApi({
    // 系统信息：记录值（D1）+ 真实值（R2 ListObjects）
    info: { url: '/admin/system/info', method: 'get' }
})
