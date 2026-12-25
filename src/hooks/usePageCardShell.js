import { inject, provide, ref, watch, toValue, isRef, onActivated, onDeactivated, onMounted, onBeforeUnmount } from 'vue'

const PAGE_CARD_SHELL_KEY = Symbol('page-card-shell')

/**
 * 由 CardShell 组件内部调用：为当前 CardShell 提供可被后代组件控制的覆盖状态
 * 初始为 null，表示沿用 CardShell 自身的 props；每个 CardShell 实例各自提供一份，形成逐层上下文
 * @returns {{ enabled: import('vue').Ref<boolean|null>, padding: import('vue').Ref<string|null>, margin: import('vue').Ref<string|null>, background: import('vue').Ref<boolean|null>, border: import('vue').Ref<boolean|null>, shadow: import('vue').Ref<boolean|null> }}
 */
export function providePageCardShell() {
    const enabled = ref(null)
    const padding = ref(null)
    const margin = ref(null)
    const background = ref(null)
    const border = ref(null)
    const shadow = ref(null)
    provide(PAGE_CARD_SHELL_KEY, { enabled, padding, margin, background, border, shadow })
    return { enabled, padding, margin, background, border, shadow }
}

/**
 * 由 CardShell 内部的业务组件调用：控制最近一层父级 CardShell 的启用状态、内边距与背景
 *
 * 支持传布尔值 / ref（仅控制启用状态），或传配置对象按需控制：
 *   usePageCardShell({ padding: 'none' })        // 仅取消父级 CardShell 内边距（padding: false 等价）
 *   usePageCardShell({ margin: 'none' })         // 仅取消父级 CardShell 外边距（margin: false 等价）
 *   usePageCardShell({ background: false })      // 仅取消父级 CardShell 背景色
 *   usePageCardShell({ border: false })          // 仅取消父级 CardShell 边框
 *   usePageCardShell({ shadow: false })          // 仅取消父级 CardShell 阴影
 *   usePageCardShell(false)                      // 仅关闭父级 CardShell
 *   usePageCardShell({ enabled: true, padding: 'small', background: true, border: true, shadow: true })
 * 组件激活时记录并覆盖父级 CardShell 的原值，失活/卸载时恢复原值，避免 KeepAlive 缓存页面互相影响。
 * 注意：margin 不受 enabled 控制，需单独传 margin 档位（false 等价 'none'）覆盖父级。
 * @param {boolean | import('vue').Ref<boolean> | import('vue').ComputedRef<boolean> | { enabled?: boolean | import('vue').Ref<boolean>, padding?: string | import('vue').Ref<string>, margin?: string | import('vue').Ref<string>, background?: boolean | import('vue').Ref<boolean>, border?: boolean | import('vue').Ref<boolean>, shadow?: boolean | import('vue').Ref<boolean> }} [options=false]
 */
export function usePageCardShell(options = false) {
    const shell = inject(PAGE_CARD_SHELL_KEY, null)
    if (!shell) { return }

    // padding / margin 支持档位字符串，false 等价于 'none'（取消内边距 / 外边距）
    const normalizePadding = (value) => (value === false ? 'none' : value)
    const normalizeMargin = (value) => (value === false ? 'none' : value)

    const isEnabledOnly = typeof options === 'boolean' || isRef(options)
    const readEnabled = () => {
        if (isEnabledOnly) { return toValue(options) }
        return options?.enabled === undefined ? undefined : toValue(options.enabled)
    }
    const readPadding = () => {
        if (isEnabledOnly) { return undefined }
        return options?.padding === undefined ? undefined : normalizePadding(toValue(options.padding))
    }
    const readMargin = () => {
        if (isEnabledOnly) { return undefined }
        return options?.margin === undefined ? undefined : normalizeMargin(toValue(options.margin))
    }
    const readBackground = () => {
        if (isEnabledOnly) { return undefined }
        return options?.background === undefined ? undefined : toValue(options.background)
    }
    const readBorder = () => {
        if (isEnabledOnly) { return undefined }
        return options?.border === undefined ? undefined : toValue(options.border)
    }
    const readShadow = () => {
        if (isEnabledOnly) { return undefined }
        return options?.shadow === undefined ? undefined : toValue(options.shadow)
    }

    let active = false
    let saved = null

    const apply = () => {
        if (!active) { return }
        const enabled = readEnabled()
        const padding = readPadding()
        const margin = readMargin()
        const background = readBackground()
        const border = readBorder()
        const shadow = readShadow()
        if (enabled !== undefined) {
            shell.enabled.value = enabled
        } else if (saved) {
            shell.enabled.value = saved.enabled
        }
        if (padding !== undefined) {
            shell.padding.value = padding
        } else if (saved) {
            shell.padding.value = saved.padding
        }
        if (margin !== undefined) {
            shell.margin.value = margin
        } else if (saved) {
            shell.margin.value = saved.margin
        }
        if (background !== undefined) {
            shell.background.value = background
        } else if (saved) {
            shell.background.value = saved.background
        }
        if (border !== undefined) {
            shell.border.value = border
        } else if (saved) {
            shell.border.value = saved.border
        }
        if (shadow !== undefined) {
            shell.shadow.value = shadow
        } else if (saved) {
            shell.shadow.value = saved.shadow
        }
    }
    const activate = () => {
        // KeepAlive 首次挂载会同时触发 onMounted 与 onActivated，避免重复记录把已覆盖的值当成原值
        if (active) { return }
        active = true
        saved = {
            enabled: shell.enabled.value,
            padding: shell.padding.value,
            margin: shell.margin.value,
            background: shell.background.value,
            border: shell.border.value,
            shadow: shell.shadow.value
        }
        apply()
    }
    const deactivate = () => {
        if (!active) { return }
        active = false
        if (saved) {
            shell.enabled.value = saved.enabled
            shell.padding.value = saved.padding
            shell.margin.value = saved.margin
            shell.background.value = saved.background
            shell.border.value = saved.border
            shell.shadow.value = saved.shadow
            saved = null
        }
    }

    onActivated(activate)
    onDeactivated(deactivate)
    // 未使用 KeepAlive 时的兜底
    onMounted(activate)
    onBeforeUnmount(deactivate)
    watch(() => [readEnabled(), readPadding(), readMargin(), readBackground(), readBorder(), readShadow()], apply)
}
