<template>
    <section class="login-form">
        <div class="login-form__top">
            <span>遇到问题？</span>
            <span class="login-form__muted">联系管理员</span>
        </div>

        <div class="login-form__wrap">
            <h2 class="login-form__title">
                登录
            </h2>
            <p class="login-form__sub">
                使用管理员分配的账号进入博客后台
            </p>

            <el-form
                ref="formRef"
                :model="formState"
                :rules="rules"
                name="loginForm"
                label-position="top"
                autocomplete="off"
                class="login-form__body"
                @submit.prevent="onFinish"
            >
                <el-form-item prop="username">
                    <template #label>
                        <span class="login-form__label">用户名</span>
                    </template>
                    <el-input
                        v-model="formState.username"
                        size="large"
                        placeholder="请输入用户名"
                    >
                        <template #prefix>
                            <el-icon><User /></el-icon>
                        </template>
                    </el-input>
                </el-form-item>

                <el-form-item prop="password">
                    <template #label>
                        <span class="login-form__label">密码</span>
                    </template>
                    <el-input
                        v-model="formState.password"
                        type="password"
                        show-password
                        size="large"
                        placeholder="请输入密码"
                    >
                        <template #prefix>
                            <el-icon><Lock /></el-icon>
                        </template>
                    </el-input>
                </el-form-item>

                <div class="login-form__row">
                    <el-checkbox v-model="formState.remember">
                        记住用户名
                    </el-checkbox>
                    <a class="login-form__forgot" href="/app">
                        回到博客首页
                    </a>
                </div>

                <el-button
                    type="primary"
                    native-type="submit"
                    size="large"
                    :loading="loading"
                    class="login-form__submit"
                >
                    {{ loading ? '登录中...' : '登 录' }}
                </el-button>
            </el-form>
        </div>

        <div class="login-form__foot">
            <span>博客管理后台 · 管理员登录</span>
            <span>v{{ version }}</span>
        </div>
    </section>
</template>

<script lang="ts" setup>
import { reactive, ref } from 'vue'
import { User, Lock } from '@element-plus/icons-vue'

interface FormState {
    username: string;
    password: string;
    remember: boolean;
}

/** 表单状态：记住用户名时回填上次的账号（登录逻辑仍在 index.vue，本组件只负责界面） */
const formState = reactive<FormState>({
    username: localStorage.getItem('remember') === 'true'
        ? `${localStorage.getItem('username')}`
        : '',
    password: '',
    remember: true
})

const rules = {
    username: [{ required: true, message: '请输入用户名!', trigger: 'blur' }],
    password: [{ required: true, message: '请输入密码!', trigger: 'blur' }]
}

const formRef = ref()
const loading = ref(false)

const version = String(import.meta.env.VITE_APP_VERSION || '0.0.1')

const emit = defineEmits<{
    submit: [payload: FormState];
    failed: [errorInfo: unknown];
}>()

/**
 * 提交
 *
 * 本组件不碰接口：只把表单值交出去，由 index.vue 负责调接口与跳转。
 * loading 也由父层回写，保证"取数据-跳转"这段过程按钮一直是转圈状态。
 */
async function onFinish() {
    try {
        await formRef.value?.validate()
        emit('submit', { ...formState })
    } catch (error) {
        emit('failed', error)
    }
}

/** 供父层控制按钮 loading（提交/失败后复位） */
defineExpose({
    setLoading: (value: boolean) => {
        loading.value = value
    }
})
</script>

<style lang="less" scoped>
@import './login-form.less';
</style>
