/* eslint-disable no-unused-vars -- 本文件含函数类型签名；参数名会被基础规则误判 */
import { ref } from 'vue'

/**
 * 标签页拖拽排序
 *
 * 放下时只调用传入的 moveTag，重排逻辑仍由 stores/tagsView 负责。
 */
export default function useTabDrag(moveTag: (from: string, to: string) => void) {
    const dragFromPath = ref<string | null>(null)
    const dragOverPath = ref<string | null>(null)

    /** 拖拽开始：常驻标签（meta.fix）不允许拖动 */
    function onDragStart(event: DragEvent, path: string, fixed?: boolean) {
        if (fixed) {
            event.preventDefault()
            return
        }
        dragFromPath.value = path
        if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move'
            event.dataTransfer.setData('text/plain', path)
        }
    }

    /** 拖拽经过（事件委托，覆盖整个标签栏包括关闭按钮区域） */
    function onTabBarDragOver(event: DragEvent) {
        if (!dragFromPath.value) { return }
        const tabEl = (event.target as HTMLElement).closest('.el-tabs__item')
        if (!tabEl) { return }
        const tabSpan = tabEl.querySelector<HTMLElement>('.tabs-tab-span')
        const path = tabSpan?.dataset.path
        if (!path) { return }

        dragOverPath.value = path
        if (event.dataTransfer) {
            event.dataTransfer.dropEffect = 'move'
        }
    }

    /** 拖拽放下（事件委托） */
    function onTabBarDrop() {
        if (!dragFromPath.value || !dragOverPath.value) {
            dragFromPath.value = null
            dragOverPath.value = null
            return
        }
        if (dragFromPath.value !== dragOverPath.value) {
            moveTag(dragFromPath.value, dragOverPath.value)
        }
        dragFromPath.value = null
        dragOverPath.value = null
    }

    /** 拖拽结束 */
    function onDragEnd() {
        dragFromPath.value = null
        dragOverPath.value = null
    }

    return { onDragStart, onTabBarDragOver, onTabBarDrop, onDragEnd }
}
