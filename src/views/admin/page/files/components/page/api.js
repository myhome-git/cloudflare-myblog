import { createApi } from '@/hooks/useApi'

/**
 * 文件模块接口
 *
 * 直传三步（presignInit / presignPart / presignComplete）与中转上传（upload）
 * 并存：前端优先直传，凭据未配置时自动退回中转。
 *
 * 文件夹接口挂在 /admin/fileFolder 下：列表 / 新建 / 重命名 / 递归删除。
 */
export default createApi({
    page: '/admin/files/page',
    detail: '/admin/files/detail',
    put: '/admin/files',
    delete: '/admin/files',
    upload: '/admin/files/upload',
    uploadConfig: { url: '/admin/files/upload-config', method: 'get' },
    presignInit: '/admin/files/presign/init',
    presignPart: '/admin/files/presign/part',
    presignComplete: '/admin/files/presign/complete',
    folders: { url: '/admin/fileFolder', method: 'get' },
    folderAdd: '/admin/fileFolder',
    folderRename: { url: '/admin/fileFolder', method: 'put' },
    folderMove: '/admin/fileFolder/move',
    folderDelete: { url: '/admin/fileFolder', method: 'delete' }
})
