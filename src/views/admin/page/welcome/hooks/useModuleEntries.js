import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { resolveElementIcon } from '@/utils/elementIcons'

/**
 * 模块入口数据 Hook
 *
 * 数据来源与左侧菜单完全同源：读取 router.options.routes 中 path === '/admin' 的节点，
 * 过滤 display === false。
 */

/**
 * 模块描述文案表（按路由末段匹配）
 */
const DESCRIPTION_MAP = {
    welcome: '系统概览与快捷入口',
    blogs: '文章发布、编辑与置顶管理',
    notepad: '日常记事与随手记录',
    blogClass: '文章分类与排序维护',
    link: '友情链接与打开方式',
    systemconfig: '空间、账号、文件与数据备份管理',
    loginlog: '账户登录成功与失败记录',
    files: '上传文件与访问地址管理',
    password: '修改当前账号的登录密码',
    database: '数据库备份与恢复管理'
}

/** 通用回退描述 */
const FALLBACK_DESCRIPTION = '点击进入该模块'

/**
 * 解析图标名 → Element 图标组件
 * @param {string} name 图标名，如 'HomeOutlined'
 * @returns {object|null} 图标组件
 */
function getIconComponent(name) {
    return resolveElementIcon(name)
}

/**
 * 根据路径推断模块描述
 * @param {string} path 完整路径，如 /admin/systemconfig
 * @returns {string} 描述文案
 */
function resolveDescription(path) {
    const segments = String(path || '').split('/').filter(Boolean)
    for (let i = segments.length - 1; i >= 0; i--) {
        const key = segments[i]
        if (DESCRIPTION_MAP[key]) { return DESCRIPTION_MAP[key] }
    }
    return FALLBACK_DESCRIPTION
}

/**
 * 递归提取可见的模块入口
 */
function collectEntries(list, groupName, result, depth = 1, parentTitle = '') {
    if (!Array.isArray(list)) { return result }

    list.forEach((element) => {
        if (!element || element.display === false) { return }

        // eslint-disable-next-line no-underscore-dangle
        const fullPath = element.__fullPath || element.path
        // eslint-disable-next-line no-underscore-dangle
        const title = element.__name || element.name || ''

        const children = Array.isArray(element.children) ? element.children : []
        const hasVisibleChildren = children.some((child) => child && child.display !== false)

        // 本工程后台菜单是一层平铺，全部归入「功能模块」分组
        const group = depth === 1
            ? (hasVisibleChildren ? (title || '功能模块') : '功能模块')
            : (groupName || '功能模块')

        collectEntries(children, group, result, depth + 1, title)

        const visibleChildren = children.filter((child) => child && child.display !== false)

        if (fullPath && fullPath !== '/admin' && visibleChildren.length === 0 && element.icon) {
            const displayName = (depth > 2 && parentTitle)
                ? `${parentTitle} · ${title}`
                : title

            result.push({
                name: displayName,
                path: fullPath,
                icon: element.icon,
                group: group || '功能模块',
                description: resolveDescription(fullPath)
            })
        }
    })

    return result
}

/**
 * 从路由实例中读取可见模块入口
 * @param {object} router vue-router 实例
 * @returns {Array} 入口列表
 */
function readEntries(router) {
    const tree = router.options.routes || []
    // eslint-disable-next-line no-underscore-dangle
    const adminTree = tree.find((r) => (r.__fullPath || r.path) === '/admin')
    const children = adminTree?.children || []
    return collectEntries(children, '', [])
}

export function useModuleEntries() {
    const router = useRouter()
    const entries = ref([])
    const loading = ref(true)

    function refresh() {
        try {
            entries.value = readEntries(router)
        } catch (e) {
            console.error('首页模块入口解析失败：', e)
            entries.value = []
        } finally {
            loading.value = false
        }
    }

    function grouped() {
        const map = new Map()
        entries.value.forEach((item) => {
            const key = item.group || '功能模块'
            if (!map.has(key)) { map.set(key, []) }
            map.get(key).push(item)
        })
        return Array.from(map, ([group, items]) => ({ group, items }))
    }

    let lastRouteCount = -1

    function refreshIfRoutesChanged() {
        const count = router.getRoutes().length
        if (count !== lastRouteCount) {
            lastRouteCount = count
            refresh()
        }
    }

    let stopAfterEach = null

    onMounted(() => {
        refresh()
        lastRouteCount = router.getRoutes().length
        stopAfterEach = router.afterEach(() => {
            refreshIfRoutesChanged()
        })
        setTimeout(refreshIfRoutesChanged, 0)
    })

    onUnmounted(() => {
        if (stopAfterEach) { stopAfterEach() }
    })

    return { entries, loading, grouped, refresh }
}

export { getIconComponent }
export default useModuleEntries
