import { unref } from 'vue'
import { getType } from '@/utils/utils'
import useTileWindow from './useTileWindow'

/**
 * 表格数据加载
 * - processData：支持「数据获取函数」与「静态数据」两种模式
 * - handleReload / handlePageChange / updateEmptyTop
 * - 平铺模式（isTileView）无分页组件：按页请求，数据窗口由 useTileWindow 维护（最多 3 页缓存，
 *   滚动接近窗口边缘时续接上一页 / 下一页，按绝对行号锚定滚动位置）
 */
export default function useTableData({ props, xGrid, pager, data, errorAlert, loaded, emptyTop, defaultOption, getGridOption, isTileView }) {
    const tileWindow = useTileWindow({ getGridOption, pager, data, isTileView })
    // 数据代次：整表重新加载后自增，用于丢弃过期响应
    let dataSeq = 0

    function handlePageChange(page, pageSize) {
        // 平铺模式没有分页组件，分页变化只可能来自列表模式
        if (isTileView?.value) {
            return
        }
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
            dataSeq += 1
            const seq = dataSeq
            if (isTileView?.value) {
                // 平铺模式：重置滑动窗口，从第一页重新加载
                pager.pageIndex = 1
                tileWindow.reset()
            }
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
                            pager.total = res.total
                            if (isTileView?.value) {
                                if (seq === dataSeq) {
                                    tileWindow.applyFirstPage(res.content)
                                }
                            } else {
                                data.value = res.content
                            }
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
        updateEmptyTop,
        tileWindowOffset: tileWindow.windowOffset,
        tileLoadingPrev: tileWindow.loadingOlder,
        tileLoadingNext: tileWindow.loadingNewer,
        handleTileEdge: tileWindow.handleEdge
    }
}
