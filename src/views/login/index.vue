<template>
    <div class="login-page">
        <main class="login-card">
            <!-- 品牌行：Logo 方块 + 站名 + 右侧小字 -->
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
                <span class="login-brand__name">MyBlog</span>
                <span class="login-brand__sub">BLOG ADMIN</span>
            </header>

            <h1 class="login-title">欢迎回来</h1>
            <p class="login-sub">登录 MyBlog 后台，看看今天要记下什么。</p>

            <a-form
                layout="vertical"
                :model="formState"
                name="loginForm"
                :wrapper-col="{ span: 24 }"
                autocomplete="off"
                class="login-form"
                @finish="onFinish"
            >
                <a-form-item name="username" label="用户名" :rules="[{ required: true, message: '请输入用户名' }]">
                    <a-input
                        v-model:value="formState.username"
                        size="large"
                        placeholder="请输入用户名"
                        autocomplete="username"
                    >
                        <template #prefix><UserOutlined /></template>
                    </a-input>
                </a-form-item>

                <a-form-item name="password" label="密码" :rules="[{ required: true, message: '请输入密码' }]">
                    <a-input-password
                        v-model:value="formState.password"
                        size="large"
                        placeholder="请输入密码"
                        autocomplete="current-password"
                    >
                        <template #prefix><LockOutlined /></template>
                    </a-input-password>
                </a-form-item>

                <div class="login-row">
                    <a-checkbox v-model:checked="formState.remember">记住我</a-checkbox>
                    <a class="login-link" href="/app">回到博客首页</a>
                </div>

                <a-button
                    type="primary"
                    html-type="submit"
                    size="large"
                    block
                    :loading="loading"
                    class="login-submit"
                >
                    {{ loading ? '登录中...' : '登 录' }}
                </a-button>
            </a-form>

            <footer class="login-foot">
                <span>© {{ year }} MyBlog · Tell the world we were here!</span>
                <span class="login-version">v{{ version }}</span>
            </footer>
        </main>

        <p class="login-hint">账号由站点管理员统一分配，忘记密码请联系作者</p>
    </div>
</template>

<script lang="ts" setup>
import { reactive, ref } from 'vue';
import { UserOutlined, LockOutlined } from '@ant-design/icons-vue';
import { accountVerification } from './api';

interface FormState {
    username: string;
    password: string;
    remember: boolean;
}

const version = '0.0.1';
const year = new Date().getFullYear();

const formState = reactive<FormState>({
    username: localStorage.getItem('remember') === 'true' ? `${localStorage.getItem('username')}` : '',
    password: '',
    remember: true,
});

const loading = ref(false);

const onFinish = async () => {
    loading.value = true;
    try {
        const resp: any = await accountVerification({ ...formState });
        const result = resp?.result;
        if (!result) {
            throw new Error('登录失败：返回数据异常');
        }
        sessionStorage.setItem('username', result.username);
        sessionStorage.setItem('file_upload_max_size', result.file_upload_max_size);
        // 记住用户名
        if (formState.remember) {
            localStorage.setItem('username', result.username);
            localStorage.setItem('remember', formState.remember.toString());
        } else {
            localStorage.removeItem('username');
            localStorage.removeItem('remember');
        }
        location.href = '/admin';
    } catch (err) {
        console.log(err);
    } finally {
        loading.value = false;
    }
};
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

/* ========== 品牌行 ========== */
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

/* ========== 表单 ========== */
.login-form {
    :deep(.ant-form-item) {
        margin-bottom: 18px;
    }

    /* 校验出现时 antd 会用负偏移抵消该项 margin，红字会贴住下一个标签；
       这里给解释行补一点底部留白，让错误文案和后续字段拉开距离。 */
    :deep(.ant-form-item-explain) {
        padding-bottom: 9px;
    }

    :deep(.ant-form-item-label) {
        padding: 0 0 7px;
    }

    :deep(.ant-form-item-label > label) {
        height: auto;
        font-size: 13px;
        color: var(--login-label);
    }

    /* 必填星号会打断极简标签排版；校验提示仍然保留 */
    :deep(.ant-form-item-required::before) {
        display: none !important;
    }

    :deep(.ant-form-item-explain-error) {
        margin-top: 6px;
        font-size: 12px;
    }

    :deep(.ant-input-affix-wrapper) {
        height: 44px;
        padding: 0 13px;
        border: 1px solid var(--login-line);
        border-radius: var(--login-control-radius);
        background: #fff;
        box-shadow: none;
        transition: border-color 0.18s, box-shadow 0.18s;
    }

    :deep(.ant-input-affix-wrapper:hover) {
        border-color: var(--login-line-hover);
    }

    :deep(.ant-input-affix-wrapper-focused),
    :deep(.ant-input-affix-wrapper:focus-within) {
        border-color: var(--login-brand);
        box-shadow: 0 0 0 3px var(--login-brand-ring);
    }

    :deep(.ant-input-affix-wrapper .ant-input) {
        font-size: 14px;
        color: var(--login-ink);
        background: transparent;
    }

    :deep(.ant-input-prefix) {
        margin-right: 10px;
        font-size: 16px;
        color: var(--login-muted);
    }

    :deep(.ant-input-password-icon) {
        color: var(--login-muted);
    }

    :deep(.ant-checkbox-wrapper) {
        font-size: 13px;
        color: var(--login-ink-soft);
    }

    :deep(.ant-checkbox-inner) {
        border-radius: 4px;
        border-color: var(--login-line-hover);
    }

    :deep(.ant-checkbox-checked .ant-checkbox-inner) {
        background: var(--login-brand);
        border-color: var(--login-brand);
    }
}

/* ========== 勾选行 / 链接 / 主按钮 ========== */
.login-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 6px 0 24px;
    font-size: 13px;
}

.login-link {
    color: var(--login-brand-strong);
    text-decoration: none;

    &:hover {
        color: var(--login-brand-hover);
    }
}

.login-submit {
    height: 46px !important;
    border: 0 !important;
    border-radius: 10px !important;
    background: var(--login-brand-strong) !important;
    color: #fff !important;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 2px;
    box-shadow: 0 6px 16px var(--login-brand-shadow);
    transition: background 0.18s, box-shadow 0.18s;

    &:hover {
        background: var(--login-brand-hover) !important;
        box-shadow: 0 8px 20px var(--login-brand-shadow-hover);
    }

    &:disabled,
    &[disabled] {
        background: #4e9f97 !important;
        color: #fff !important;
        box-shadow: none;
    }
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

    .login-brand {
        margin-bottom: 26px;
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