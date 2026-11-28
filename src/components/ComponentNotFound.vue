<template>
    <div class="component-not-found">
        <h2>
            组件未找到
        </h2>
        <p>
            无法加载组件：<code>{{ componentPath }}</code>
        </p>
        <p class="hint">
            请检查对应的文件是否存在
        </p>
    </div>
</template>

<script lang="ts" setup>
defineProps<{
    componentPath: string
}>()
</script>

<style scoped>
.component-not-found {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    /* 跟随主题：原先三处硬编码灰阶，深色下会糊成一片 */
    color: var(--app-text-dim, #666);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    padding: 30px;
}

h2 {
    color: var(--app-text, #333);
}

code {
    background: var(--app-hover, #f5f5f5);
    padding: 2px 8px;
    border-radius: 4px;
    font-size: 14px;
}

.hint {
    color: var(--app-text-dim, #999);
    font-size: 13px;
}
</style>