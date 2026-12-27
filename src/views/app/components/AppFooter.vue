<template>
    <footer class="front-footer">
        <div class="footer-inner">
            <span>© {{ year }} {{ systemName }} · All rights reserved.</span>
            <span class="footer-links">
                <span>联系方式：</span>
                <a href="mailto:admin@myhome.top">admin@myhome.top</a>
            </span>
        </div>
    </footer>
</template>

<script lang="ts" setup>
const systemName = typeof process !== 'undefined'
    ? String(process.env.SYSTEM_NAME || 'MyBlog')
    : 'MyBlog'

const year = new Date().getFullYear()
</script>

<style scoped>
.front-footer {
    flex: none;
    border-top: 1px solid var(--app-border);
    background: var(--app-surface);
    color: var(--app-text-dim);
    font-size: 12px;
}

.footer-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    max-width: 1200px;
    height: 44px;
    margin: 0 auto;
    padding: 0 16px;
}

.footer-links {
    display: inline-flex;
    align-items: center;
    gap: 6px;
}

.footer-inner a {
    color: var(--app-text-dim);
    text-decoration: none;
    transition: color 0.2s;
}

.footer-inner a:hover {
    color: var(--app-primary);
}

@media (max-width: 767px) {
    .footer-inner {
        flex-direction: column;
        justify-content: center;
        height: auto;
        padding: 10px 12px;
        gap: 4px;
    }
}
</style>
