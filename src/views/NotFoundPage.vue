<template>
    <a-result status="404" title="404" sub-title="Sorry, the page you visited does not exist.">
        <template #extra>
            <a-button type="primary" @click="goBack">
                关闭当前
            </a-button>
        </template>
    </a-result>
</template>

<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router'
import { useTagsViewStore } from '@/stores/tagsView'

const router = useRouter()
const route = useRoute()
const tagsViewStore = useTagsViewStore()

function goBack() {
    // 通过 closeTags 关闭当前 404 标签页，由 closeTags 返回回退目标
    const target = tagsViewStore.closeTags([
        { path: route.path, meta: route.meta as Record<string, any> }
    ])
    if (target) {
        router.push(target)
    }
}
</script>

<style scoped></style>
