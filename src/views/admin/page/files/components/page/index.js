import useTable from './table'
import useForm from './form'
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