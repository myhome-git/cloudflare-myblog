<template>
    <!-- 一键切换明暗：点一下就在 浅色 ⇄ 深色 之间切。
         需要「跟随系统」时用右侧下拉显式选择。 -->
    <div class="theme-setting">
        <span class="theme-toggle" @click="toggle">
            <el-icon>
                <Sunny v-if="!isDark" />
                <Moon v-else />
            </el-icon>
            <span class="theme-toggle-label">{{ isDark ? '深色模式' : '浅色模式' }}</span>
        </span>
        <el-dropdown trigger="click" placement="bottom-end" @command="onPick">
            <span class="theme-more" @click.stop>
                <el-icon>
                    <More />
                </el-icon>
            </span>
            <template #dropdown>
                <el-dropdown-menu>
                    <el-dropdown-item command="light">
                        <el-icon>
                            <Sunny />
                        </el-icon>
                        浅色模式
                    </el-dropdown-item>
                    <el-dropdown-item command="dark">
                        <el-icon>
                            <Moon />
                        </el-icon>
                        深色模式
                    </el-dropdown-item>
                    <el-dropdown-item command="auto">
                        <el-icon>
                            <Monitor />
                        </el-icon>
                        跟随系统
                    </el-dropdown-item>
                </el-dropdown-menu>
            </template>
        </el-dropdown>
    </div>
</template>

<script setup lang="ts">
import { Sunny, Moon, Monitor, More } from '@element-plus/icons-vue'
import useTheme from '@/hooks/useTheme'
import type { ThemeMode } from '@/stores/theme'

const { isDark, toggle, setMode } = useTheme()

function onPick(command: string) {
    setMode(command as ThemeMode)
}
</script>

<style scoped>
.theme-setting {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 0 12px;
    color: var(--app-text-dim);
    cursor: pointer;
}

.theme-setting:hover {
    color: var(--app-text);
}

.theme-toggle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 100%;
}

.theme-toggle-label {
    margin-right: 4px;
}

.theme-more {
    display: inline-flex;
    align-items: center;
    padding: 0 4px;
    opacity: 0.65;
}

.theme-more:hover {
    opacity: 1;
}
</style>
