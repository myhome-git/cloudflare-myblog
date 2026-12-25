import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useThemeStore } from '@/stores/theme'

/**
 * 明暗主题
 *
 * 组件里这样用：
 *   const { isDark, toggle, setMode } = useTheme()
 *
 * 分层说明：
 *   stores/theme.ts   状态与逻辑（不依赖任何 UI 库）
 *   hooks/useTheme.ts 组件入口
 * 迁移到 Element Plus 后主题只走 --app-* + --el-* CSS 变量，
 * 不再需要 configProviderTheme。
 */
export default function useTheme() {
    const store = useThemeStore()
    // storeToRefs 保持响应性 —— 直接解构 store 会丢失响应式（常见坑）
    const { mode, isDark, resolved, systemIsDark } = storeToRefs(store)

    /** 当前模式的显示文案 */
    const modeLabel = computed(() => {
        if (mode.value === 'auto') {
            return systemIsDark.value ? '跟随系统（深色）' : '跟随系统（浅色）'
        }
        return mode.value === 'dark' ? '深色模式' : '浅色模式'
    })

    return {
        // 状态
        mode,
        isDark,
        resolved,
        systemIsDark,
        modeLabel,
        // 操作
        toggle: store.toggle,
        setMode: store.setMode,
        followSystem: store.followSystem
    }
}
