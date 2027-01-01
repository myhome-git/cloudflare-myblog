<template>
    <el-footer class="app-footer" height="32px">
        <div class="footer-inner">
            <span class="footer-copy">© {{ currentYear }} All rights reserved.</span>
            <span class="footer-links">
                <span class="footer-label">联系方式：</span>
                <a class="footer-link" href="mailto:admin@myhome.top">
                    admin@myhome.top
                </a>
                <span class="footer-divider" aria-hidden="true"></span>
                <span class="footer-version">版本：v{{ appVersion }} · {{ buildVersion }}</span>
            </span>
        </div>
    </el-footer>
</template>
<script lang="ts" setup>
/**
 * 底栏
 *
 * 抽成独立组件的原因：Layout 主文件已接近 200 行代码上限，
 * 而底栏只是一块纯展示信息，与布局装配无关。
 */

/** 版本：读取 VITE_APP_VERSION，未配置时回退到与 package.json 一致的默认值。
    这里用 import.meta.env 而不是 process.env —— 前者由 Vite 原生提供，
    即使未配置某个键也只是一个 undefined 属性，不会在运行时报错。 */
const appVersion = String(import.meta.env.VITE_APP_VERSION || '0.0.1')

/** 版本号：构建内容哈希，与更新检测使用的版本一致 */
const buildVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : ''

/** 版权年份取当前年，避免手写年份过期 */
const currentYear = new Date().getFullYear()
</script>
<style scoped>
/* 底栏左右分栏：左侧品牌 + 版权，右侧联系方式 + 版本号。
   字号小、层级低，不抢内容区的注意力；颜色全部走主题变量，
   明暗切换时与整体保持一致。
   高度压到 32px：底栏只是附属信息，占用越少越好。 */
.app-footer {
    flex-shrink: 0;
    height: 32px;
    padding: 0 18px;
    border-top: 1px solid var(--app-border, #e5e7eb);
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

.footer-links {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    white-space: nowrap;
}

.footer-copy,
.footer-label {
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
}

.footer-divider {
    width: 1px;
    height: 12px;
    background: var(--app-border, #e5e7eb);
    flex-shrink: 0;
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

    .footer-copy {
        display: none;
    }
}
</style>
