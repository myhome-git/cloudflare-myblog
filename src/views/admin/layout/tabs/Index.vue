<template>
    <div class="tabs-container">
        <!-- 标签栏 -->
        <div
            class="tabs-bar"
            @dragover.prevent="onTabBarDragOver"
            @drop.prevent="onTabBarDrop"
        >
            <a-tabs
                v-model:active-key="tagsViewStore.activeTagPath"
                type="editable-card"
                hide-add
                :tab-bar-style="{ margin: 0 }"
                @tab-click="switchTag"
                @edit="handleEdit"
            >
                <a-tab-pane
                    v-for="tag in tagsViewStore.visitedViewsFiltered"
                    :key="tag.path"
                    :closable="!tag.meta?.fix"
                >
                    <template #tab>
                        <a-dropdown :trigger="['contextmenu']">
                            <div
                                class="tabs-tab-span"
                                :draggable="!tag.meta?.fix"
                                :data-path="tag.path"
                                @contextmenu.prevent
                                @dragstart="onDragStart($event, tag.path)"
                                @dragend="onDragEnd"
                            >
                                {{ tag.title }}
                            </div>
                            <template #overlay>
                                <a-menu @click="(info: any) => handleContextMenu(info.key as string, tag)">
                                    <a-menu-item key="closeCurrent">
                                        关闭当前
                                    </a-menu-item>
                                    <a-menu-item key="closeOthers">
                                        关闭其它
                                    </a-menu-item>
                                    <a-menu-item key="closeAll">
                                        关闭所有
                                    </a-menu-item>
                                    <a-menu-item key="closeRight">
                                        关闭右侧
                                    </a-menu-item>
                                    <a-menu-item key="closeLeft">
                                        关闭左侧
                                    </a-menu-item>
                                    <a-menu-item key="refresh">
                                        刷新
                                    </a-menu-item>
                                </a-menu>
                            </template>
                        </a-dropdown>
                    </template>
                </a-tab-pane>
            </a-tabs>
        </div>
        <!-- 路由视图（单实例，配合 KeepAlive 缓存） -->
        <div class="tabs-content">
            <RouterView v-slot="{ Component, route: viewRoute }">
                <KeepAlive :include="tagsViewStore.cacheNames">
                    <component :is="Component" :key="tagsViewStore.getRefreshKey(viewRoute.path)" />
                </KeepAlive>
            </RouterView>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { ref, watch, onMounted } from 'vue';
import { RouterView, useRouter, useRoute } from 'vue-router'
import { useTagsViewStore, type TagView } from '@/stores/tagsView'

const router = useRouter()
const route = useRoute()
const tagsViewStore = useTagsViewStore()

// 拖拽状态
const dragFromPath = ref<string | null>(null)
const dragOverPath = ref<string | null>(null)

/**
 * 检查路由路径是否在 router 中注册（有权限访问）
 * 避免因权限变更导致已保存的标签页切换时出现 404
 */
function isRouteRegistered(path: string): boolean {
    const resolved = router.resolve(path)
    // 未匹配到任何路由，或者只匹配到 catch-all 路由（NotFound），视为无效
    if (resolved.matched.length === 0 || resolved.matched.every(r => r.name === 'NotFound')) {
        return false
    }
    // 纯重定向路由（如 /admin/systemconfig/files → ?tab=files）不是可停留的页面：
    // 标签点进去会立刻跳到别处，留着只会多出一个永远激活不了的重复标签
    const last = resolved.matched[resolved.matched.length - 1]
    return !last.redirect
}

/** 拖拽开始 */
function onDragStart(event: DragEvent, path: string) {
    const tag = tagsViewStore.visitedViews.find(t => t.path === path)
    if (tag?.meta?.fix) {
        event.preventDefault()
        return
    }
    dragFromPath.value = path
    if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', path)
    }
}

/** 拖拽经过（使用事件委托，覆盖整个标签栏包括关闭按钮区域） */
function onTabBarDragOver(event: DragEvent) {
    if (!dragFromPath.value) return
    const tabEl = (event.target as HTMLElement).closest('.ant-tabs-tab')
    if (!tabEl) return
    const tabSpan = tabEl.querySelector<HTMLElement>('.tabs-tab-span')
    if (!tabSpan) return
    const path = tabSpan.dataset.path
    if (!path) return

    dragOverPath.value = path

    if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move'
    }
}

