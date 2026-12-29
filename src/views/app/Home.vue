<template>
    <div class="app-win front-win">
        <AppHeader />
        <div ref="mainRef" class="front-main">
            <div class="front-shell">
                <main class="front-content">
                    <RouterView />
                </main>
                <aside class="front-side">
                    <AppSidebar />
                </aside>
            </div>
            <AppFooter />
        </div>
    </div>
</template>

<script lang="ts" setup>
import { ref, watch, nextTick } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppHeader from './components/AppHeader.vue'
import AppSidebar from './components/AppSidebar.vue'
import AppFooter from './components/AppFooter.vue'
import { useStyle } from '@/hooks/useStyle'
import themeCss from '@/views/admin/layout/layout-theme.css?raw'

/** 注入全站明暗主题变量（与后台共用同一套 --app-* 语义色） */
useStyle(themeCss, 'front-layout-theme', true)

const mainRef = ref<HTMLElement | null>(null)
const route = useRoute()

// 前台滚动发生在 .front-main 内，路由切换（如从热门文章/列表进入文章详情）时回到顶部
async function scrollMainToTop() {
    await nextTick()
    if (mainRef.value) {
        mainRef.value.scrollTop = 0
    }
    window.scrollTo({ top: 0 })
}

watch(() => route.fullPath, scrollMainToTop, { flush: 'post' })
</script>

<style scoped>
.front-win {
    overflow: hidden;
}

.front-main {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    background: var(--app-content-bg, var(--app-surface));
}

.front-shell {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 300px;
    gap: 16px;
    max-width: 1200px;
    margin: 0 auto;
    padding: 16px;
    align-items: start;
}

.front-content {
    min-width: 0;
}

.front-side {
    position: sticky;
    top: 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
}

@media (max-width: 991px) {
    .front-shell {
        grid-template-columns: minmax(0, 1fr);
    }

    .front-side {
        position: static;
    }
}
</style>

<style>
/* 全屏阅读时正文层要高于页头（.front-header z-index:30），
   否则 markdown 全屏浮层被限制在 .front-main 的层叠上下文里，顶部工具栏会被页头遮住 */
.front-main:has(.markdown-container.is-focus) {
    z-index: 31;
}
</style>
