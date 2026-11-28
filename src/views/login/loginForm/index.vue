<template>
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
</template>

<script lang="ts" setup>
import { reactive, ref } from 'vue';
import { UserOutlined, LockOutlined } from '@ant-design/icons-vue';
import { accountVerification } from '../api';

/**
 * 登录表单
 *
 * 认证走 blog-api 的 POST /api/user/accountVerification：
 * 成功时后端下发 HttpOnly Cookie（user_token），前端不保存 token。
 * 这里只把账号信息落到 session/localStorage，供顶栏与管理页使用。
 */
interface FormState {
    username: string;
    password: string;
    remember: boolean;
}

const emit = defineEmits<{ success: [] }>();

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
        sessionStorage.setItem('admin_id', String(result.id));
        sessionStorage.setItem('file_upload_max_size', result.file_upload_max_size);
        // 记住用户名
        if (formState.remember) {
            localStorage.setItem('username', result.username);
            localStorage.setItem('remember', formState.remember.toString());
        } else {
            localStorage.removeItem('username');
            localStorage.removeItem('remember');
        }
        emit('success');
        location.href = '/admin';
    } catch (err) {
        console.log(err);
    } finally {
        loading.value = false;
    }
};
</script>

<style lang="less" scoped>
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
</style>