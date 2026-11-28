<template>
    <div class="app-win">
        <a-layout style="height: 100vh;">
            <Sider v-model:collapsed="collapsed"></Sider>
            <a-layout>
                <a-layout-header>
                    <span class="header-left">
                        <menu-unfold-outlined
                            v-if="collapsed"
                            class="trigger"
                            @click="collapsed = !collapsed"
                        />
                        <menu-fold-outlined v-else class="trigger" @click="collapsed = !collapsed" />
                        <PageHeader />
                    </span>
                    <NavigationMenu></NavigationMenu>
                </a-layout-header>
                <a-layout-content style="margin: 0px;position: relative;">
                    <div class="view-container-box" :style="{ padding: '0px' }">
                        <div class="view-container" :style="{ minHeight: '360px' }">
                            <Tabs></Tabs>
                        </div>
                    </div>
                </a-layout-content>
                <a-layout-footer class="app-footer">
                    <div class="footer-inner">
                        <span class="footer-brand">
                            <span class="footer-mark" aria-hidden="true"></span>
                            <span class="footer-name">{{ appName }}</span>
                            <span class="footer-divider" aria-hidden="true">|</span>
                            <span class="footer-copy">© {{ currentYear }} All rights reserved.</span>
                        </span>
                        <span class="footer-links">
                            <a class="footer-link" href="mailto:admin@myhome.top">
                                admin@myhome.top
                            </a>
                            <span class="footer-sep" aria-hidden="true">·</span>
                            <span class="footer-version">v{{ appVersion }}</span>
                        </span>
                    </div>
                </a-layout-footer>
            </a-layout>
        </a-layout>
    </div>
</template>
<script lang="ts" setup>
import { onMounted, nextTick, onUnmounted } from 'vue';
import { MenuUnfoldOutlined, MenuFoldOutlined } from '@ant-design/icons-vue';
import Sider from "./sider/Index.vue";
import PageHeader from "./pageHeader/PageHeader.vue";
import NavigationMenu from "./navigationMenu/NavigationMenu.vue";
import Tabs from './tabs/Index.vue'
import { useStyle } from '@/hooks/useStyle.ts'
import useStorage from '@/hooks/useStorage'
import themeCss from './layout-theme.css?raw'

// 动态注入主题样式：immediate=true 在 setup 阶段立即注入，
// 确保子组件（如 sider）渲染时 --appwin--* CSS 变量已存在，避免黑色边框闪屏
useStyle(themeCss, 'admin-layout-theme', true)

/**
 * 底栏展示信息
 *
 * SYSTEM_NAME 由 .env.* 经构建期替换注入，与侧边栏 Logo 使用同一个来源，
 * 避免两处名称不一致；包一层 String() 兜底，未配置时不会渲染出 "undefined"。
 */
const appName = String(process.env.SYSTEM_NAME || 'MyBlog')

/** 构建版本号：读取 VITE_APP_VERSION，未配置时回退到与 package.json 一致的默认值。 */
const appVersion = String(import.meta.env.VITE_APP_VERSION || '0.0.1')

/** 版权年份取当前年，避免手写年份过期 */
const currentYear = new Date().getFullYear()

/**
 * 侧边栏折叠状态（持久化）
 *
 * 原先只是一个内存 ref，刷新（F5）后回到默认的展开态，
 * 用户每次刷新都要重新收起，体验割裂。
 * 这里从 localStorage 恢复初始值，并在变化时写回 ——
 * 存储读写统一走项目既有的 useStorage。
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
    // 使用 $nextTick 确保 DOM 已经渲染完成
    await nextTick(() => {
        
    });
});

onUnmounted(() => {
    
});
</script>
<style scoped>
.ant-layout,
.ant-menu-light,
.ant-layout .ant-menu-light,
.ant-layout .ant-layout-header,
.ant-layout .ant-layout-footer{
  background: transparent;
}
/* 侧栏单独给底色（--app-sidebar 为纯白），而不是透明 ——
   透明会透出 .app-win 的 --app-bg（#f8fafc 淡青灰），
   与「纯白侧栏 + 淡灰内容区」的层次不符。 */
