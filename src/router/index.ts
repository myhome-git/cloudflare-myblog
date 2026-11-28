import { createRouter, createWebHistory } from 'vue-router'
import baseRouterBuild from './baseRouterBuild'
import { indexConf } from './index.config'

const newResultRouter = baseRouterBuild(indexConf)
// createWebHistory,createWebHashHistory
const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: newResultRouter,
})

export default router