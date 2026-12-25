import { createApi } from '@/hooks/useApi'
export default createApi({
    lovHeader: '/admin/lov/lov-header',
    lov: '/admin/lov/lov-detail',
    attr: '/admin/attr/attr-detail',
    base_data_type: '/admin/data-base-type/list'
})
