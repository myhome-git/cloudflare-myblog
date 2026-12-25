<template>
    <div class="app-win">
        <el-container class="layout-root">
            <Sider v-model:collapsed="collapsed"></Sider>
            <el-container direction="vertical">
                <el-header class="app-header" height="50px">
                    <span class="header-left">
                        <el-icon class="trigger" @click="collapsed = !collapsed">
                            <Expand v-if="collapsed" />
                            <Fold v-else />
                        </el-icon>
                        <PageHeader />
                    </span>
                    <NavigationMenu></NavigationMenu>
                </el-header>
                <el-main class="app-main">
                    <div class="view-container-box">
                        <div class="view-container">
                            <Tabs></Tabs>
                        </div>
                    </div>
                </el-main>
                <AppFooter />
            </el-container>
        </el-container>
    </div>
</template>
<script lang="ts" setup>
import { onMounted, nextTick, onUnmounted } from 'vue';
import { Expand, Fold } from '@element-plus/icons-vue';
import Sider from "./sider/Index.vue";
import PageHeader from "./pageHeader/PageHeader.vue";
import NavigationMenu from "./navigationMenu/NavigationMenu.vue";
import Tabs from './tabs/Index.vue'
import AppFooter from './AppFooter.vue'
import { useStyle } from '@/hooks/useStyle.ts'
import useStorage from '@/hooks/useStorage'
import themeCss from './layout-theme.css?raw'

// 动态注入主题样式：immediate=true 在 setup 阶段立即注入，
// 确保子组件（如 sider）渲染时 --appwin--* CSS 变量已存在，避免黑色边框闪屏
useStyle(themeCss, 'admin-layout-theme', true)

/**
 * 侧边栏折叠状态（持久化）
 */
const SIDEBAR_COLLAPSED_KEY = 'admin-sidebar-collapsed'
const storage = useStorage()

/** 读取初始值：只有明确存过 'true' 才认为是收起态 */
function loadCollapsed(): boolean {
    return storage.getValue(SIDEBAR_COLLAPSED_KEY) === 'true'
}

const collapsed = ref(loadCollapsed());

// 折叠状态变化时写回 localStorage
watch(collapsed, (value) => {
    storage.setValue(SIDEBAR_COLLAPSED_KEY, value ? 'true' : 'false')
})

// 挂载事件
onMounted(async () => {
    await nextTick(() => {

    });
});

onUnmounted(() => {

});
</script>
<style scoped>
.layout-root {
    height: 100vh;
}

.app-header {
    padding: 0 14px;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    background: var(--app-header);
    border-bottom: 1px solid rgba(var(--appwin--border-color-rgb), var(--appwin--border-color-opacity));
}

.app-main {
    position: relative;
    padding: 0;
    overflow: hidden;
    background-color: var(--app-content-bg, var(--app-surface));
}

.view-container-box {
    position: absolute;
    inset: 0;
    overflow: hidden;
    display: grid;
    grid-template-rows: 1fr;
    grid-template-columns: 1fr;
    background-color: var(--app-content-bg, var(--app-surface));
}

.view-container {
    overflow: hidden;
    position: relative;
    display: grid;
    grid-template-rows: 1fr;
    grid-template-columns: 1fr;
}

.trigger {
    font-size: 18px;
    cursor: pointer;
    transition: color 0.3s;
}

.trigger:hover {
    color: var(--app-primary);
}

.header-left {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    overflow: hidden;
}

.header-left :deep(.el-breadcrumb) {
    white-space: nowrap;
}

.header-left :deep(.el-breadcrumb__inner),
.header-left :deep(.el-breadcrumb__separator) {
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
}
</style>
