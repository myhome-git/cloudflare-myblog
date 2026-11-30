import { ref, onMounted, defineAsyncComponent } from 'vue'
import { useRouter } from 'vue-router'

/**
 * 模块入口数据 Hook
 *
 * 数据来源与左侧菜单完全同源：读取 router.options.routes 中 path === '/admin' 的节点，
 * 过滤 display === false。
 *
 * 说明：本工程的菜单是【静态路由表】（index_admin.json），
 * 与左侧 sider 读的是同一份数据，因此入口天然与菜单一致。
 */

// 图标组件缓存，按需动态加载，避免一次性全量导入图标（与 sider 保持一致）
const iconComponentCache = new Map()

/** 默认回退图标名：后端 iconName 为空或不存在时使用 */
const FALLBACK_ICON = 'AppstoreOutlined'

/**
 * 模块描述文案表（按路由末段匹配）
 *
 * 路由配置中并无 description 字段，故描述文案在首页本地维护；
 * 未命中时回退为通用文案。
 */
const DESCRIPTION_MAP = {
    welcome: '系统概览与快捷入口',
    blogs: '文章发布、编辑与置顶管理',
    notepad: '日常记事与随手记录',
    blogClass: '文章分类与排序维护',
    link: '友情链接与打开方式',
    basic: '基础配置项维护',
    files: '上传文件与访问地址管理',
    user: '后台账户与登录信息管理',
    database: '数据库备份与恢复管理',
    redeem: '付费文章兑换码生成与作废',
    order: '付费订单查询与手动补单',
    payevent: '支付回调报文查看'
}

/** 通用回退描述 */
const FALLBACK_DESCRIPTION = '点击进入该模块'

/**
 * 加载回退图标
 * @returns {Promise} 异步组件
 */
function loadFallback() {
    return import('@ant-design/icons-vue').then((m) => m[FALLBACK_ICON])
}

/**
 * 解析图标名 → 异步组件
 * @param {string} name 图标名，如 'HomeOutlined'
 * @returns {object} 异步组件（图标名无效时回退到默认图标）
 */
function getIconComponent(name) {
    if (!name) { return null }
    if (!iconComponentCache.has(name)) {
        iconComponentCache.set(name, defineAsyncComponent(() =>
            import('@ant-design/icons-vue')
                .then((m) => m[name] || loadFallback())
                .catch(() => loadFallback())
        ))
    }
    return iconComponentCache.get(name)
}

/**
 * 根据路径与标题推断模块描述
 * 优先按路由末段（英文）匹配，其次按中文标题匹配，最后回退通用文案
 * @param {string} path 完整路径，如 /admin/child/user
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
 *
 * 规则：
 * 1. 过滤 display === false
 * 2. 仅保留叶子节点（有子节点的父级不单独成入口，避免与子项重复）
 * 3. 分组名取「/admin 下的一级祖先名」，因此 child/system 这类中间层不会各自成组
 * 4. 深层叶子名称补上父级前缀，避免「用户管理」这类同名项无法区分
 *
 * @param {Array} list 路由节点数组
 * @param {string} groupName 所属分组名（/admin 下的一级节点名）
 * @param {Array} result 收集结果
 * @param {number} depth 当前深度（/admin 的 children 为 1）
 * @param {string} parentTitle 直接父级标题，用于深层节点名称消歧
 * @returns {Array} 入口列表
 */
function collectEntries(list, groupName, result, depth = 1, parentTitle = '') {
    if (!Array.isArray(list)) { return result }

    list.forEach((element) => {
        if (!element || element.display === false) { return }

        // 与 sider 一致：__fullPath 为完整绝对路径，path 为相对路径
        // eslint-disable-next-line no-underscore-dangle
        const fullPath = element.__fullPath || element.path
        // eslint-disable-next-line no-underscore-dangle
        const title = element.__name || element.name || ''

        const children = Array.isArray(element.children) ? element.children : []
        const hasVisibleChildren = children.some((child) => child && child.display !== false)

        // 分组名：一级节点若自身还有可见子节点，用自身标题分组；
        // 若是叶子（本工程后台菜单是一层平铺，全部是叶子），统一归入「功能模块」，
        // 否则会出现「一个分组只有一张卡」的稀疏排版。
        const group = depth === 1
            ? (hasVisibleChildren ? (title || '功能模块') : '功能模块')
            : (groupName || '功能模块')

        // 递归处理子节点，分组名与父级标题逐层下传
        collectEntries(children, group, result, depth + 1, title)

        // 「是否叶子」按【可见子节点】判断，不能按原始 children 长度：
        // 公告这类节点的子项（列表页、详情页）都是 display:false，
        // 若按原始长度判断，它会被当成"有子级的父菜单"而整个漏掉。
        const visibleChildren = children.filter((child) => child && child.display !== false)

        // 仅叶子节点作为入口：有可跳转路径、非 admin 根、且配置了图标
        if (fullPath && fullPath !== '/admin' && visibleChildren.length === 0 && element.icon) {
            // 深层节点补父级前缀消歧（如「子系统管理 · 用户管理」）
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
    // 使用 options.routes 的树形结构（与 sider 同源，含 __fullPath / __name / children）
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

    /** 重新计算入口列表 */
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

    /**
     * 按顶级分组归类，便于分区展示
     * @returns {Array<{group: string, items: Array}>}
     */
    function grouped() {
        const map = new Map()
        entries.value.forEach((item) => {
            const key = item.group || '功能模块'
            if (!map.has(key)) { map.set(key, []) }
            map.get(key).push(item)
        })
        return Array.from(map, ([group, items]) => ({ group, items }))
    }

    onMounted(() => {
        refresh()
    })

    return { entries, loading, grouped, refresh }
}

export { getIconComponent }
export default useModuleEntries
