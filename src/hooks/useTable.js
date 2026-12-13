import { unref, computed, ref } from 'vue'

export default function useTable(option) {
    if (!option.ref) {
        throw new Error('is not ref')
    }

    const tabKey = option.tabKey
    // 支持 tabKey 分组，也支持直接传入单个 ref
    const tableRef = tabKey ? ref({ [tabKey]: option.ref }) : option.ref

    // 获取当前表格实例（返回自身，与 useGrid.getTable() 返回值风格一致）
    const getTable = () => {
        try {
            return tabKey ? unref(tableRef)[tabKey] : unref(tableRef)
        } catch {
            return null
        }
    }

    // 当前表格的复选框数据
    const checkboxData = computed(() => {
        const table = getTable()
        return table?.ref?.getCheckboxRecords?.() ?? []
    })

    // 当前表格的单选数据
    const checkRadioData = computed(() => {
        const table = getTable()
        return table?.ref?.getRadioRecord?.() ?? null
    })

    // 当前表格的数据
    // Table 组件已暴露 data ref，需要手动解包
    const tableData = computed(() => {
        const table = getTable()
        return unref(table?.data) ?? []
    })

    // 当前表格数据长度
    const getDataLength = () => {
        return tableData.value.length
    }

    // 重新加载当前表格
    const reload = function() {
        const table = getTable()
        return table?.reload?.() ?? Promise.resolve([])
    }

    // 回到第一页（搜索条件变化后配合 reload 使用）
    const resetPage = function() {
        const table = getTable()
        return table?.resetPage?.()
    }

    // 设置复选框选中数据
    const setCheckboxData = function(data, key) {
        const table = getTable()
        const grid = table?.ref
        if (grid) {
            // 获取 grid 中所有行，按 route_id 匹配
            if (!key) {
                return grid.setCheckboxRow(data || [], true)
            }
            const allRows = grid?.getTableData?.()?.fullData ?? []
            const rowsToCheck = allRows.filter(row => data.some(d => d[key] === row[key]))
            grid?.setCheckboxRow(rowsToCheck, true)
        }
    }

    return {
        getTable,
        reload,
        resetPage,
        checkboxData,
        checkRadioData,
        tableData,
        getDataLength,
        setCheckboxData
    }
}