/** 拖拽放下（使用事件委托） */
function onTabBarDrop() {
    if (!dragFromPath.value || !dragOverPath.value) return
    if (dragFromPath.value === dragOverPath.value) {
        dragFromPath.value = null
        dragOverPath.value = null
        return
    }
    tagsViewStore.moveTag(dragFromPath.value, dragOverPath.value)
    dragFromPath.value = null
    dragOverPath.value = null
}

/** 拖拽结束 */
function onDragEnd() {
    dragFromPath.value = null
    dragOverPath.value = null
}

/**
 * 清理无效标签页：从 sessionStorage 恢复的标签中，过滤掉已无权限访问的路由
 */
function cleanInvalidTags() {
    const invalidPaths: string[] = []
    for (const tag of tagsViewStore.visitedViews) {
        if (!tag.meta?.fix && !isRouteRegistered(tag.path)) {
            invalidPaths.push(tag.path)
        }
    }
    for (const path of invalidPaths) {
        tagsViewStore.removeTagByPath(path)
    }
    // 如果当前激活的标签被清理了，跳转到首页
    if (invalidPaths.includes(tagsViewStore.activeTagPath)) {
        router.replace(tagsViewStore.getFirstFixTagPath())
    }
}

// 组件挂载时，清理 sessionStorage 恢复的无效标签页
onMounted(() => {
    cleanInvalidTags()
})

// 监听路由变化，自动添加标签页
watch(
    () => route.path,
    (newPath) => {
        if (newPath.startsWith('/admin/')) {
            const tag: TagView = {
                path: route.path,
                fullPath: route.fullPath,
                query: route.query,
                params: route.params,
                meta: route.meta,
                title: (route.meta?.title as string) || (route.name as string) || '未命名'
            }
            tagsViewStore.addVisitedView(tag)
            tagsViewStore.setActiveTag(route.path)
        }
    },
    { immediate: true }
)

// 切换标签页
function switchTag(key: string) {
    if (key === route.path) return
    router.push(key)
}

// 处理标签编辑（关闭）
function handleEdit(key: string | number, action: 'add' | 'remove') {
    if (action === 'remove') {
        const tag = tagsViewStore.visitedViewsFiltered.find(t => t.path === key) as TagView | undefined
        if (tag) {
            closeTag(tag)
        }
    }
}

/** 关闭标签后统一处理跳转：返回路径则跳转（不再依赖浏览器历史），null 表示无需跳转 */
function handleCloseResult(redirectPath: string | null) {
    if (redirectPath) {
        router.push(redirectPath)
    }
}

// 关闭标签页（激活标签时由 closeTags 按最近点击顺序返回回退目标）
function closeTag(tag: TagView) {
    handleCloseResult(tagsViewStore.closeTags([tag]))
}

// ========== 右键菜单处理 ==========
function handleContextMenu(key: string, tag: any) {
    switch (key) {
        case 'closeCurrent':
            closeTag(tag)
            break
        case 'closeOthers':
            handleCloseResult(tagsViewStore.closeOtherTags(tag))
            break
        case 'closeAll':
            handleCloseResult(tagsViewStore.closeAllTags())
            break
        case 'closeRight':
            handleCloseResult(tagsViewStore.closeRightTags(tag))
            break
        case 'closeLeft':
            handleCloseResult(tagsViewStore.closeLeftTags(tag))
            break
        case 'refresh':
            tagsViewStore.refreshTag(tag)
            break
    }
}
</script>

