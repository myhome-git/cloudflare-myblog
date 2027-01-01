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
