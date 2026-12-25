<template>
    <Layout />
</template>
<script lang="ts" setup>
import { defineAsyncComponent } from 'vue'

const Layout = defineAsyncComponent(() => import('./layout/Index.vue'))
</script>
