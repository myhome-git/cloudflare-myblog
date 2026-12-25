<template>
    <el-footer class="app-footer" height="32px">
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
    </el-footer>
</template>
<script lang="ts" setup>
/**
 * 底栏：左右分栏，左侧品牌 + 版权，右侧联系方式 + 版本号。
 */
const appName = typeof process !== 'undefined'
    ? String(process.env.SYSTEM_NAME || 'MyBlog')
    : 'MyBlog'

/** 构建版本号：读取 VITE_APP_VERSION，未配置时回退到与 package.json 一致的默认值 */
const appVersion = String(import.meta.env.VITE_APP_VERSION || '0.0.1')

/** 版权年份取当前年，避免手写年份过期 */
const currentYear = new Date().getFullYear()
</script>
<style scoped>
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

.footer-brand,
.footer-links {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    white-space: nowrap;
}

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

@media (max-width: 768px) {
    .app-footer {
        padding: 0 12px;
    }

    .footer-copy,
    .footer-divider {
        display: none;
    }
}
</style>
