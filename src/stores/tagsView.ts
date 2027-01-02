import { defineStore } from 'pinia'
import { ref, computed, watch, nextTick } from 'vue'
import type { RouteLocationNormalized, LocationQuery, RouteParams, RouteMeta } from 'vue-router'
import router from '@/router'
import useStorage from '@/hooks/useStorage'

// 标签页接口定义
export interface TagView extends Partial<RouteLocationNormalized> {
  title?: string
  name?: string
  path: string
  fullPath?: string
  query?: LocationQuery
  params?: RouteParams
  meta?: RouteMeta
}

/** 从路由表中查找第一个 fix 标签页 */
function getDefaultFixTag(): TagView {
    const routes = router.getRoutes()
    const fixRoute = routes.find(r => r.meta?.fix)
    return {
        path: fixRoute!.path,
        title: (fixRoute?.meta?.title as string) || '首页',
        meta: { ...fixRoute!.meta, fix: true }
    }
}

/** localStorage 存储键名 */
const STORAGE_KEY = 'admin-tags-view'
const ACTIVE_TAG_KEY = 'admin-active-tag-path'

/** useStorage 实例（操作 localStorage） */
const storage = useStorage()

/** 标准化路径：移除末尾的斜杠 */
function normalizePath(path: string): string {
    return path.replace(/\/+$/, '')
}

/** 从 localStorage 加载激活的标签路径 */
function loadActiveTagPath(): string {
    try {
        const saved = storage.getValue(ACTIVE_TAG_KEY)
        return saved ? normalizePath(saved) : getDefaultFixTag().path
    } catch {
        return getDefaultFixTag().path
    }
}

/** 确保首页 fix 标签存在，并清理旧版本遗留的其他 fix 标签（如 /admin/welcome） */
function ensureFixTag(tags: TagView[]): TagView[] {
    const defaultFixTag = getDefaultFixTag()
    // 移除同路径标签与已失效的旧 fix 标签，统一用当前路由的 fix 标签重建
    const filtered = tags.filter(tag => tag.path !== defaultFixTag.path && !tag.meta?.fix)
    return [defaultFixTag, ...filtered]
}

/** 校验激活路径仍存在于标签列表中，否则回退到首页 */
function resolveActiveTagPath(tags: TagView[]): string {
    const saved = loadActiveTagPath()
    if (tags.some(tag => tag.path === saved)) {
        return saved
    }
    return tags.find(tag => tag.meta?.fix)?.path || getDefaultFixTag().path
}

/** 根据路由路径生成 KeepAlive 组件缓存名（需与 router/baseRouterBuild.ts 保持一致） */
function getCacheName(path: string): string {
    let name = path.replace(/[^a-zA-Z0-9]/g, '_')
    if (name.startsWith('_')) {name = name.substring(1)}
    return 'R_' + name
}

// ========== 激活顺序栈纯函数（模块作用域，不依赖 store 状态） ==========

/** 批量从激活顺序栈中移除路径 */
function removeFromActiveOrderStack(stack: string[], paths: string[]) {
    for (const path of paths) {
        const index = stack.indexOf(path)
        if (index > -1) {
            stack.splice(index, 1)
        }
    }
}

/** 用户点击 tab 切换时记录激活顺序：先将自身从栈中移除，再追加到末尾（置为最近使用） */
function recordActiveOrderStack(stack: string[], path: string) {
    const normalized = normalizePath(path)
    removeFromActiveOrderStack(stack, [normalized])
    stack.push(normalized)
}

/** 关闭激活标签后的回退目标：取栈尾（最近点过的仍打开标签），栈空时返回兜底路径 */
function getLastActivePathFromStack(stack: string[], fallback: string): string {
    const last = stack[stack.length - 1]
    return last ?? fallback
}