.ant-layout .ant-layout-sider,
.ant-layout .ant-layout-sider-light{
  background-color: var(--app-sidebar);
}
.ant-layout-header{
    padding: 0px 14px;
    display: grid; 
    grid-template-columns: 1fr auto; 
    align-items: center;
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: rgba(var(--appwin--border-color-rgb), var(--appwin--border-color-opacity));
}
.ant-layout .ant-layout-header{
  height: 60px;
  line-height: 60px;
}
.ant-layout .ant-layout-footer{
    position: relative;
}
.ant-layout .ant-layout-footer::before{
    content: '';
    display: block;
    position: absolute;
    left: 0;
    top: -1px;
    width: 100%;
    border-top-width: 1px;
    border-top-style: solid;
    border-top-color: rgba(var(--appwin--border-color-rgb), var(--appwin--border-color-opacity));
}

/* ==================== 底栏 ====================
   左右分栏：左侧品牌 + 版权，右侧联系方式 + 版本号。
   字号小、层级低，不抢内容区的注意力；颜色全部走主题变量，
   明暗切换时与整体保持一致。
   高度压到 32px：底栏只是附属信息，占用越少越好。
   antd 默认 footer 上下各 24px padding，这里一并覆盖掉。 */
.app-footer {
    flex-shrink: 0;
    height: 32px;
    padding: 0 18px;
    background: var(--app-surface);
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    font-size: 12px;
    line-height: 32px;
}

.footer-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-width: 0;
    height: 100%;
}

.footer-brand,
.footer-links {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    white-space: nowrap;
}

/* 品牌小方块：用主色做一点视觉锚点，成本极低但不至于像纯文字 */
.footer-mark {
    width: 8px;
    height: 8px;
    border-radius: 2px;
    background: var(--app-primary);
    flex-shrink: 0;
}

.footer-name {
    overflow: hidden;
    color: var(--app-text);
    font-weight: 600;
    text-overflow: ellipsis;
}

.footer-divider {
    color: var(--app-border);
}

.footer-copy,
.footer-sep {
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
}

.footer-link {
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    transition: color 0.2s;
}

.footer-link:hover {
    color: var(--app-primary);
}

.footer-version {
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    font-variant-numeric: tabular-nums;
}

/* 窄屏：两侧内容可能挤在一起，允许版权段隐藏，仅保留品牌与联系 */
@media (max-width: 768px) {
    .app-footer {
        padding: 0 12px;
    }

    .footer-copy,
    .footer-divider {
        display: none;
    }
}

.view-container-box {
    position: absolute;
    width: 100%;
    height: calc(100% - 1px);
    overflow: hidden;
    display: grid;
    grid-template-rows: 1fr;
    grid-template-columns: 1fr;
    /* 内容区底色跟随主题：原先硬编码 #fff，深色模式下会留一大块白 */
    background-color: var(--app-surface);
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
    color: #1890ff;
}
.header-left {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    overflow: hidden;
}
.header-left :deep(.ant-page-header) {
    padding: 0;
    border: none;
}
.header-left :deep(.ant-page-header .ant-breadcrumb) {
    white-space: nowrap;
}
/* 面包屑统一为次要文字色。
   antd 默认会把【最后一项】显示为深色（表示"当前所在页"），
   与前面的灰色项形成对比；按需求让末尾也保持灰色，整体更统一。
   （同时覆盖 hover，避免鼠标划过时又变深） */
.header-left :deep(.ant-breadcrumb),
.header-left :deep(.ant-breadcrumb a),
.header-left :deep(.ant-breadcrumb-link),
.header-left :deep(.ant-breadcrumb > span:last-child),
.header-left :deep(.ant-breadcrumb-separator) {
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
}
.header-left :deep(.ant-breadcrumb a:hover),
.header-left :deep(.ant-breadcrumb-link:hover) {
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
}
</style>
