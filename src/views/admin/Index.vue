<template>
    <Layout />
    <UpdateWatcher />
</template>
<script lang="ts" setup>
import { defineAsyncComponent } from 'vue'
import UpdateWatcher from '@/components/UpdateWatcher'

/**
 * /admin 父路由入口：渲染后台布局并挂载更新监听
 * 注意：它不是 /admin/index 首页，首页内容是 ./page/index/Index.vue
 */
const Layout = defineAsyncComponent(() => import('./layout/Index.vue'))
</script>
