import { createApi } from '@/hooks/useApi'
export default createApi({
    page: '/admin/database/page',
    detail: '/admin/database/detail',
    post: '/admin/database',
    delete: '/admin/database',
    // 备份对象在私有桶，由接口取流转发；c-table-action 的 download 特判会带上 blob 配置
    download: '/admin/database/download'
})