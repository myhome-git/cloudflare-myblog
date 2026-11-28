<template>
    <header class="login-brand">
        <span class="login-mark">
            <svg
                viewBox="0 0 24 24"
                width="17"
                height="17"
                fill="none"
                stroke="#fff"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
            >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
        </span>
        <span class="login-brand__name">{{ systemName }}</span>
        <span class="login-brand__sub">BLOG ADMIN</span>
    </header>
</template>

<script lang="ts" setup>
/**
 * 登录页品牌墙
 *
 * 视觉沿用 blog 的 A 方案（teal 青绿 / 冷白），只把「品牌行」从登录页里
 * 拆成独立组件，结构与参考工程 brandWall 对齐。
 * 站点名走构建期注入的 SYSTEM_NAME，与侧边栏/底栏同源。
 */
const systemName = String(process.env.SYSTEM_NAME || 'MyBlog')
</script>

<style scoped>
.login-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 32px;
}

.login-mark {
    width: 34px;
    height: 34px;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 9px;
    background: linear-gradient(135deg, var(--login-brand-light), var(--login-brand));
    box-shadow: 0 4px 10px var(--login-brand-mark-shadow);
}

.login-brand__name {
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 0.2px;
    color: var(--login-ink);
}

.login-brand__sub {
    margin-left: auto;
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 1px;
    color: var(--login-muted);
}

@media (max-width: 560px) {
    .login-brand {
        margin-bottom: 26px;
    }
}
</style>