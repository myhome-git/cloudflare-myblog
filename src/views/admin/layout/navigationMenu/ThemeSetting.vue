<template>
    <!-- 一键切换明暗：点一下就在 浅色 ⇄ 深色 之间切。
         需要「跟随系统」时用右侧下拉显式选择（auto 不参与点击循环，
         否则会出现"点了没反应"的错觉）。

         图标说明：Ant Design Vue 没有月亮/太阳图标，
         故用灯泡表示亮度：实心＝当前是浅色（亮）、线框＝当前是深色。 -->
    <a-menu-item key="theme-toggle" @click="toggle">
        <template #icon>
            <BulbFilled v-if="!isDark" />
            <BulbOutlined v-else />
        </template>
        <span class="theme-toggle-label">{{ isDark ? '深色模式' : '浅色模式' }}</span>
        <a-dropdown :trigger="['click']" placement="bottomRight">
            <span class="theme-more" @click.stop>
                <MoreOutlined />
            </span>
            <template #overlay>
                <a-menu @click="onPick">
                    <a-menu-item key="light">
                        <BulbFilled /> 浅色模式
                    </a-menu-item>
                    <a-menu-item key="dark">
                        <BulbOutlined /> 深色模式
                    </a-menu-item>
                    <a-menu-item key="auto">
                        <DesktopOutlined /> 跟随系统
                    </a-menu-item>
                </a-menu>
            </template>
        </a-dropdown>
    </a-menu-item>
</template>

<script setup lang="ts">
import {
    BulbFilled,
    BulbOutlined,
    DesktopOutlined,
    MoreOutlined
} from '@ant-design/icons-vue'
import useTheme from '@/hooks/useTheme'
import type { ThemeMode } from '@/stores/theme'

const { isDark, toggle, setMode } = useTheme()

function onPick({ key }: { key: string }) {
    setMode(key as ThemeMode)
}
</script>

<style scoped>
.theme-toggle-label {
    margin-right: 8px;
}
.theme-more {
    float: right;
    padding: 0 4px;
    opacity: 0.65;
}
.theme-more:hover {
    opacity: 1;
}
</style>
