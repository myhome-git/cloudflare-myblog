import { defineComponent, h, type Component } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import { createUUID } from '@/utils/utils'

// @ts-ignore
const components = import.meta.glob('../views/**/*.vue')

/** 路由配置项：JSON 里写的字段 + 构建期写入的 __fullPath / __name / component */
interface RouteConfigRecord {
    path: string
    name?: string
    source?: string
    redirect?: string
    meta?: Record<string, unknown>
    component?: unknown
    children?: RouteConfigRecord[]
    __fullPath?: string
    __name?: string
}

/**
 * 将路径补全为绝对路径（相对于 parentPath）
 * 兼容三种情况：
 * 1. 已是基于 parentPath 的完整路径（/admin/notice/index）→ 保持不变
 * 2. 假绝对路径（/a1，实际是相对 parentPath 的，来自数据库 source 字段）→ /admin/a1
 * 3. 纯相对路径（a1、index）→ /admin/a1、/admin/index
 */
function toAbsolutePath(path: string, parentPath: string): string {
    if (!path) { return path }
    // 已是基于 parentPath 的完整路径，保持不变
    if (path === parentPath || path.startsWith(parentPath + '/')) {
        return path
    }
    // 去掉前导 /（处理假绝对路径），拼接到 parentPath 下
    return `${parentPath}/${path.replace(/^\/+/, '')}`.replace(/\/+$/, '')
}

function baseRouterBuild(list: RouteConfigRecord[], parentPath: string = ''): RouteRecordRaw[] {
    // eslint-disable-next-line max-statements
    list.forEach((element) => {
        try {
            const sourcePath = element.path
            if (parentPath) {
                // 子路由：path 保持相对路径（去掉前导 /），供 vue-router 嵌套
                element.path = `${element.path}`.replace(/^\/+/, '')
                // __fullPath 存完整绝对路径（如 /admin/a1），供菜单点击跳转、标签页、面包屑等使用
                // eslint-disable-next-line no-underscore-dangle
                element.__fullPath = `${parentPath}/${element.path}`.replace(/\/+$/, '')
                // 修复 redirect 为绝对路径（如 /a1 → /admin/a1），供父节点点击跳转正确
                if (element.redirect) {
                    element.redirect = toAbsolutePath(element.redirect, `${parentPath}${sourcePath}`)
                    // 避免 redirect 指向自身导致无限重定向循环（parent 节点的 redirect 等于自身路径时）
                    // eslint-disable-next-line no-underscore-dangle
                    if (element.redirect === element.__fullPath) {
                        delete element.redirect
                    }
                }
            } else {
                // 根路由：path 补全前导 /
                if (!element.path.startsWith('/')) {
                    element.path = `/${element.path}`
                }
                // 保留根路径 "/" 不变，仅去掉非根路径的末尾斜杠
                if (element.path !== '/') {
                    element.path = `${element.path}`.replace(/\/+$/, '')
                }
                // eslint-disable-next-line no-underscore-dangle
                element.__fullPath = element.path
            }

            /**
             * 修正错误
             * 如果出现两个一样的name名，那么就会报错，我们先用其它字段代替
             */
            // 将原始 name（中文标题）保存到 meta.title 和 __name 中
            // - meta.title：供标签页（tagsView）显示
            // - __name：供侧边栏菜单和面包屑显示
            //
            // 注意：路由对象可能被重复构建（热更新/动态路由同步），
            // name 会被改写成「原名-UUID」，若每次都从 name 重取 __name，
            // 二次构建会把 UUID 带进菜单与面包屑（显示为「首页-xxxx-...」）。
            // 因此仅在 __name 尚未记录时写入。
            // eslint-disable-next-line no-underscore-dangle
            if (element.name && !element.__name) {
                element.meta = { ...element.meta, title: element.name }
                // eslint-disable-next-line no-underscore-dangle
                element.__name = element.name
            }
            // 追加 UUID 确保路由 name 唯一，同时避免重复追加
            if (!/-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(`${element.name}`)) {
                element.name = `${element.name}-${createUUID()}`
            }

            if (element.source) {
                const componentPath = `../views${element.source}`
                const tempComponent = components[componentPath]
                if (tempComponent) {
                    // 生成唯一的组件名称（基于完整绝对路由路径），用于 KeepAlive 缓存匹配
                    // 规则与 tagsView.cacheNames 保持一致：如 /admin/index → R_admin_index
                    // eslint-disable-next-line no-underscore-dangle
                    let name = element.__fullPath.replace(/[^a-zA-Z0-9]/g, '_')
                    if (name.startsWith('_')) {name = name.substring(1)}
                    const componentName = 'R_' + name
                    // 使用异步函数返回组件，Vue Router 4 推荐直接使用 () => import(...) 形式
                    // 而非 defineAsyncComponent 包装，避免 Vue Router warning
                    element.component = async() => {
                        const comp = await tempComponent() as { default: Component }
                        const Page = comp.default
                        // 不直接修改原组件 name（多路由复用同一组件时会互相覆盖），
                        // 改为返回独立包装组件，用路由唯一 name 支持 KeepAlive include 匹配
                        // eslint-disable-next-line vue/one-component-per-file
                        return defineComponent({
                            name: componentName,
                            inheritAttrs: false,
                            setup(_, { attrs, slots }) {
                                return () => h(Page, attrs, slots)
                            }
                        })
                    }
                } else {
                    console.error('未找到组件', componentPath)
                    // 使用兜底组件替代，显示提示信息
                    const missingPath = componentPath
                    element.component = () => {
                        return import('../components/ComponentNotFound.vue').then((comp) => {
                            const ComponentNotFound = comp.default
                            ComponentNotFound.name = 'ComponentNotFound'
                            // eslint-disable-next-line vue/one-component-per-file
                            return defineComponent({
                                name: 'ComponentNotFound',
                                render() {
                                    return h(ComponentNotFound, { componentPath: missingPath })
                                }
                            })
                        })
                    }
                }
            }
            if (element.children) {
                // 递归时传入完整绝对路径作为父路径，保证孙路由的 __fullPath 拼接正确
                // eslint-disable-next-line no-underscore-dangle
                baseRouterBuild(element.children, element.__fullPath)
            }
        } catch {
            debugger
        }
    })
    return list as unknown as RouteRecordRaw[]
}

export default baseRouterBuild