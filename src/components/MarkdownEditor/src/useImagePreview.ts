import { ref } from 'vue'

/**
 * 预览区图片灯箱状态
 *
 * 图片地址直接取预览 DOM 里渲染好的结果（接口地址或外链原地址），
 * 按 DOM 顺序收集，支持上一张 / 下一张循环切换。
 */
export function useImagePreview(getRoot: () => HTMLElement | null) {
    const open = ref(false)
    const urls = ref<string[]>([])
    const index = ref(0)

    /** 点击某张预览图片：收集全部图片并定位到当前张；图片不在预览区返回 false */
    function openAt(img: HTMLImageElement): boolean {
        const wrapper = getRoot()
        const root = wrapper?.querySelector('.md-editor-preview') ?? wrapper
        if (!root) {
            return false
        }
        const entries = Array.from(root.querySelectorAll<HTMLImageElement>('img'))
            .map(el => ({ el, url: el.currentSrc || el.src }))
            .filter(entry => Boolean(entry.url))
        const at = entries.findIndex(entry => entry.el === img)
        if (at < 0) {
            return false
        }
        urls.value = entries.map(entry => entry.url)
        index.value = at
        open.value = true
        return true
    }

    function close() {
        open.value = false
        urls.value = []
        index.value = 0
    }

    return { open, urls, index, openAt, close }
}
