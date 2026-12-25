<template>
    <RouterView />
    <DynamicApp />
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import { RouterView } from 'vue-router'
import useTheme from '@/hooks/useTheme'
import PostMessage from '@/utils/postMessage.js'

const { setMode } = useTheme()

/**
 * 跨应用换肤通道（BroadcastChannel）
 *
 * 主题本身由 stores/theme.ts 统一管理，这里只把其它窗口/应用发来的
 * themeChange 指令接进来；本应用内的一键切换不依赖本通道。
 *
 * 注意：消息体语义已从「配色名」收敛为 light / dark / auto。
 * 旧的八套配色名（green / pink …）会由 stores/theme.ts 的
 * normalizeMode 统一降级为 auto。
 */
const { initHandleSystemMessage, clearHandleCloseChannel } = PostMessage((event: any) => {
    const payload = event?.data?.data
    switch (event?.data?.type) {
        case 'themeChange':
            setMode(payload)
            break
        default:
            break
    }
})

initHandleSystemMessage()

onUnmounted(() => {
    clearHandleCloseChannel()
})
</script>
