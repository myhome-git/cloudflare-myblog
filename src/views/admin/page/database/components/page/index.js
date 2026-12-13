import useTable from './table'
import { reactive } from 'vue'

export default function({ gridRef }) {
    // 备份是本页特有的工具栏动作，权限位一起放开
    const permission = {
        backup: true,
        download: true,
        remove: true
    }

    const pageData = reactive({})
    const defaultTable = useTable({ permission, pageData, gridRef })

    /**
     * 不渲染查询区
     *
     * 备份文件名是「时间戳-随机数」，备份条目通常也就几条，
     * 按名模糊搜没有实际用处，还固定占掉一行高度；query 关掉后
     * c-grid 连「查询 / 重置」一起不渲染。
     * 后端 POST /page 的 searchText 仍可用，将来要加回来改这一行即可。
     */
    const pageOption = {
        query: false,
        createLoad: true,
        actions: [],
        tableConfig: [defaultTable]
    }

    return {
        pageData,
        pageOption
    }
}
