import { createRouter, createWebHistory } from 'vue-router'
import baseRouterBuild from './baseRouterBuild'
import { indexConf } from './index.config'

const newResultRouter = baseRouterBuild(indexConf)
// createWebHistory,createWebHashHistory
const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: newResultRouter,
})
// 全局前置守卫：路由跳转时自动追加 timestamp 参数（防止页面/接口被缓存）
// 若 query 中已存在 timestamp 则直接放行，避免无限循环
router.beforeEach((to) => {
    if (!to.query.timestamp) {
        return {
            path: to.path,
            query: { ...to.query, timestamp: Date.now() },
            hash: to.hash,
            replace: true,
        }
    }
    return true
})
export default router