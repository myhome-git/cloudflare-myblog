import { computed, nextTick, ref, watch } from 'vue'

/**
 * 表格平铺模式（虚拟滚动）
 * - 视图模式由页面通过 gridOption.viewMode（ref）传入，默认 list
 * - 勾选状态以 selectedKeys 为准，同时同步给 vxe 表格（列表模式与操作按钮共用）
 * - 工具栏直接复用列表模式的 toolbarConfig 渲染函数
 */
export default function useTileView({ props, actions, xGrid, data, isTileView, processData, pager }) {
    const tileKeyField = computed(() => props.gridOption?.['row-config']?.keyField || 'id')
    const selectedKeys = ref([])

    const toolbarButtonsRender = () => actions.toolbarConfig.slots.buttons()
    const toolbarToolsRender = () => actions.toolbarConfig.slots.tools()

    function getRowKey(row) {
        return row?.[tileKeyField.value]
    }

    /** 从 vxe 表格读回当前勾选行的 key（列表模式勾选后调用） */
    function syncSelectedKeys() {
        const rows = xGrid.value?.getCheckboxRecords?.() || []
        selectedKeys.value = rows.map(getRowKey)
    }

    /**
     * 数据替换/追加后按 selectedKeys 恢复勾选，并剔除当前数据中已不存在的 key
     * 用于切换视图、翻页、平铺模式追加下一页时保留勾选
     */
    function restoreSelection() {
        const rows = data.value || []
        const keySet = new Set(selectedKeys.value)
        const presentKeys = new Set()
        const rowsToCheck = []
        rows.forEach((row) => {
            const key = getRowKey(row)
            presentKeys.add(key)
            if (keySet.has(key)) {
                rowsToCheck.push(row)
            }
        })
        if (rowsToCheck.length > 0) {
            xGrid.value?.setCheckboxRow?.(rowsToCheck, true)
        }
        selectedKeys.value = selectedKeys.value.filter((key) => presentKeys.has(key))
    }

    function tileRenderItem(row) {
        return props.gridOption?.tileRender?.(row) ?? null
    }

    function handleTileClick(row) {
        const key = getRowKey(row)
        const checked = !selectedKeys.value.includes(key)
        xGrid.value?.setCheckboxRow?.([row], checked)
        syncSelectedKeys()
    }

    function handleTileDblclick(row) {
        props.gridOption?.tileDblclick?.(row)
    }

    // 数据变化（翻页 / 刷新 / 切换文件夹 / 追加下一页）后恢复勾选状态
    watch(data, () => {
        nextTick(() => {
            restoreSelection()
            // vxe 内部数据更新可能晚于当前 tick，再补一次恢复
            setTimeout(restoreSelection, 0)
        })
    })

    // 切换视图：两个视图各自从第一页重新加载，勾选按 key 恢复
    watch(isTileView, (val, oldVal) => {
        if (val === oldVal) {
            return
        }
        // 离开列表模式前先把列表里的勾选读进 selectedKeys
        if (val) {
            syncSelectedKeys()
        }
        pager.pageIndex = 1
        Promise.resolve(processData()).then(() => {
            // 数据加载完成后再按 key 恢复一次勾选（此时 vxe 表格数据已就绪）
            nextTick(restoreSelection)
            if (!val) {
                nextTick(() => {
                    xGrid.value?.recalculate?.(true)
                })
            }
        }).catch(() => {})
    })

    return {
        tileKeyField,
        selectedKeys,
        syncSelectedKeys,
        toolbarButtonsRender,
        toolbarToolsRender,
        tileRenderItem,
        handleTileClick,
        handleTileDblclick
    }
}
