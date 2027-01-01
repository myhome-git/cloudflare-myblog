import { computed, reactive, ref } from 'vue'
import { getType } from '@/utils/utils'

/** 平铺模式缓存窗口最大页数（3 页 × 每页 50 条 = 150 条） */
const MAX_PAGES = 3

/**
 * 平铺模式滑动窗口（参考推送日志面板的缓存窗口模型）
 * - 缓存窗口最多 3 页，续接按页（1 页 = 50 条），与已有页有重叠按页去重
 * - 用「绝对行号」offset 表示窗口首条在全部数据中的位置（首页含文件夹行，后续每页 pageSize 条）
 * - 滚动接近窗口边缘时续接上一页 / 下一页，超出容量裁掉离新页最远的一页
 */
export default function useTileWindow({ getGridOption, pager, data, isTileView }) {
    const pages = ref({}) // page -> rows
    const pending = reactive({}) // page -> 请求代次
    const folderCount = ref(0) // 首页文件夹行数（仅首页插入文件夹）
    let seq = 0

    const pageSize = computed(() => Number(pager.pageSize) || 50)

    const pageCount = computed(() => {
        const total = Number(pager.total) || 0
        return total > 0 ? Math.ceil(total / pageSize.value) : 0
    })

    const loadedPages = computed(() => Object.keys(pages.value).map(Number).sort((a, b) => a - b))
    const firstPage = computed(() => loadedPages.value[0] || 0)
    const lastPage = computed(() => loadedPages.value[loadedPages.value.length - 1] || 0)

    /** 窗口首条数据的绝对行号（用于滚动锚定） */
    const windowOffset = computed(() => {
        if (!firstPage.value) {
            return 0
        }
        return folderCount.value + (firstPage.value - 1) * pageSize.value
    })

    const loadingOlder = computed(() => !!firstPage.value && firstPage.value > 1 && !!pending[firstPage.value - 1])
    const loadingNewer = computed(() => !!lastPage.value && lastPage.value < pageCount.value && !!pending[lastPage.value + 1])

    /** 按页序拼接窗口数据 */
    function buildWindow() {
        const rows = []
        loadedPages.value.forEach((page) => {
            rows.push(...(pages.value[page] || []))
        })
        data.value = rows
    }

    /** 超出容量时裁掉离新页最远的一页：追加更新页裁最旧页，前置更旧页裁最新页 */
    function trimWindow(side) {
        const list = loadedPages.value
        if (list.length <= MAX_PAGES) {
            return
        }
        const drop = side === 'newer' ? list[0] : list[list.length - 1]
        const next = { ...pages.value }
        delete next[drop]
        pages.value = next
    }

    function fetchPage(page, side) {
        const rawData = getGridOption().data
        if (getType(rawData) !== 'function' || pending[page]) {
            return Promise.resolve()
        }
        const current = seq
        pending[page] = current
        return rawData({ ...pager, pageIndex: page }).then((res) => {
            if (!isTileView?.value || current !== seq) {
                return
            }
            if (getType(res) === 'object' && Array.isArray(res.content)) {
                pager.total = res.total
                if (page === 1) {
                    folderCount.value = res.content.filter((row) => row?.isFolder).length
                }
                pages.value = { ...pages.value, [page]: res.content }
                trimWindow(side)
                buildWindow()
            }
        }).catch(() => {}).finally(() => {
            if (pending[page] === current) {
                delete pending[page]
            }
        })
    }

    function ensureOlder() {
        if (!isTileView?.value || !firstPage.value || firstPage.value <= 1) {
            return
        }
        const page = firstPage.value - 1
        if (!pending[page]) {
            fetchPage(page, 'older')
        }
    }

    function ensureNewer() {
        if (!isTileView?.value || !lastPage.value || lastPage.value >= pageCount.value) {
            return
        }
        const page = lastPage.value + 1
        if (!pending[page]) {
            fetchPage(page, 'newer')
        }
    }

    /** 滚动接近窗口边缘：按方向续接上一页 / 下一页 */
    function handleEdge(side) {
        if (side === 'older') {
            ensureOlder()
        } else if (side === 'newer') {
            ensureNewer()
        }
    }

    /** 重置窗口（刷新 / 搜索 / 切换文件夹 / 切换视图）：丢弃在途响应并清空缓存 */
    function reset() {
        seq += 1
        Object.keys(pending).forEach((key) => delete pending[key])
        pages.value = {}
        folderCount.value = 0
    }

    /** 写入第一页（整表重新加载的响应） */
    function applyFirstPage(rows) {
        const list = rows || []
        folderCount.value = list.filter((row) => row?.isFolder).length
        pages.value = { 1: list }
        buildWindow()
    }

    return { windowOffset, loadingOlder, loadingNewer, handleEdge, reset, applyFirstPage }
}
