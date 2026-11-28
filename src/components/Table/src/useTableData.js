import { unref } from 'vue'
import { getType } from '@/utils/utils'

/**
 * 表格数据加载
 * - processData：支持「数据获取函数」与「静态数据」两种模式
 * - handleReload / handlePageChange / updateEmptyTop
 */
export default function useTableData({ props, xGrid, pager, data, errorAlert, loaded, emptyTop, defaultOption, getGridOption }) {
    function handlePageChange(page, pageSize) {
        pager.pageIndex = page
        pager.pageSize = pageSize
        processData()
    }

    function updateEmptyTop() {
        requestAnimationFrame(() => {
            const headerEl = document.querySelector('.vxe-table--header-wrapper')
            if (headerEl) {
                emptyTop.value = (headerEl.offsetHeight) + 'px'
            }
        })
    }

    function processData(obj) {
        const rawData = obj || getGridOption().data
        if (getType(rawData) === 'function') {
            defaultOption.loading = true
            return rawData({ ...pager }).then((res) => {
                errorAlert.message = ''
                if (Array.isArray(res)) {
                    return new Promise((resolve) => {
                        requestAnimationFrame(() => {
                            data.value = res
                            unref(xGrid)?.recalculate?.()?.then?.(() => {
                                updateEmptyTop()
                                resolve(res)
                            }) ?? resolve(res)
                        })
                    })
                } if (getType(res) === 'object') {
                    return new Promise((resolve) => {
                        requestAnimationFrame(() => {
                            data.value = res.content
                            pager.total = res.total
                            unref(xGrid)?.recalculate?.()?.then?.(() => {
                                updateEmptyTop()
                                resolve(res)
                            }) ?? resolve(res)
                        })
                    })
                }
                return []
            }).catch((err) => {
                requestAnimationFrame(() => {
                    data.value = []
                })
                const status = err?.response?.status || err.status
                const statusText = err?.response?.statusText || err.statusText
                const detail = status ? `[ ${status} ${statusText || ''} ${Date.now()} ]`.trim() : ''
                errorAlert.message = `${detail} ${err?.message || err?.msg || '请求失败'}`.trim()
                errorAlert.type = 'error'
            }).finally(() => {
                loaded.value = true
                defaultOption.loading = false
            })
        }
        loaded.value = true
        return unref(xGrid)?.loadData(rawData || []).then(() => {
            updateEmptyTop()
        })
    }

    function handleReload() {
        if (props.reload) {
            return props.reload()
        }
        return processData()
    }

    return {
        processData,
        handleReload,
        handlePageChange,
        updateEmptyTop
    }
}