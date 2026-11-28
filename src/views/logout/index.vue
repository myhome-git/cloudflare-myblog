<template>
    <div class="logout-page">正在退出…</div>
</template>
<script lang="ts" setup>
import api from './api'

/**
 * 退出登录
 *
 * blog-api 的退出接口是 GET /api/user/out：清 Cookie + 作废数据库中的令牌。
 * 调用结束后统一回登录页；接口失败也要回登录页（本机 Cookie 已失效时，
 * 留在后台只会看到 401 循环）。
 */
const onLogout = async () => {
    try {
        await api.logout(null, { _isShowMessage: false })
    } catch {
        // 已失效的会话退出失败属正常情况，不阻断跳转
    }
    sessionStorage.removeItem('username')
    sessionStorage.removeItem('admin_id')
    sessionStorage.removeItem('file_upload_max_size')
    window.location.href = '/login'
}

onLogout()
</script>
<style scoped>
.logout-page {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100vh;
    font-size: 14px;
    color: var(--login-muted, #9ca3af);
}
</style>