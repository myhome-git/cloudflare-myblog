import { createRouter, createWebHistory } from 'vue-router'
import baseRouterBuild from './baseRouterBuild'
import { indexConf } from './index.config'

const newResultRouter = baseRouterBuild(indexConf)
// createWebHistory,createWebHashHistory
const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: newResultRouter,
    // 页面切换后回到顶部，避免保留上一页滚动位置
    scrollBehavior() {
        return { top: 0 }
    },
})
// 全局前置守卫：
// 1. 去掉末尾斜杠（Cloudflare Pages 会把目录入口 /app/blogs 308 重定向到 /app/blogs/）
// 2. 路由跳转时自动追加 timestamp 参数（防止页面/接口被缓存）
router.beforeEach((to) => {
    const normalizedPath = to.path.length > 1 ? to.path.replace(/\/+$/, '') : to.path
    const needPathFix = normalizedPath !== to.path
    const needTimestamp = !to.query.timestamp
    if (needPathFix || needTimestamp) {
        return {
            path: normalizedPath,
            query: needTimestamp ? { ...to.query, timestamp: Date.now() } : to.query,
            hash: to.hash,
            replace: true,
        }
    }
    return true
})
export default router