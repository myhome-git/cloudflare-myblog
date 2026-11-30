import { h, resolveComponent } from 'vue'
import { message } from 'ant-design-vue'
import useTableActions from '@/hooks/useTableActions'
import useGrid from '@/hooks/useGrid'
import api from './api'

/** 订单状态 → 展示文案与颜色 */
const STATUS_MAP = {
    pending: { label: '待支付', color: 'orange' },
    paid: { label: '已支付', color: 'green' },
    closed: { label: '已关闭', color: 'default' },
    refunded: { label: '已退款', color: 'red' }
}

export default function({ permission, pageData, gridRef }) {
    const tabKey = 'table'
    const { getTable } = useGrid({ ref: gridRef, tabKey })
    const { reload } = getTable(tabKey)

    const tableAction = useTableActions({
        permission,
        actions: [
            {
                title: '补单',
                code: 'edit',
                onClick(row) {
                    if (row.status !== 'pending') {
                        message.info('只有待支付订单可以补单')
                        return Promise.resolve()
                    }
                    return api.complete({ id: row.id }).then(() => {
                        message.success('补单完成')
                        reload()
                    })
                }
            },
            {
                title: '关闭',
                code: 'remove',
                onClick(row) {
                    if (row.status !== 'pending') {
                        message.info('只有待支付订单可以关闭')
                        return Promise.resolve()
                    }
                    return api.close({ id: row.id }).then(() => {
                        reload()
                    })
                }
            }
        ]
    })

    const beforeColumns = [
        {
            type: 'seq',
            title: '序号',
            fixed: 'left'
        },
        {
            title: 'ID',
            field: 'id',
            width: '80px'
        },
        {
            title: '订单号',
            field: 'out_trade_no',
            align: 'left',
            minWidth: 190
        },
        {
            title: '读者邮箱',
            field: 'reader_email',
            align: 'left',
            minWidth: 170
        },
        {
            title: '文章',
            field: 'title',
            align: 'left',
            minWidth: 200
        },
        {
            title: '金额',
            field: 'amount',
            width: '100px',
            slots: {
                default({ row }) {
                    return `¥${((Number(row.amount) || 0) / 100).toFixed(2)}`
                }
            }
        },
        {
            title: '渠道',
            field: 'channel',
            width: '100px'
        },
        {
            title: '状态',
            field: 'status',
            width: '100px',
            slots: {
                default({ row }) {
                    const item = STATUS_MAP[row.status] || { label: row.status || '-', color: 'default' }
                    return h(resolveComponent('a-tag'), { color: item.color }, () => item.label)
                }
            }
        },
        {
            title: '创建时间',
            field: 'create_time',
            width: '160px'
        },
        {
            title: '支付时间',
            field: 'pay_time',
            width: '160px'
        }
    ]

    const syncCol = ref([])
    const columns = computed(() => {
        const permissionTableAction = tableAction.show ? [{ ...tableAction }] : []
        return beforeColumns.concat(unref(syncCol).concat(permissionTableAction))
    })

    return {
        title: '订单',
        tabKey,
        permission,
        actions: [],
        columns,
        data: (params = {}) => {
            return api.page({ ...params, ...pageData })
        }
    }
}