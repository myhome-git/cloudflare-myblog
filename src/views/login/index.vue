<template>
    <div class="login-page">
        <BrandWall />
        <LoginForm
            ref="formRef"
            @submit="onFinish"
            @failed="onFinishFailed"
        />
    </div>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import useStorage from '@/hooks/useStorage'
import BrandWall from './brandWall/index.vue'
import LoginForm from './loginForm/index.vue'
import { useStyle } from '@/hooks/useStyle'
import themeCss from './theme.less?raw'

import api from './api'

/**
 * 注入登录页配色变量
 *
 * 用 ?raw 读入 less 文本 —— 主题变量文件里只有注释和 CSS 变量，
 * raw 读入完全够用，不必引入 less 预处理器或改构建配置。
 * 深色档位的选择器是 body.dark .login-page，与后台同一套明暗状态。
 */
useStyle(themeCss, 'login-theme', true)

const storage = useStorage()
const formRef = ref<InstanceType<typeof LoginForm> | null>(null)

interface FormState {
    username: string;
    password: string;
    remember: boolean;
}

/** 提交中状态由父层控制，避免"取数据/跳转"期间按钮已经复位 */
function setLoading(value: boolean) {
    formRef.value?.setLoading(value)
}

/**
 * 登录
 *
 * 认证走 blog-api 的 POST /api/user/accountVerification：
 * 成功时后端下发 HttpOnly Cookie（user_token），前端不保存 token。
 * 这里只把账号信息落到 session/localStorage，供顶栏与管理页使用。
 */
const onFinish = async (formState: FormState) => {
    setLoading(true)
    try {
        const resp: any = await api.login({ ...formState })
        const result = resp?.result
        if (!result) {
            throw new Error('登录失败：返回数据异常')
        }
        // 写入会话凭据（Cookie 由后端下发，前端只记账号展示信息）
        sessionStorage.setItem('username', result.username)
        sessionStorage.setItem('admin_id', String(result.id))
        sessionStorage.setItem('file_upload_max_size', String(result.file_upload_max_size ?? ''))

        // 记住功能：只记用户名，不记密码
        if (formState.remember) {
            storage.setValue('username', result.username)
            storage.setValue('remember', formState.remember.toString())
        } else {
            localStorage.removeItem('username')
            localStorage.removeItem('remember')
        }

        location.href = '/admin'
    } catch (err) {
        // 错误提示已由请求拦截器统一弹出（后端返回的 message），这里不再重复提示
        console.log(err)
    } finally {
        // 仅在登录失败时走到这里复位；成功时页面已跳转
        setLoading(false)
    }
}

const onFinishFailed = (errorInfo: unknown) => {
    console.log('Failed:', errorInfo)
}
</script>

<style lang="less" scoped>
@import './index.less';
</style>
