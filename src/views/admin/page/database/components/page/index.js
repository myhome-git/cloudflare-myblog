import useTable from './table'
import useForm from './form'
import { reactive } from 'vue'
import { loadStorageNodes } from '@/hooks/useStorageNodePicker'

export default function({ gridRef }) {
    // 备份是本页特有的工具栏动作，权限位一起放开
    const permission = {
        backup: true,
        download: true,
        remove: true
    }

    // 页面初始化时拉取一次云存储节点选项，备份弹窗只接收缓存结果
    loadStorageNodes(true)

    const pageData = reactive({})
    const formConfig = useForm()
    const defaultTable = useTable({ permission, pageData, gridRef })

    const pageOption = {
        query: true,
        formConfig,
        // 保留外层页面卡片，搜索区/表格区卡片嵌套在其中
        keepPageShell: true,
        createLoad: true,
        actions: [],
        tableConfig: [defaultTable]
    }

    return {
        pageData,
        pageOption
    }
}
