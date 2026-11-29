import useTable from './table'
import useForm from './form'
import { reactive } from 'vue'

export default function({ gridRef }) {
    // 备份是本页特有的工具栏动作，权限位一起放开
    const permission = {
        backup: true,
        download: true,
        remove: true
    }

    const pageData = reactive({})
    const formConfig = useForm()
    const defaultTable = useTable({ permission, pageData, gridRef })

    const pageOption = {
        query: true,
        formConfig,
        createLoad: true,
        actions: [],
        tableConfig: [defaultTable]
    }

    return {
        pageData,
        pageOption
    }
}