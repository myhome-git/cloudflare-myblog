<template>
    <div class="login-page">
        <main class="login-card">
            <!-- 品牌行：拆成独立组件，结构对齐参考工程的 brandWall -->
            <BrandWall />

            <h1 class="login-title">欢迎回来</h1>
            <p class="login-sub">登录 {{ systemName }} 后台，看看今天要记下什么。</p>

            <!-- 表单：拆成独立组件，提交流程与账号信息落盘都在内部 -->
            <LoginForm />

            <footer class="login-foot">
                <span>© {{ year }} {{ systemName }} · Tell the world we were here!</span>
                <span class="login-version">v{{ version }}</span>
            </footer>
        </main>

        <p class="login-hint">账号由站点管理员统一分配，忘记密码请联系作者</p>
    </div>
</template>

<script lang="ts" setup>
import BrandWall from './brandWall/index.vue';
import LoginForm from './loginForm/index.vue';

/**
 * 登录页（A 方案 · teal 青绿 / 冷白）
 *
 * 视觉与配色沿用 blog 既有设计，只把结构拆成 brandWall + loginForm，
 * 与参考工程 system-admin 的登录模块层级一致。
 */
const systemName = String(process.env.SYSTEM_NAME || 'MyBlog');
const version = '0.0.1';
const year = new Date().getFullYear();
</script>

<!-- 主题变量：不加 scoped，变量作用域由 .login-page 选择器本身限定 -->
<style lang="less">
@import './theme.less';
</style>

<style lang="less" scoped>
.login-page {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    min-height: 100vh;
    min-height: 100dvh;
    padding: clamp(32px, 6vh, 72px) 20px clamp(28px, 5vh, 64px);
    /* 极淡的 teal 光晕，只给一点空气感，不抢主体 */
    background:
        radial-gradient(820px 460px at 50% 40%, var(--login-brand-wash), transparent 70%),
        var(--login-canvas);
    color: var(--login-ink);
    font-family: "Microsoft YaHei", "Helvetica Neue", "Segoe UI", Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
}

/* ========== 居中单卡 ========== */
.login-card {
    position: relative;
    box-sizing: border-box;
    width: 420px;
    max-width: 100%;
    /* 上下 auto：空间足够时垂直居中；窗口过矮时自动归零，页面可正常滚动 */
    margin: auto 0;
    padding: 40px 40px 24px;
    background: var(--login-card);
    border: 1px solid var(--login-line);
    border-radius: var(--login-radius);
    box-shadow: var(--login-card-shadow);
}

/* ========== 标题 ========== */
.login-title {
    margin: 0;
    font-size: 26px;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.2px;
    color: var(--login-ink);
}

.login-sub {
    margin: 8px 0 28px;
    font-size: 13.5px;
    line-height: 1.7;
    color: var(--login-ink-soft);
}

/* ========== 页脚与卡外提示 ========== */
.login-foot {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    margin-top: 25px;
    padding-top: 17px;
    border-top: 1px solid var(--login-line-soft);
    font-size: 12px;
    color: var(--login-muted);
}

.login-version {
    font-variant-numeric: tabular-nums;
}

.login-hint {
    margin: 18px 0 0;
    font-size: 12px;
    letter-spacing: 0.3px;
    color: var(--login-muted);
    text-align: center;
}

/* ========== 窄屏 ========== */
@media (max-width: 560px) {
    .login-page {
        padding: 24px 16px 32px;
    }

    .login-card {
        padding: 30px 22px 20px;
        border-radius: 12px;
    }

    .login-title {
        font-size: 23px;
    }

    .login-sub {
        margin-bottom: 24px;
        font-size: 13px;
    }

    .login-foot {
        flex-wrap: wrap;
        gap: 12px;
        row-gap: 4px;
        font-size: 11px;
    }

    /* 极窄屏若仍折行，版本号靠右收尾 */
    .login-version {
        margin-left: auto;
    }
}
</style>