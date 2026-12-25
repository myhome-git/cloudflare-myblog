<template>
    <div class="tabs-container">
        <!-- 标签栏 -->
        <div
            class="tabs-bar"
            @dragover.prevent="onTabBarDragOver"
            @drop.prevent="onTabBarDrop"
        >
            <el-tabs
                v-model="tagsViewStore.activeTagPath"
                type="card"
                closable
                @tab-click="onTabClick"
                @tab-remove="onTabRemove"
            >
                <el-tab-pane
                    v-for="tag in tagsViewStore.visitedViewsFiltered"
                    :key="tag.path"
                    :name="tag.path"
                    :closable="!tag.meta?.fix"
                >
                    <template #label>
                        <el-dropdown trigger="contextmenu" @command="(cmd: string) => handleContextMenu(cmd, tag)">
                            <div
                                class="tabs-tab-span"
                                :draggable="!tag.meta?.fix"
                                :data-path="tag.path"
                                @contextmenu.prevent
                                @dragstart="onDragStart($event, tag.path, !!tag.meta?.fix)"
                                @dragend="onDragEnd"
                            >
                                {{ tag.title }}
                            </div>
                            <template #dropdown>
                                <el-dropdown-menu>
                                    <el-dropdown-item command="closeCurrent">
                                        关闭当前
                                    </el-dropdown-item>
                                    <el-dropdown-item command="closeOthers">
                                        关闭其它
                                    </el-dropdown-item>
                                    <el-dropdown-item command="closeAll">
                                        关闭所有
                                    </el-dropdown-item>
                                    <el-dropdown-item command="closeRight">
                                        关闭右侧
                                    </el-dropdown-item>
                                    <el-dropdown-item command="closeLeft">
                                        关闭左侧
                                    </el-dropdown-item>
                                    <el-dropdown-item command="refresh">
                                        刷新
                                    </el-dropdown-item>
                                </el-dropdown-menu>
                            </template>
                        </el-dropdown>
                    </template>
                </el-tab-pane>
            </el-tabs>
        </div>
        <!-- 路由视图（单实例，配合 KeepAlive 缓存） -->
        <div class="tabs-content">
            <RouterView v-slot="{ Component, route: viewRoute }">
                <!-- 每个 tab 页面自动套一层 CardShell，CardShell 必须在 KeepAlive 外层，避免影响页面缓存；
                     页面内组件可通过 usePageCardShell 动态控制本层 CardShell -->
                <CardShell class="tab-page-shell" margin="small">
                    <KeepAlive :include="tagsViewStore.cacheNames">
                        <component :is="Component" :key="tagsViewStore.getRefreshKey(viewRoute.path)" />
                    </KeepAlive>
                </CardShell>
            </RouterView>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { watch, onMounted } from 'vue';
import { RouterView, useRouter, useRoute } from 'vue-router'
import { useTagsViewStore, type TagView } from '@/stores/tagsView'
import CardShell from '@/components/CardShell/src/index.vue'
import useTabDrag from './useTabDrag'

const router = useRouter()
const route = useRoute()
const tagsViewStore = useTagsViewStore()

// 拖拽排序（状态与 dataTransfer 细节收在组合式函数里）
const { onDragStart, onTabBarDragOver, onTabBarDrop, onDragEnd } =
    useTabDrag(tagsViewStore.moveTag)

/**
 * 检查路由路径是否在 router 中注册（有权限访问）
 * 避免因权限变更导致已保存的标签页切换时出现 404
 */
function isRouteRegistered(path: string): boolean {
    const resolved = router.resolve(path)
    return resolved.matched.length > 0 && resolved.matched.every(r => r.name !== 'NotFound')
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

/** el-tabs 的 tab-click 回调：pane.paneName 即标签的 path */
function onTabClick(pane: any) {
    switchTag(String(pane?.paneName ?? ''))
}

/** el-tabs 的 tab-remove 回调 */
function onTabRemove(name: string | number) {
    const tag = tagsViewStore.visitedViewsFiltered.find(t => t.path === name) as TagView | undefined
    if (tag) {
        closeTag(tag)
    }
}

/** 关闭标签后统一处理跳转：返回路径则跳转，null 表示无需跳转 */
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

<style scoped src="./tabs.css"></style>
