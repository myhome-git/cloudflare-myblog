/**
 * 表单项配置的 antd → Element 适配
 *
 * 各业务页的 formConfig 之前是按 antd 的字段名写的，
 * 迁移到 Element Plus 后统一在渲染前剔除 antd 专有键，
 * 避免它们变成无意义的 DOM 属性。
 */

import { unref } from 'vue'

/** 配置项允许写成函数/ref，这里统一求值 */
export function toObject<T>(obj: T): T {
    if (typeof obj === 'function') {
        return (obj as unknown as () => T)()
    }
    return unref(obj) as T
}

/** 递归求值：处理 options 里嵌套的 ref / 函数 */
export function deepResolve(value: unknown): unknown {
    const resolved = toObject(value)
    if (resolved && typeof resolved === 'object' && !Array.isArray(resolved)) {
        const source = resolved as Record<string, unknown>
        const result: Record<string, unknown> = {}
        for (const key of Object.keys(source)) {
            result[key] = deepResolve(source[key])
        }
        return result
    }
    return resolved
}

/** antd 专有、Element 无对应属性的配置键 */
const ANTD_ONLY_OPTION_KEYS = [
    'addonBefore',
    'addonAfter',
    'bordered',
    'showCount',
    'enterButton',
    'listType',
    'autoUpload',
    'maxCount',
    'slotButton',
    'action',
    'onBeforeUpload',
    'variant'
]

/** 去掉 antd 专有键，返回可安全 v-bind 到 Element 控件的配置 */
export function toElementFieldOptions(raw: Record<string, unknown> | null | undefined): Record<string, unknown> {
    const source: Record<string, unknown> = { ...(raw || {}) }
    ANTD_ONLY_OPTION_KEYS.forEach((key) => { delete source[key] })
    // antd 的 allowClear 映射为 Element 的 clearable（各业务页历史写法仍生效）
    if (source.clearable === undefined && raw?.allowClear !== undefined) {
        source.clearable = !!raw.allowClear
    }
    delete source.allowClear
    return source
}

/** antd `addonBefore`（前置标签）→ Element 的 `#prepend` 插槽 */
export function getAddonBefore(raw: Record<string, unknown> | null | undefined): string {
    const value = raw?.addonBefore
    if (value === false || value === undefined || value === null || value === '') { return '' }
    return String(value)
}
