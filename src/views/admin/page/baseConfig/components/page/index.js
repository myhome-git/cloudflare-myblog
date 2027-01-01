import { reactive } from 'vue'
import useTable from './table'
import useForm from './form'

/**
 * 基础配置页（系统配置 → 基础配置）
 *
 * tb_system 键值表的分页查询与增删改，type + key 联合唯一。
 */
export default function({ gridRef }) {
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