<style scoped>
.tabs-container {
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

/* ==================== 标签页样式 ====================
   风格：经典的「浏览器标签页」——
     未选中：浅灰底 + 中性描边，视觉上"退后"
     选中  ：面板底色（白）+ 主色文字 + 顶部主色细线，并与下方内容区
             连成一体（盖住标签栏的底边），看起来像"当前所在的这一页"
   配色沿用主题变量，深色模式下同样成立。
   ================================================== */

.tabs-bar {
    flex-shrink: 0;
    /* 标签栏底边用系统默认边框色，与页面其它分隔线保持一致。
       （选中标签的强调由自身顶部主色线与主色文字表达，
         不需要整条主色分界线。） */
    border-bottom: 1px solid var(--app-border);
    background: var(--app-bg);
}

/* 让 tab 的 padding 由内部 div 控制，使整个 tab 区域都可右键点击 */
.tabs-bar :deep(.ant-tabs-tab) {
    padding: 0;
    /* 标签之间不留间隙，紧密排列 */
    margin: 0 !important;
    /* 边框全部交给 ::before 伪元素绘制，元素本身不设 border：
       · 伪元素是绝对定位，不参与盒模型，选中/未选中尺寸完全一致
       · 不受 antd 自身 border 样式影响，可少用 !important
       · 每个 tab 画自己的整框（inset:0 精确贴合），
         无需再靠"去掉某一条边"来处理相邻重叠 */
    border: none !important;
    border-radius: 0 !important;
    background: transparent !important;
    position: relative;
    transition: background 0.2s, color 0.2s;
}

/* 边框层：绝对定位铺满当前标签 */
.tabs-bar :deep(.ant-tabs-tab)::before {
    content: '';
    position: absolute;
    top: -1px;
    left: -1px;
    width: calc(100% + 1px);
    height: calc(100% + 1px);
    z-index: 0;
    pointer-events: none;          /* 不拦截点击/右键，交互仍落在 tab 上 */
    /* 未选中标签用系统默认边框色（--app-border，中性灰），
       与页面其它分隔线保持一致的观感；
       选中项另行用主色描边突出（见下）。 */
    border: 1px solid var(--app-border);
    /* 底边不画：标签栏自身有一条分界线，
       且选中项要与下方内容区相连，底边必须留空 */
    border-bottom: none;
}

/* 未选中：悬停时底色略提亮，给一点反馈 */
.tabs-bar :deep(.ant-tabs-tab:hover) {
    background: var(--app-active) !important;
}

/* 选中：面板底色 + 顶部主色线（其余边框仍是中性色） */
.tabs-bar :deep(.ant-tabs-tab.ant-tabs-tab-active) {
    background: var(--app-surface) !important;
    /* 抬层：盖住相邻标签的分隔线，边框更干净 */
    z-index: 1;
}
.tabs-bar :deep(.ant-tabs-tab.ant-tabs-tab-active)::before {
    /* 注意顺序：border-color 是简写，必须写在 border-top 之前，
       否则会把顶部那条主色线一起覆盖掉。 */
    border-top: 2px solid var(--app-primary);
    top: 0px;
}

/* 选中项的滑动下划线不需要（已用顶部主色线表达） */
.tabs-bar :deep(.ant-tabs-ink-bar) {
    display: none;
}

/* 移除 antd nav 自带的底部整条边框，避免与 .tabs-bar 的底边叠成双线 */
.tabs-bar :deep(.ant-tabs-nav) {
    margin-bottom: 0;
}
.tabs-bar :deep(.ant-tabs-nav::before) {
    border-bottom: none;
}

.tabs-content {
    flex: 1;
    overflow: auto;
}

.tabs-tab-span {
    user-select: none;
    align-items: center;
    display: flex;
    width: 100%;
    height: 100%;
    padding: 8px 12px;
    box-sizing: border-box;
    /* 未选中：次要文字色 */
    color: var(--app-text-dim);
}

/* 选中：主色文字（含内部的 span 与关闭图标） */
.tabs-bar :deep(.ant-tabs-tab-active) .tabs-tab-span,
.tabs-bar :deep(.ant-tabs-tab-active) .tabs-tab-span * {
    color: var(--app-primary);
}

/* 让选中标签"骑"在标签栏底边上，与下方内容区连成一体。
   做法：向下多占 1px，正好盖住 .tabs-bar 的 border-bottom，
   形成经典的"当前页签与内容区相连"的观感。 */
.tabs-bar :deep(.ant-tabs-tab-active) {
    margin-bottom: -1px;
    padding-bottom: 1px;
}

:deep(.ant-tabs .ant-tabs-tab-remove) {
    margin: 0px 4px 0px -4px;
    transition: color 0.2s, background-color 0.2s;
    /* 常态色跟随主题：antd 给的是 rgba(0,0,0,.45)，
       深色模式下是"黑字压深底"，几乎看不见 */
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
}

/* 关闭按钮悬停变红：关闭标签是破坏性操作，用危险色提示
   （沿用主题的 --app-danger，明暗下各取合适的档位） */
:deep(.ant-tabs .ant-tabs-tab-remove:hover) {
    color: var(--app-danger, #e5484d);
}
/* 选中态的关闭按钮被上面的 .tabs-tab-active * 规则设成了主色，
   这里提高特异性，保证悬停时仍显示危险色 */
:deep(.ant-tabs-tab-active) .ant-tabs-tab-remove {
    /* 选中态常态用主色（与选中文字协调），但悬停仍转危险色 */
    color: var(--app-primary, #0d9488);
}
:deep(.ant-tabs-tab-active) .ant-tabs-tab-remove:hover {
    color: var(--app-danger, #e5484d);
}
</style>
