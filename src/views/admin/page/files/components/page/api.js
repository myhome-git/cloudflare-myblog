import { createApi } from '@/hooks/useApi'

/**
 * 文件模块接口
 *
 * 直传三步（presignInit / presignPart / presignComplete）与中转上传（upload）
 * 并存：前端优先直传，凭据未配置时自动退回中转。
 */
export default createApi({
    page: '/admin/files/page',
    detail: '/admin/files/detail',
    put: '/admin/files',
    delete: '/admin/files',
    upload: '/admin/files/upload',
    presignInit: '/admin/files/presign/init',
    presignPart: '/admin/files/presign/part',
    presignComplete: '/admin/files/presign/complete'
})