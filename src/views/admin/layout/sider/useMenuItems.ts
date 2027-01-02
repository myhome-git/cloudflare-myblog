import { computed, reactive, ref, watch, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { resolveElementIcon } from '@/utils/elementIcons'

export interface SideMenuItem {
    key: string
    label: string
    icon: Component | null
    children?: SideMenuItem[]
}

/** 路由配置项：路由表实际挂载的字段（含构建期写入的 __fullPath / __name） */
interface MenuRouteRecord {
    path?: string
    name?: string | symbol
    display?: boolean
    icon?: string
    children?: MenuRouteRecord[]
    __fullPath?: string
    __name?: string
}

/**
 * 侧边栏菜单数据
 *
 * 只取 /admin 的直接子路由，过滤 display === false，
 * 用 __fullPath 作为菜单 key（保证 router.push 能直达），__name 作为标题，
 * 图标解析改走 Element Plus（见 utils/elementIcons）。
 *
 * @param collapsed 折叠态取值函数（折叠时清空展开项，避免弹出式子菜单自动出现）
 */
export default function useMenuItems(collapsed: () => boolean) {
    const router = useRouter()
    const route = useRoute()

    /** 递归构建菜单项；子项全被过滤掉时，父项降级为普通菜单项 */
    function buildMenu(list: MenuRouteRecord[] = []): SideMenuItem[] {
        const out: SideMenuItem[] = []
        list.forEach((element) => {
            if (!element || element.display === false) { return }
            const children = element.children ? buildMenu(element.children) : []
            // eslint-disable-next-line no-underscore-dangle
            const key = String(element.__fullPath || element.path || '')
            // eslint-disable-next-line no-underscore-dangle
            const label = String(element.__name || element.name || '')
            const item: SideMenuItem = { key, label, icon: resolveElementIcon(element.icon) }
            if (children.length > 0) { item.children = children }
            out.push(item)
        })
        return out
    }

    /** 只保留 /admin 的直接子路由 */
    function collectAdminChildren(list: readonly MenuRouteRecord[]): MenuRouteRecord[] {
        const admin = (list || []).find((item) => item.path === '/admin')
        if (!admin) { return [] }
        if (Array.isArray(admin.children) && admin.children.length > 0) {
            return admin.children.slice()
        }
        return [admin]
    }

    const items = reactive(buildMenu(collectAdminChildren(router?.options?.routes || [])))

    /** 收集所有菜单 key（含子级），用于「最长前缀匹配」 */
    function collectKeys(list: SideMenuItem[], out: Set<string> = new Set()): Set<string> {
        list.forEach((item) => {
            out.add(item.key)
            if (item.children) { collectKeys(item.children, out) }
        })
        return out
    }

    /** 收集可展开的子菜单 key */
    function collectSubMenuKeys(list: SideMenuItem[], out: Set<string> = new Set()): Set<string> {
        list.forEach((item) => {
            if (item.children?.length) {
                out.add(item.key)
                collectSubMenuKeys(item.children, out)
            }
        })
        return out
    }

    /** 根据当前路由计算应选中 / 应展开的菜单 key */
    function calcMenuKeysByPath(path: string) {
        const keys = collectKeys(items)
        const subMenuKeys = collectSubMenuKeys(items)
        const normalizedPath = path === '/' ? path : path.replace(/\/+$/, '')
        let selectedKey = normalizedPath
        if (!keys.has(normalizedPath) && keys.size > 0) {
            const segments = normalizedPath.split('/').filter(Boolean)
            for (let i = segments.length - 1; i > 0; i--) {
                const candidate = '/' + segments.slice(0, i).join('/')
                if (keys.has(candidate)) { selectedKey = candidate; break }
            }
        }
        const opened = new Set<string>()
        if (subMenuKeys.has(selectedKey)) { opened.add(selectedKey) }
        const selectedSegments = selectedKey.split('/').filter(Boolean)
        let acc = ''
        for (let i = 0; i < selectedSegments.length - 1; i++) {
            acc += '/' + selectedSegments[i]
            if (subMenuKeys.has(acc)) { opened.add(acc) }
        }
        return { selected: [selectedKey], parents: Array.from(opened) }
    }

    const selectedKeys = ref<string[]>(['/'])
    const openKeys = ref<string[]>(['/'])

    function syncMenuByRoute(path: string) {
        const { selected, parents } = calcMenuKeysByPath(path)
        selectedKeys.value = selected
        if (collapsed()) {
            openKeys.value = []
            return
        }
        openKeys.value = parents
    }

    watch(() => route.path, (path) => syncMenuByRoute(path), { immediate: true })
    watch(collapsed, () => syncMenuByRoute(route.path))

    const activeKey = computed(() => String(selectedKeys.value[0] || ''))

    return { items, openKeys, activeKey }
}
