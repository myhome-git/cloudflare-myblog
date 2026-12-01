import { h, resolveComponent } from 'vue'
import useTableActions from '@/hooks/useTableActions'
import useGrid from '@/hooks/useGrid'
import { showModal } from '@/hooks/useModal'
import api from './api'
import ModalView from './modal/view.vue'

/** 事件结果 → 展示文案与颜色 */
const RESULT_MAP = {
    received: { label: '已接收', color: 'blue' },
    handled: { label: '已处理', color: 'green' },
    duplicated: { label: '重复', color: 'default' },
    rejected: { label: '未匹配', color: 'orange' },
    error: { label: '异常', color: 'red' }
}

export default function({ permission, pageData, gridRef }) {
    const tabKey = 'table'
    useGrid({ ref: gridRef, tabKey })

    const tableAction = useTableActions({
        permission,
        actions: [
            {
                title: '查看报文',
                code: 'edit',
                onClick(row) {
                    return showModal(
                        ModalView,
                        { data: row },
                        { status: 'view', title: '回调报文', width: 720, height: '60vh' }
                    )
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
            title: '渠道',
            field: 'channel',
            width: '100px'
        },
        {
            title: '结果',
            field: 'result',
            width: '110px',
            slots: {
                default({ row }) {
                    const item = RESULT_MAP[row.result] || { label: row.result || '-', color: 'default' }
                    return h(resolveComponent('a-tag'), { color: item.color }, () => item.label)
                }
            }
        },
        {
            title: '订单号',
            field: 'out_trade_no',
            align: 'left',
            minWidth: 180
        },
        {
            title: '事件 key',
            field: 'event_key',
            align: 'left',
            minWidth: 220,
            slots: {
                default({ row }) {
                    const text = String(row.event_key || '')
                    return text.length > 18 ? `${text.slice(0, 18)}…` : text
                }
            }
        },
        {
            title: '接收时间',
            field: 'create_time',
            width: '160px'
        }
    ]

    const syncCol = ref([])
    const columns = computed(() => {
        const permissionTableAction = tableAction.show ? [{ ...tableAction }] : []
        return beforeColumns.concat(unref(syncCol).concat(permissionTableAction))
    })

    return {
        title: '支付回调',
        tabKey,
        permission,
        actions: [],
        columns,
        data: (params = {}) => {
            return api.page({ ...params, ...pageData })
        }
    }
}