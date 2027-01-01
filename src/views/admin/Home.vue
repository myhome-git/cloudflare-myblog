<template>
    <Layout />
    <UpdateWatcher />
</template>
<script lang="ts" setup>
import { defineAsyncComponent } from 'vue'
import UpdateWatcher from '@/components/UpdateWatcher'

const Layout = defineAsyncComponent(() => import('./layout/Index.vue'))
</script>
