import { createApi } from '@/hooks/useApi'
export default createApi({
    page: '/admin/storageNode/page',
    detail: '/admin/storageNode/detail',
    post: '/admin/storageNode',
    put: '/admin/storageNode',
    delete: '/admin/storageNode',
    options: { url: '/admin/storageNode/options', method: 'get' },
    test: '/admin/storageNode/test',
    reconcile: '/admin/storageNode/reconcile'
})
