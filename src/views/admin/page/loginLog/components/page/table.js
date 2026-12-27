import { h, resolveComponent } from 'vue'
import useGrid from '@/hooks/useGrid'
import api from './api'

export default function({ permission, pageData, gridRef }) {
    const tabKey = 'table'
    const { getTable } = useGrid({ ref: gridRef, tabKey })
    getTable(tabKey)

    const beforeColumns = [
        {
            type: 'seq',
            title: '序号',
            fixed: 'left'
        },
        {
            title: '登录时间',
            field: 'create_time'
        },
        {
            title: '管理员ID',
            field: 'admin_id'
        },
        {
            title: '用户名',
            field: 'username'
        },
        {
            title: '登录状态',
            field: 'login_status',
            slots: {
                default: ({ row }) => {
                    const status = row.login_status
                    const success = status === 1 || status === '1'
                    return h(resolveComponent('el-tag'), {
                        type: success ? 'success' : 'danger'
                    }, () => success ? '成功' : '失败')
                }
            }
        },
        {
            title: '登录信息',
            field: 'login_message',
            align: 'left',
            showOverflow: 'tooltip'
        },
        {
            title: '登录IP',
            field: 'login_ip',
            align: 'left',
            showOverflow: 'tooltip'
        },
        {
            title: '客户端',
            field: 'user_agent',
            align: 'left',
            showOverflow: 'tooltip'
        },
        {
            title: '登录来源',
            field: 'login_source',
            align: 'left',
            showOverflow: 'tooltip'
        }
    ]

    const syncCol = ref([])
    const columns = computed(() => {
        return beforeColumns.concat(unref(syncCol))
    })

    return {
        title: '登录日志',
        tabKey,
        permission,
        actions: [],
        columns,
        data: (params = {}) => {
            return api.page({ ...params, ...pageData })
        }
    }
}
