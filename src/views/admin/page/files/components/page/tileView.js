import { h, ref } from 'vue'
import TileCard from './TileCard.vue'

/** 视图模式持久化键：list 列表模式（默认）/ tile 平铺模式（虚拟滚动） */
const VIEW_MODE_KEY = 'admin-file-view-mode'

function loadViewMode() {
    try {
        return localStorage.getItem(VIEW_MODE_KEY) === 'tile' ? 'tile' : 'list'
    } catch {
        return 'list'
    }
}

/**
 * 文件管理视图模式（localStorage 记忆）
 * @returns {{ viewMode: object, setViewMode: Function }}
 */
export function useFileViewMode() {
    const viewMode = ref(loadViewMode())

    function setViewMode(mode) {
        const next = mode === 'tile' ? 'tile' : 'list'
        viewMode.value = next
        try {
            localStorage.setItem(VIEW_MODE_KEY, next)
        } catch {
            // 隐私模式等场景写入失败时仅本次会话生效
        }
    }

    return { viewMode, setViewMode }
}

/**
 * 平铺模式卡片渲染（由表格组件 VirtualTileGrid 调用）
 * @param {object} row 文件/文件夹行
 */
export function renderTileCard(row) {
    return h(TileCard, { row })
}