export const useTagsViewStore = defineStore('tagsView', () => {
    // ========== 状态 ==========
    /** 当前打开的标签页列表（从 localStorage 恢复，确保首页始终存在） */
    const visitedViews = ref<TagView[]>(ensureFixTag(loadVisitedViews()))
    /** 当前激活的标签页路径（旧数据中已失效的路径回退到首页） */
    const activeTagPath = ref<string>(resolveActiveTagPath(visitedViews.value))
    /** 刷新计数器 + 激活顺序栈（后者：最近点击的标签顺序，MRU，仅用户点击 tab 时记录，不持久化，F5 后为空靠点击重新积累） */
    const refreshCountMap = ref<Record<string, number>>({}), activeOrder = ref<string[]>([])
    /** 刷新时临时排除的组件缓存名，用于让 KeepAlive 清掉该标签旧 key 的缓存实例 */
    const refreshExcludeNames = ref<string[]>([])

    // ========== 计算属性 ==========
    /** 获取已访问的标签页列表（不含隐藏路由） */
    const visitedViewsFiltered = computed(() => {
        return visitedViews.value.filter(tag => !tag.meta?.hidden)
    })

    /** 当前激活的标签页对象 */
    const currentTag = computed(() => {
        return visitedViews.value.find(tag => tag.path === activeTagPath.value)
    })

    /** 计算需要缓存的组件名称列表 */
    const cacheNames = computed(() => {
        return visitedViewsFiltered.value
            .map(tag => getCacheName(tag.path))
            .filter(name => !refreshExcludeNames.value.includes(name))
    })

    // ========== 持久化 ==========

    /** 从 localStorage 加载标签页列表（自动去重，按 path 取最后出现的） */
    function loadVisitedViews(): TagView[] {
        try {
            const saved = storage.getValue(STORAGE_KEY)
            if (saved) {
                const parsed: TagView[] = JSON.parse(saved)
                return deduplicateByPath(parsed)
            }
        } catch (e) {
            console.warn('Failed to load tags from localStorage:', e)
        }
        return []
    }

    /** 按 path 去重，保留最后出现的 */
    function deduplicateByPath(tags: TagView[]): TagView[] {
        const map = new Map<string, TagView>()
        for (const tag of tags) {
            map.set(normalizePath(tag.path), { ...tag, path: normalizePath(tag.path) })
        }
        return Array.from(map.values())
    }

    /** 获取第一个 fix 标签的路径（用于兜底导航） */
    function getFirstFixTagPath(): string {
        const fixTag = visitedViews.value.find(t => t.meta?.fix)
        return fixTag?.path || getDefaultFixTag().path
    }

    /** 保存标签页列表到 localStorage */
    function saveVisitedViews() {
        try {
            const toSave = visitedViews.value.map(tag => ({
                path: tag.path,
                fullPath: tag.fullPath,
                title: tag.title,
                name: tag.name,
                query: tag.query,
                meta: tag.meta
            }))
            storage.setValue(STORAGE_KEY, JSON.stringify(toSave))
        } catch (e) {
            console.warn('Failed to save tags to localStorage:', e)
        }
    }

    /** 保存激活的标签路径到 localStorage */
    function saveActiveTagPath() {
        try {
            storage.setValue(ACTIVE_TAG_KEY, activeTagPath.value)
        } catch (e) {
            console.warn('Failed to save active tag path:', e)
        }
    }

    // 监听标签页变化，自动保存
    watch(
        visitedViews,
        () => { saveVisitedViews() },
        { deep: true }
    )

    watch(
        activeTagPath,
        () => { saveActiveTagPath() }
    )

    // ========== 操作方法 ==========

    /**
     * 添加标签页
     */
    function addVisitedView(view: TagView) {
        // 统一标准化路径，避免末尾斜杠导致重复
        view.path = normalizePath(view.path)
        if (view.fullPath) {view.fullPath = normalizePath(view.fullPath)}
        if (visitedViews.value.some(tag => tag.path === view.path)) {
            return
        }
        visitedViews.value.push({
            ...view,
            title: view.title || (view.meta?.title as string) || view.name || '未命名'
        })
    }

    /**
     * 设置当前激活的标签页路径
     */
    function setActiveTag(path: string) {
        activeTagPath.value = normalizePath(path)
        recordActiveOrder(path)
    }

    // ========== 激活顺序栈（MRU，仅用户点击 tab 时记录） ==========

    /**
     * 用户点击 tab 切换时记录激活顺序（导出给 Index.vue 在 switchTag 中调用）
     */
    function recordActiveOrder(path: string) {
        recordActiveOrderStack(activeOrder.value, path)
    }

    /**
     * 关闭标签页（统一入口，首页不可关闭）
     * 统一处理：从 visitedViews 移除 + 从激活顺序栈移除；
     * 若关闭的是当前激活标签，则回退到栈尾并返回该路径（由调用方决定导航），否则返回 null 不跳转
     * 参数只需 path 与 meta（避免 vue-router 深层类型版本差异导致 TagView 传递报错）
     */
    function closeTags(tags: Array<Pick<TagView, 'path' | 'meta'>>): string | null {
        // 首页（fix）不允许关闭
        const list = tags.filter(tag => !tag.meta?.fix)
        if (list.length === 0) {
            return null
        }
        const paths = list.map(tag => tag.path)

        visitedViews.value = visitedViews.value.filter(tag => !paths.includes(tag.path))
        // 激活与未激活的标签都从激活顺序栈中移除
        removeFromActiveOrderStack(activeOrder.value, paths)

        // 非激活标签：仅移除，不触发跳转
        if (!paths.includes(activeTagPath.value)) {
            return null
        }
        // 激活标签：先删除自身，再取栈尾（最近点过的仍打开标签）作为回退目标
        const target = getLastActivePathFromStack(activeOrder.value, getFirstFixTagPath())
        setActiveTag(target)
        return target
    }

    /**
     * 按路径移除标签页（首页不可移除）
     */
    function removeTagByPath(path: string): string | null {
        const tag = visitedViews.value.find(t => t.path === path)
        return tag ? closeTags([tag]) : null
    }

    /**
     * 关闭当前标签页
     */
    function closeCurrentTag(): string | null {
        if (currentTag.value) {
            return closeTags([currentTag.value as TagView])
        }
        return null
    }

    /**
     * 关闭其他标签页（首页永远不会被关闭）
     * @param keepTag - 要保留的标签页，默认使用当前激活的标签页
     */
    function closeOtherTags(keepTag?: TagView): string | null {
        const keepPath = keepTag ? keepTag.path : activeTagPath.value
        const toClose = visitedViews.value.filter(tag => tag.path !== keepPath)
        return closeTags(toClose)
    }

    /**
     * 关闭所有标签页（保留首页）
     */
    function closeAllTags(): string | null {
        return closeTags(visitedViews.value)
    }

    /**
     * 关闭右侧标签页（首页不会受影响）
     */
    function closeRightTags(tag: TagView): string | null {
        const index = visitedViews.value.findIndex(t => t.path === tag.path)
        if (index === -1) {
            return null
        }
        return closeTags(visitedViews.value.slice(index + 1))
    }

    /**
     * 关闭左侧标签页（首页永远不会被关闭）
     */
    function closeLeftTags(tag: TagView): string | null {
        const index = visitedViews.value.findIndex(t => t.path === tag.path)
        if (index === -1) {
            return null
        }
        return closeTags(visitedViews.value.slice(0, index))
    }

    /**
     * 刷新标签页（递增该标签页的刷新计数器，通过改变 :key 强制 Vue 销毁重建组件）
     *
     * 先临时把组件名从 KeepAlive include 中移除，让旧 key 的缓存实例被清理，
     * 下一个 tick 再更新 key 并恢复 include，避免刷新产生的旧实例长期留在缓存中。
     */
    function refreshTag(tag: TagView) {
        const path = tag.path
        const name = getCacheName(path)
        if (!refreshExcludeNames.value.includes(name)) {
            refreshExcludeNames.value = [...refreshExcludeNames.value, name]
        }
        nextTick(() => {
            refreshCountMap.value = {
                ...refreshCountMap.value,
                [path]: (refreshCountMap.value[path] || 0) + 1
            }
            refreshExcludeNames.value = refreshExcludeNames.value.filter(item => item !== name)
        })
    }

    /**
     * 获取指定路径的刷新 key（用于组件 :key 绑定）
     */
    function getRefreshKey(path: string): string {
        return path + '-r' + (refreshCountMap.value[path] || 0)
    }

    /**
     * 拖拽移动标签页位置（首页不可移动）
     */
    function moveTag(fromPath: string, toPath: string) {
        // fix 标签不可拖动
        const fromTag = visitedViews.value.find(t => t.path === fromPath)
        if (fromTag?.meta?.fix) {return}
        // 目标位置是 fix 标签，不允许把 fix 标签挤走
        const toTag = visitedViews.value.find(t => t.path === toPath)
        if (toTag?.meta?.fix) {return}

        const fromIndex = visitedViews.value.findIndex(t => t.path === fromPath)
        const toIndex = visitedViews.value.findIndex(t => t.path === toPath)
        if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {return}

        const [moved] = visitedViews.value.splice(fromIndex, 1)
        // splice 后重新计算目标索引
        const newToIndex = visitedViews.value.findIndex(t => t.path === toPath)
        // 向右拖拽（fromIndex < toIndex）：插入到目标后面；向左拖拽：插入到目标前面
        const insertIndex = fromIndex < toIndex ? newToIndex + 1 : newToIndex
        visitedViews.value.splice(insertIndex, 0, moved)
    }

    return {
        visitedViews,
        activeTagPath,
        refreshCountMap,
        visitedViewsFiltered,
        currentTag,
        cacheNames,
        addVisitedView,
        setActiveTag,
        recordActiveOrder,
        removeTagByPath,
        getFirstFixTagPath,
        closeTags,
        closeCurrentTag,
        closeOtherTags,
        closeAllTags,
        closeRightTags,
        closeLeftTags,
        refreshTag,
        getRefreshKey,
        moveTag
    }
})