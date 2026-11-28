import { unref, computed } from 'vue'
import useTable from './useTable'

export default function useGrid(option) {
    if (!option.ref || !option.tabKey) {
        throw new Error('is not ref or tabKey is not')
    }
    const gridRef = option.ref

    // 缓存 useTable 实例，避免重复初始化
    const tableInstances = {}

    // 获取单个表格实例，返回 useTable 实例对象（与单独使用 useTable 一致）
    // 通过 computed 动态解析 grid.getTable(key)，grid 挂载后自动拿到真实 Table 实例
    const getTable = (key) => {
        if (!tableInstances[key]) {
            const tableRef = computed(() => {
                const grid = unref(gridRef)
                if (!grid) {
                    return null
                }
                return grid.getTable?.(key) ?? null
            })
            tableInstances[key] = useTable({ ref: tableRef })
        }
        return tableInstances[key]
    }

    // 获取所有表格实例（对象形式）
    const getAllTables = () => {
        const grid = unref(gridRef)
        if (!grid) {
            return {}
        }
        const refs = grid.tableRefs || {}
        return Object.fromEntries(
            Object.keys(refs).map(k => [k, getTable(k)])
        )
    }

    // reload 所有表格（与 Grid 组件 onHandleQuery 行为一致）
    const reload = function() {
        const grid = unref(gridRef)
        if (!grid) {
            return Promise.resolve([])
        }
        const refs = grid.tableRefs || {}
        return Promise.all(Object.values(refs).map(t => t?.reload?.()))
    }

    return {
        getTable,
        getAllTables,
        reload
    }
}