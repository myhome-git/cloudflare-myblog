import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import useStorage from '@/hooks/useStorage'

/** localStorage 键名（沿用既有键，保证老用户的选择不丢） */
const STORAGE_KEY = 'theme'

/** 主题模式：light 强制浅色 / dark 强制深色 / auto 跟随系统 */
export type ThemeMode = 'light' | 'dark' | 'auto'

/** 系统是否偏好深色（媒介查询） */
function systemPrefersDark(): boolean {
    if (typeof window === 'undefined' || !window.matchMedia) { return false }
    return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/**
 * 归一化存储值
 *
 * 本项目历史上用过 default/green/blue/pink/Ivory/gray/sepia/dark 八套配色，
 * 现已收敛为明/暗两套。老用户 localStorage 里还是旧名字，
 * 这里统一映射为 auto（跟随系统），避免 body 上挂着无法识别的 class 导致样式全丢。
 */
function normalizeMode(raw: string | null | undefined): ThemeMode {
    if (raw === 'light' || raw === 'dark' || raw === 'auto') { return raw }
    // 旧的「夜间模式」保留意图；其余配色一律视为「未选择」→ 跟随系统
    if (raw === 'dark') { return 'dark' }
    return 'auto'
}

export const useThemeStore = defineStore('theme', () => {
    const storage = useStorage()

    // ========== 状态 ==========

    /**
     * 用户选择（三态），持久化到 localStorage
     *
     * 必须存「用户意图」而不是「解析后的明暗」——
     * 否则 auto 会退化成一次性判断，系统切换时本系统不再跟随。
     */
    const mode = ref<ThemeMode>(normalizeMode(storage.getValue(STORAGE_KEY)))

    /** 系统当前是否深色（实时更新） */
    const systemIsDark = ref(systemPrefersDark())

    // ========== 计算属性 ==========

    /** 最终生效的是不是深色（auto 时取系统值） */
    const isDark = computed(() => (
        mode.value === 'auto' ? systemIsDark.value : mode.value === 'dark'
    ))

    /** 解析后的主题名，供 CSS 使用 */
    const resolved = computed<'light' | 'dark'>(() => (isDark.value ? 'dark' : 'light'))

    // ========== DOM 同步 ==========

    /**
     * 把主题写到 DOM
     *
     * 四处各有用处，缺一不可：
     *   body.className             —— 驱动自定义样式的 CSS 变量（layout-theme.css）
     *   dataset.themeMode          —— 记录【原始模式】，UI 上可显示「跟随系统」
     *   style.colorScheme          —— 让浏览器原生控件（滚动条/表单）跟随
     *   dataset.vxeUiTheme         —— VXE Table 的主题开关（表格用的是 vxe-grid，
     *                                 不认我们的 CSS 变量，只认这个属性）
     */
    function applyToDom() {
        const root = document.documentElement
        document.body.className = resolved.value
        root.dataset.themeMode = mode.value
        root.style.colorScheme = resolved.value
        // Element Plus 暗色：其内置变量挂在 html.dark 上
        root.classList.toggle('dark', resolved.value === 'dark')
        // VXE 的规则是 [data-vxe-ui-theme=dark]，挂 html 可直接命中；
        // 同时挂 body，供 layout-theme.css 中 body[data-vxe-ui-theme] 的覆盖规则使用
        root.setAttribute('data-vxe-ui-theme', resolved.value)
        document.body.setAttribute('data-vxe-ui-theme', resolved.value)
    }

    // 立即应用一次（F5 后尽早生效；真正的「防闪烁」由 index.html 的内联脚本负责）
    applyToDom()

    watch([mode, resolved], () => {
        applyToDom()
        storage.setValue(STORAGE_KEY, mode.value)
    })

    // ========== 系统主题监听 ==========

    if (typeof window !== 'undefined' && window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: dark)')
        const onSystemChange = (e: MediaQueryListEvent) => {
            // isDark 是 computed，会因 systemIsDark 变化自动重算，
            // 但 applyToDom 是副作用，由上面的 watch（监听 resolved）触发
            systemIsDark.value = e.matches
        }
        // 老浏览器只有 addListener
        if (mq.addEventListener) { mq.addEventListener('change', onSystemChange) }
        else if (mq.addListener) { mq.addListener(onSystemChange) }
    }

    // ========== 操作 ==========

    /**
     * 一键切换：在 浅色 ⇄ 深色 之间切
     *
     * 注意：即使当前是 auto，点一下也会变成明确的 light/dark ——
     * 用户点击即表达了明确意图，不应再被系统覆盖。
     * auto 只能在设置菜单里显式选择。
     */
    function toggle() {
        mode.value = isDark.value ? 'light' : 'dark'
    }

    /** 显式指定模式（含 auto），供设置菜单使用 */
    function setMode(next: ThemeMode) {
        mode.value = next
    }

    /** 回到跟随系统 */
    function followSystem() {
        mode.value = 'auto'
    }

    return {
        mode,
        systemIsDark,
        isDark,
        resolved,
        toggle,
        setMode,
        followSystem
    }
})
