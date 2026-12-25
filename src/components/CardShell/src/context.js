import { inject, provide } from 'vue'

const CARD_SHELL_CONTEXT_KEY = Symbol('c-card-shell-context')

/**
 * 由 CardShell 调用：向子树标记当前是否处于普通卡片内
 * 布局层页面级 CardShell（tab-page-shell）不算嵌套，Grid 可在其内部生成卡片
 * @param {boolean} isInner 是否为普通卡片（非页面级外壳）
 */
export function provideCardShellContext(isInner) {
    provide(CARD_SHELL_CONTEXT_KEY, isInner)
}

/**
 * 子组件调用：判断是否已处于普通 CardShell 内
 * @returns {boolean}
 */
export function useInCardShell() {
    return inject(CARD_SHELL_CONTEXT_KEY, false)
}
