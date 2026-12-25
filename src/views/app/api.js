import { createApi } from '@/hooks/useApi'

/**
 * 前台接口（/api/app/*，无需登录）
 *
 * 响应约定：{ status, message, result, page }
 *   - list / detail / hot / links：result 为数组，page 为分页信息
 *   - classes：result 为分类数组
 *   - home：result 为 { resultNav, resultJianShu, resultBlogClassHot, resultFriendlyLink }
 */
export default createApi({
    list: { url: '/app/blogs/query/list/jianshu', method: 'get' },
    detail: { url: '/app/blogs/query/getBlogReadById', method: 'get' },
    hot: { url: '/app/blogs/query/getBlogClassHot', method: 'get' },
    links: { url: '/app/blogs/query/getLink', method: 'get' },
    classes: { url: '/app/blogClass', method: 'get' },
    home: { url: '/app/blogs/query', method: 'get' }
})
