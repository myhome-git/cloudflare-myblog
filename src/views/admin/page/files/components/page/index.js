import useTable from './table'
import { reactive } from 'vue'

export default function({ gridRef }) {
    const permission = {
        add: true,
        copy: true,
        view: true,
        fileDownload: true,
        edit: true,
        rename: true,
        remove: true
    }

    const pageData = reactive({})
    const defaultTable = useTable({ permission, pageData, gridRef })

    /**
     * 查询区不再单独占一行
     *
     * 搜索框并进了表格工具栏（见 table.js 的 search 配置），
     * 这里把 c-grid 自带的「搜索文件 + 查询 / 重置」整行关掉。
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
