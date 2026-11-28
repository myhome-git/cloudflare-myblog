import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { theme as antdTheme } from 'ant-design-vue'
import { useThemeStore } from '@/stores/theme'

/**
 * 主色：对齐 system-admin-child 的 teal 青绿（Tailwind 体系）
 *   浅色底用 teal-600（#0d9488）—— teal-500 在白底上对比度偏低
 *   深色底用 teal-500（#14b8a6）—— 更亮，与暗底形成足够对比
 * 须与 layout-theme.css 里的 --app-primary 保持一致。
 */
const PRIMARY_LIGHT = '#0d9488'
const PRIMARY_DARK = '#14b8a6'

/**
 * 明暗主题
 *
 * 组件里这样用：
 *   const { isDark, toggle, configProviderTheme } = useTheme()
 *
 * 分层说明：
 *   stores/theme.ts   状态与逻辑（不依赖任何 UI 库）
 *   hooks/useTheme.ts 组件入口 + antd 的 theme 配置（把 antd 依赖收敛在这里）
 * 这样 store 保持纯净，UI 库的耦合只存在于本文件。
 */
export default function useTheme() {
    const store = useThemeStore()
    // storeToRefs 保持响应性 —— 直接解构 store 会丢失响应式（常见坑）
    const { mode, isDark, resolved, systemIsDark } = storeToRefs(store)

    /**
     * 供 a-config-provider 使用的主题配置
     *
     * 这是「组件自动跟随」的关键：algorithm 一换，
     * 所有 antd 组件（Menu/Table/Button/Modal/Input…）都会自动切换配色，
     * 无需逐个改样式。
     *
     * 除了 algorithm 与主色，还要对齐【容器色】——
     * antd 的 darkAlgorithm 默认容器是近黑（约 #0f172a 一档），
     * 与本项目深色主题的面板色 #1e293b 不一致，
     * 会出现「弹窗比页面更黑」的割裂感（Modal / Dropdown / Select 等浮层尤其明显）。
     * 这里把关键容器 token 指向同一套色值，与 layout-theme.css 保持一致。
     */
    const configProviderTheme = computed(() => {
        const dark = isDark.value
        return {
            algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
            token: {
                colorPrimary: dark ? PRIMARY_DARK : PRIMARY_LIGHT,
                // 浮层底色：弹窗、下拉、气泡、Select 面板
                colorBgElevated: dark ? '#1e293b' : '#ffffff',
                // 常规容器底色：卡片、面板、输入框
                colorBgContainer: dark ? '#1e293b' : '#ffffff',
                // 页面/遮罩之外的布局底色
                colorBgLayout: dark ? '#1e293b' : '#f8fafc',
                // 边框：与 --app-border / --app-table-border 保持同一套灰阶
                colorBorder: dark ? '#334155' : '#e5e7eb',
                colorBorderSecondary: dark ? '#334155' : '#e5e7eb',
                // 文字
                colorText: dark ? '#f1f5f9' : '#0f172a',
                colorTextSecondary: dark ? '#94a3b8' : '#6b7280',
                // 弹窗遮罩：深色下略深一点，让浮层更突出
                colorBgMask: dark ? 'rgba(2, 6, 23, 0.65)' : 'rgba(0, 0, 0, 0.45)'
            }
        }
    })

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
        followSystem: store.followSystem,
        // antd 配置
        configProviderTheme
    }
}
