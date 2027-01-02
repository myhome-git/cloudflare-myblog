import { computed, reactive, ref } from 'vue'
import useTable from './table'
import useForm from './form'
import api from './api'
import { loadUploadConfig } from './uploadTrigger'
import { loadStorageNodes } from '@/hooks/useStorageNodePicker'

export default function({ gridRef }) {
    const permission = {
        add: true,
        copy: true,
        view: true,
        fileDownload: true,
        edit: true,
        rename: true,
        remove: true,
        newFolder: true,
        move: true
    }

    const pageData = reactive({})
    const formConfig = useForm()

    // 当前所在文件夹 id（0 为根目录）与全部文件夹列表（面包屑、子文件夹行、移动弹窗共用）
    const folderId = ref(0)
    const folders = ref([])

    const searching = computed(() => !!String(pageData.searchText ?? '').trim())

    let foldersPromise = null

    /**
     * 加载全部文件夹
     * @returns {Promise<void>}
     */
    function loadFolders() {
        foldersPromise = api.folders()
            .then((res) => {
                folders.value = res?.result || []
            })
            .catch(() => {
                // 请求拦截器已提示错误，这里保持原列表即可
            })
        return foldersPromise
    }

    /**
     * 等待文件夹列表加载完成
     *
     * 表格首次取数前必须等它，否则文件夹行会漏掉，表现为「首次进入暂无数据，点一下面包屑才出来」。
     * @returns {Promise<void>}
     */
    function waitFoldersReady() {
        return foldersPromise || Promise.resolve()
    }

    /**
     * 重新加载表格；resetPage 为 true 时回到第一页（切换文件夹/清空搜索后避免停在空页）
     * @param {boolean} resetPage 是否回到第一页
     */
    function reloadTable(resetPage = true) {
        const table = gridRef.value?.getTable?.('table')
        if (!table) {
            return
        }
        if (resetPage) {
            table.resetPage?.()
        }
        table.reload?.()
    }

    /**
     * 进入指定文件夹（面包屑 / 返回上级 / 点击文件夹行共用）
     *
     * 进入时清空搜索：搜索是跨文件夹的全局结果，回到文件夹视图需要恢复 folderId 过滤。
     * @param {number} targetId 目标文件夹 id，0 为根目录
     */
    function navigate(targetId) {
        folderId.value = Number(targetId) || 0
        pageData.searchText = null
        reloadTable(true)
    }

    // setup 阶段就开始加载，保证表格首次取数时能等到它
    loadFolders()
    // 页面初始化（含标签页刷新）时重新拉取一次上传配置，供后续文件类型预检测复用
    loadUploadConfig(true)
    // 页面初始化时拉取一次云存储节点选项，上传弹窗只接收缓存结果
    loadStorageNodes(true)

    const defaultTable = useTable({
        permission,
        pageData,
        gridRef,
        folderId,
        folders,
        loadFolders,
        waitFoldersReady,
        navigate
    })

    const pageOption = {
        query: true,
        formConfig,
        // 保留外层页面卡片，搜索区/表格区卡片嵌套在其中
        keepPageShell: true,
        createLoad: true,
        actions: [],
        tableConfig: [defaultTable]
    }

    return {
        pageData,
        pageOption,
        folderId,
        folders,
        searching,
        navigate
    }
}
