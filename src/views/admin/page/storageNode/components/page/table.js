import { h, ref, computed, unref, resolveComponent } from 'vue'
import { ElMessage } from 'element-plus'
import useTableActions from '@/hooks/useTableActions'
import useGrid from '@/hooks/useGrid'
import { showModal } from '@/hooks/useModal'
import { formatCapacity } from '@/hooks/useUploadFile'
import api from './api'
import ModalAdd from './modal/add.vue'

export default function({ permission, pageData, gridRef }) {
    const tabKey = 'table'
    const { getTable } = useGrid({ ref: gridRef, tabKey })
    const { reload, checkboxData } = getTable(tabKey)

    const tableAction = useTableActions({
        permission,
        actions: [
            {
                title: '测试连接',
                code: 'test',
                onClick(row) {
                    return api.test({ id: row.id }).then((res) => {
                        const result = res?.result || {}
                        ElMessage.success(`连接成功：桶内已有 ${result.objects || 0} 个对象`)
                    }).catch(() => {})
                }
            },
            {
                title: '对账',
                code: 'reconcile',
                onClick(row) {
                    return api.reconcile({ id: row.id }).then((res) => {
                        const result = res?.result || {}
                        const record = result.record || {}
                        const real = result.real || {}
                        ElMessage({
                            message: `「${result.nodeName}」记录值 ${formatCapacity(record.bytes)}（${record.objects} 个对象），`
                                + `真实值 ${formatCapacity(real.bytes)}（${real.objects} 个对象）`,
                            duration: 6000,
                            showClose: true
                        })
                    }).catch(() => {})
                }
            },
            {
                title: '编辑',
                code: 'edit',
                onClick(row) {
                    return showModal(
                        ModalAdd,
                        { data: row },
                        { status: 'edit', title: '编辑云存储节点', width: 760, height: 'auto' }
                    ).then(() => {
                        reload()
                    })
                }
            },
            {
                title: '删除',
                code: 'remove',
                onClick(row) {
                    return api.delete([row.id]).then(() => {
                        reload()
                    })
                }
            }
        ]
    })

    const beforeColumns = [
        {
            type: 'checkbox',
            fixed: 'left'
        },
        {
            type: 'seq',
            title: '序号',
            fixed: 'left'
        },
        {
            title: '节点名称',
            field: 'name',
            align: 'left'
        },
        {
            title: '账户 ID',
            field: 'account_id',
            align: 'left'
        },
        {
            title: '存储桶',
            field: 'bucket_name',
            align: 'left'
        },
        {
            title: '公开访问域名',
            field: 'base_url',
            align: 'left'
        },
        {
            title: '容量使用',
            field: 'usage',
            minWidth: 220,
            slots: {
                default({ row }) {
                    const usage = row.usage || {}
                    const text = usage.limited
                        ? `${formatCapacity(usage.used)} / ${formatCapacity(usage.max)}`
                        : `${formatCapacity(usage.used)}（不限）`
                    const children = [h('div', { style: { fontSize: '12px', lineHeight: '1.4' } }, text)]
                    if (usage.limited) {
                        children.push(h(resolveComponent('el-progress'), {
                            percentage: usage.percent || 0,
                            strokeWidth: 6,
                            showText: false,
                            status: (usage.percent || 0) >= 90 ? 'exception' : undefined,
                            style: { marginTop: '4px' }
                        }))
                    }
                    return h('div', children)
                }
            }
        },
        {
            title: '允许备份',
            field: 'allow_backup',
            width: 90,
            slots: {
                default({ row }) {
                    const allow = Number(row.allow_backup) === 1
                    return h(resolveComponent('el-tag'), {
                        type: allow ? 'success' : 'info',
                        size: 'small'
                    }, () => (allow ? '是' : '否'))
                }
            }
        },
        {
            title: '状态',
            field: 'status',
            width: 90,
            slots: {
                default({ row }) {
                    const active = Number(row.status) === 1
                    return h(resolveComponent('el-tag'), {
                        type: active ? 'success' : 'info',
                        size: 'small'
                    }, () => (active ? '启用' : '停用'))
                }
            }
        },
        {
            title: '排序',
            field: 'sort',
            width: 80
        }
    ]

    const syncCol = ref([])
    const columns = computed(() => {
        const permissionTableAction = tableAction.show ? [{ ...tableAction }] : []
        return beforeColumns.concat(unref(syncCol).concat(permissionTableAction))
    })

    return {
        title: '云存储节点',
        tabKey,
        permission,
        actions: [
            {
                title: '新增节点',
                code: 'add',
                onClick() {
                    return showModal(
                        ModalAdd,
                        { data: {} },
                        { status: 'add', title: '新增云存储节点', width: 760, height: 'auto' }
                    ).then(() => {
                        reload()
                    })
                }
            },
            {
                title: '批量删除',
                code: 'remove',
                options: {
                    disabled() {
                        return unref(checkboxData).length < 1
                    }
                },
                onClick() {
                    return api.delete(unref(checkboxData).map((item) => item.id)).then(() => {
                        reload()
                    })
                }
            }
        ],
        columns,
        data: (params = {}) => {
            return api.page({ ...params, ...pageData }).then((res) => {
                return { content: res?.content || [], total: res?.total || 0 }
            })
        }
    }
}
