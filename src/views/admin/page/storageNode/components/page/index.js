import useTable from './table'
import useForm from './form'
import { reactive } from 'vue'

export default function({ gridRef }) {
    const permission = {
        add: true,
        edit: true,
        remove: true,
        test: true,
        reconcile: true
    }

    const pageData = reactive({})
    const formConfig = useForm()
    const defaultTable = useTable({ permission, pageData, gridRef })

    const pageOption = {
        query: true,
        formConfig,
        createLoad: true,
        // 位于系统配置页内 TAB 中，保留外层页面级 CardShell（白底卡片与分段标签同一容器）
        keepPageShell: true,
        actions: [],
        tableConfig: [defaultTable]
    }

    return {
        pageData,
        pageOption
    }
}
