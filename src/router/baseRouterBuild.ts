import { defineComponent, h } from 'vue'
import { createUUID } from '@/utils/utils'

/** 路由配置节点：来自 src/router/*.json，字段会在这里被补全/改写 */
interface RouteConf {
    path: string
    name?: string
    source?: string
    redirect?: string
    icon?: string
    display?: boolean
    meta?: Record<string, unknown>
    children?: RouteConf[]
    component?: unknown
    __fullPath?: string
    __name?: string
}

/** views 下的 .vue 懒加载映射（由 Vite 在构建期生成） */
const components = import.meta.glob('../views/**/*.vue') as Record<
    string,
    () => Promise<{ default: { name?: string } }>
>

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

function baseRouterBuild(list: RouteConf[], parentPath: string = '') {
    // eslint-disable-next-line max-statements
    list.forEach((element) => {
        try {
            const sourcePath = element.path
            const sourceName = element.name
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
            // 将原始 name（中文标题）保存到 meta.title 中，供标签页显示
            if (sourceName) {
                element.meta = { ...element.meta, title: sourceName }
                // eslint-disable-next-line no-underscore-dangle
                element.__name = sourceName
            }
            element.name = `${sourceName}-${createUUID()}`
            // eslint-disable-next-line no-underscore-dangle
            element.path = element.__fullPath as string

            if (element.source) {
                const componentPath = `../views${element.source}`
                const tempComponent = components[componentPath]
                if (tempComponent) {
                    // 生成唯一的组件名称（基于完整绝对路由路径），用于 KeepAlive 缓存匹配
                    // 规则与 tagsView.cacheNames 保持一致：如 /admin/welcome → R_admin_welcome
                    // eslint-disable-next-line no-underscore-dangle
                    let name = (element.__fullPath as string).replace(/[^a-zA-Z0-9]/g, '_')
                    if (name.startsWith('_')) {name = name.substring(1)}
                    const componentName = 'R_' + name
                    // 使用异步函数返回组件，Vue Router 4 推荐直接使用 () => import(...) 形式
                    // 而非 defineAsyncComponent 包装，避免 Vue Router warning
                    element.component = async() => {
                        const comp = await tempComponent()
                        // 给组件添加 name 属性，支持 KeepAlive include 匹配
                        comp.default.name = componentName
                        return comp.default
                    }
                } else {
                    console.error('未找到组件', componentPath)
                    // 使用兜底组件替代，显示提示信息
                    const missingPath = componentPath
                    element.component = () => {
                        return import('../components/ComponentNotFound.vue').then((comp) => {
                            const ComponentNotFound = comp.default
                            ComponentNotFound.name = 'ComponentNotFound'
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
                baseRouterBuild(element.children, element.__fullPath as string)
            }
        } catch {
            debugger
        }
    })
    return list
}

export default baseRouterBuild