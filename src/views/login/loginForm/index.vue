<template>
    <section class="login-card">
        <header class="login-card__head">
            <span class="login-card__mark">
                <el-icon><Notebook /></el-icon>
            </span>
            <div class="login-card__text">
                <h1 class="login-card__title">
                    {{ systemName }}
                </h1>
                <p class="login-card__sub">
                    登录到博客管理后台
                </p>
            </div>
        </header>

        <el-form
            ref="formRef"
            :model="formState"
            :rules="rules"
            label-position="top"
            name="loginForm"
            autocomplete="off"
            class="login-card__body"
            @submit.prevent="onFinish"
        >
            <el-form-item
                prop="username"
                label="用户名"
            >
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

            <el-form-item
                prop="password"
                label="密码"
            >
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

            <div class="login-card__row">
                <el-checkbox v-model="formState.remember">
                    记住用户名
                </el-checkbox>
                <a class="login-card__link" href="/app">
                    回到博客首页
                </a>
            </div>

            <el-button
                type="primary"
                native-type="submit"
                size="large"
                :loading="loading"
                class="login-card__submit"
            >
                {{ loading ? '登录中...' : '登 录' }}
            </el-button>
        </el-form>

        <footer class="login-card__foot">
            <span>遇到问题？联系管理员</span>
            <span>v{{ version }}</span>
        </footer>
    </section>
</template>

<script lang="ts" setup>
import { reactive, ref } from 'vue'
import { User, Lock, Notebook } from '@element-plus/icons-vue'

/**
 * 系统名与版本号
 *
 * SYSTEM_NAME 由 .env.* 在【构建期】替换（vite.plugins/envReplace.ts）；
 * 开发态不替换时浏览器里没有 process，故必须先判断 process 是否存在，
 * 否则开发环境会直接抛 ReferenceError。
 */
const systemName = typeof process !== 'undefined'
    ? String(process.env.SYSTEM_NAME || 'MyBlog')
    : 'MyBlog'

const version = String(import.meta.env.VITE_APP_VERSION || '0.0.1')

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
