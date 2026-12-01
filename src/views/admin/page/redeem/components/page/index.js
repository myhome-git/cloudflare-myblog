import useTable from './table'
import useForm from './form'
import { reactive } from 'vue'

export default function({ gridRef }) {
    // 本工程没有权限系统：按钮权限位一律写 true，漏写会导致整排按钮消失
    const permission = {
        add: true,
        edit: true,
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