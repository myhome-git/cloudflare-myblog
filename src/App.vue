<template>
    <!-- ConfigProvider 是「组件自动跟随明暗」的关键：
         algorithm 一换，所有 antd 组件（Menu/Table/Button/Modal/Input…）
         都会自动切换配色，无需逐个改样式。
         自定义部分（布局骨架、首页等）由 body 上的 class + CSS 变量驱动。 -->
    <a-config-provider :theme="configProviderTheme">
        <RouterView />
        <DynamicApp />
    </a-config-provider>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import { RouterView } from 'vue-router'
import useTheme from '@/hooks/useTheme'
import PostMessage from '@/utils/postMessage.js'

const { configProviderTheme, setMode } = useTheme()

/**
 * 跨应用换肤通道（BroadcastChannel）
 *
 * 主题本身由 stores/theme.ts 统一管理，这里只把其它窗口/应用发来的
 * themeChange 指令接进来；本应用内的一键切换不依赖本通道。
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