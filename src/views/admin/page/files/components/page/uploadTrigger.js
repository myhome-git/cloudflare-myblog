/* eslint-disable vue/one-component-per-file -- 非组件文件，仅通过 createApp 独立挂载多个上传遮罩应用 */
/**
 * 工具栏「上传文件 / 上传文件夹」：选完即传
 *
 * 单文件与多文件/文件夹使用不同的卡片遮罩：单文件展示单文件进度，
 * 多文件/文件夹展示文件列表（每行背景为该文件进度条），支持重试与中止。
 */

import { reactive, createApp } from 'vue'
import { ElMessage } from 'element-plus'
import { uploadFile, formatFileSize, extname } from '@/hooks/useUploadFile'
import { ensureVxe } from '@/components/Table/ensureVxe'
import api from './api'
import ConfirmTip from '@/components/Modal/src/ConfirmTip.vue'
import UploadSingleMask from './UploadSingleMask.vue'
import UploadBatchMask from './UploadBatchMask.vue'

/** 隐藏 input 的固定 id：复用一个节点，避免每次都往 body 里塞新的 */
const INPUT_ID = 'c-files-upload-input'
const FOLDER_INPUT_ID = 'c-files-upload-folder-input'

/** 毫秒转 mm:ss */
function formatDuration(ms) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000))
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0')
    const seconds = String(totalSeconds % 60).padStart(2, '0')
    return `${minutes}:${seconds}`
}

/**
 * 打开提醒确认弹窗
 * @param {string} message 提示文案
 * @param {object} [options]
 * @param {string} [options.highlight] 需要标红高亮的文本片段
 * @returns {Promise<void>} 确认后 resolve，取消/关闭不 resolve
 */
export function showConfirmTip(message, { highlight = '' } = {}) {
    return new Promise((resolve) => {
        const mountEl = document.createElement('div')
        document.body.appendChild(mountEl)
        let app = null
        let resolved = false
        function finish(confirmed) {
            if (resolved) {
                return
            }
            resolved = true
            app?.unmount()
            app = null
            mountEl.remove()
            if (confirmed) {
                resolve()
            }
        }
        app = createApp(ConfirmTip, {
            message,
            highlight,
            onConfirm: () => finish(true),
            onCancel: () => finish(false)
        })
        app.mount(mountEl)
    })
}

/**
 * 单文件上传：局部遮罩展示进度、耗时与失败重试，关闭按钮可中止上传
 * @param {File} file 待上传文件
 * @param {number} folderId 目标文件夹 id
 * @param {HTMLElement|null} target 遮罩挂载容器
 * @returns {Promise<number>} 成功上传返回 1，取消或关闭返回 0
 */
function uploadSingleFile(file, folderId, target) {
    const totalBytes = file.size || 0
    const uiState = reactive({
        status: 'uploading',
        percent: 0,
        sizeText: '',
        timeText: '',
        errorMessage: ''
    })
    const state = {
        startTime: Date.now(),
        timer: null,
        controller: null,
        finished: false
    }
    let resolveResult = () => {}
    let app = null

    function stopTimer() {
        if (state.timer) {
            clearInterval(state.timer)
            state.timer = null
        }
    }

    function render() {
        const elapsedMs = Date.now() - state.startTime
        const uploadedBytes = Math.round(totalBytes * uiState.percent / 100)
        const remaining = uiState.percent >= 100
            ? '00:00'
            : (uiState.percent > 0 ? formatDuration(elapsedMs * (100 - uiState.percent) / uiState.percent) : '--:--')
        uiState.sizeText = `${formatFileSize(uploadedBytes)} / ${formatFileSize(totalBytes)}`
        uiState.timeText = `已用 ${formatDuration(elapsedMs)} · 预计剩余 ${remaining}`
    }

    function close(count) {
        if (state.finished) {
            return
        }
        state.finished = true
        stopTimer()
        state.controller?.abort?.()
        app?.unmount()
        app = null
        mountEl.remove()
        if (target) {
            target.classList.remove('files-upload-mask-host')
        }
        resolveResult(count)
    }

    /** 点击关闭/×：二次确认后中止上传并关闭遮罩 */
    function requestClose() {
        showConfirmTip('是否确定关闭窗口？').then(() => close(0))
    }

    async function start() {
        state.finished = false
        uiState.status = 'uploading'
        uiState.percent = 0
        uiState.errorMessage = ''
        state.startTime = Date.now()
        state.controller = new AbortController()
        render()
        stopTimer()
        state.timer = setInterval(render, 500)
        try {
            await uploadFile(file, {
                folderId,
                shared: false,
                signal: state.controller.signal,
                onProgress({ percent }) {
                    uiState.percent = percent
                    render()
                }
            })
            if (state.finished) {
                return
            }
            uiState.percent = 100
            render()
            stopTimer()
            ElMessage.success('已上传 1 个文件')
            close(1)
        } catch (error) {
            if (state.finished || state.controller?.signal?.aborted) {
                return
            }
            stopTimer()
            uiState.status = 'error'
            uiState.errorMessage = error?.data?.message || error?.message || '未知错误'
        }
    }

    const mountEl = document.createElement('div')
    if (target) {
        target.classList.add('files-upload-mask-host')
        target.appendChild(mountEl)
    } else {
        document.body.appendChild(mountEl)
    }
    app = createApp(UploadSingleMask, {
        state: uiState,
        file,
        fullscreen: !target,
        onClose: requestClose,
        onDismiss: () => close(0),
        onRetry: () => start()
    })
    app.mount(mountEl)

    return new Promise((resolve) => {
        resolveResult = resolve
        start()
    })
}

/** 生成 input.accept 值（如 .docx,.doc），空配置时不限制 */
function buildAccept(allowedTypes) {
    return allowedTypes.map((ext) => `.${ext}`).join(',')
}

/**
 * 弹出系统文件选择框
 * @param {object} [options]
 * @param {boolean} [options.multiple] 是否多选
 * @returns {Promise<File[]>} 用户选中的文件（取消则为空数组）
 */
export async function pickFiles({ multiple = true } = {}) {
    const { allowedTypes } = await loadUploadConfig()
    return new Promise((resolve) => {
        let input = document.getElementById(INPUT_ID)
        if (!input) {
            input = document.createElement('input')
            input.type = 'file'
            input.id = INPUT_ID
            input.style.display = 'none'
            document.body.appendChild(input)
        }

        // 清空上次选择，否则选同一个文件不会触发 change
        input.value = ''
        input.multiple = multiple
        input.accept = buildAccept(allowedTypes)
        input.onchange = () => {
            const files = Array.from(input.files || [])
            input.onchange = null
            resolve(files)
        }
        input.click()
    })
}

/**
 * 弹出系统文件夹选择框
 * @returns {Promise<File[]>} 用户选中的目录下所有文件（取消则为空数组）
 */
export async function pickFolderFiles() {
    const { allowedTypes } = await loadUploadConfig()
    return new Promise((resolve) => {
        let input = document.getElementById(FOLDER_INPUT_ID)
        if (!input) {
            input = document.createElement('input')
            input.type = 'file'
            input.id = FOLDER_INPUT_ID
            input.multiple = true
            input.webkitdirectory = true
            input.style.display = 'none'
            document.body.appendChild(input)
        }

        input.value = ''
        input.accept = buildAccept(allowedTypes)
        input.onchange = () => {
            const files = Array.from(input.files || [])
            input.onchange = null
            resolve(files)
        }
        input.click()
    })
}

/**
 * 多文件/文件夹上传：卡片遮罩展示整体进度、耗时与文件列表
 *
 * 列表每行背景为该文件进度条，支持单行重试、重试全部失败文件与中止上传。
 * @param {File[]} files 待上传文件
 * @param {object} [options]
 * @param {number} [options.folderId] 默认目标文件夹 id
 * @param {HTMLElement} [options.target] 上传遮罩的目标容器
 * @param {Function} [options.getRowPath] 列表行展示的相对路径
 * @param {Function} [options.prepareTasks] 可选准备阶段：返回带 folderId 的任务列表
 * @returns {Promise<number>} 已成功上传的文件个数
 */
function uploadBatch(files, { folderId = 0, target, getRowPath, prepareTasks, invalidMap, manualStart = false } = {}) {
    const uiState = reactive({
        phase: manualStart ? 'ready' : (prepareTasks ? 'preparing' : 'uploading'),
        rows: files.map((file, index) => {
            const invalidInfo = invalidMap?.get(file)
            return {
                key: index,
                path: getRowPath ? getRowPath(file) : file.name,
                size: file.size || 0,
                sizeText: formatFileSize(file.size || 0),
                percent: 0,
                status: invalidInfo ? invalidInfo.status : 'waiting',
                uploadable: !invalidInfo,
                uploaded: false,
                removed: false,
                errorMessage: invalidInfo?.errorMessage || ''
            }
        }),
        percent: 0,
        countText: `0/${files.length}`,
        sizeText: '',
        timeText: '',
        activeRowKey: null,
        running: !manualStart
    })
    const state = {
        finished: false,
        canceled: false,
        started: false,
        mounted: false,
        timer: null,
        controller: null,
        elapsedBase: 0,
        activeStart: 0,
        successCount: 0,
        tasks: [],
        filesByKey: new Map(files.map((file, index) => [index, file]))
    }
    let resolveResult = () => {}
    let app = null

    function stopTimer() {
        if (state.timer) {
            clearInterval(state.timer)
            state.timer = null
        }
    }

    function currentElapsed() {
        return state.elapsedBase + (state.activeStart ? Date.now() - state.activeStart : 0)
    }

    function computeUploadedBytes() {
        return uiState.rows.reduce((sum, row) => {
            if (row.status === 'success') {
                return sum + row.size
            }
            if (row.status === 'uploading') {
                return sum + row.size * row.percent / 100
            }
            return sum
        }, 0)
    }

    function render() {
        const elapsedMs = currentElapsed()
        const uploadedBytes = computeUploadedBytes()
        const totalBytes = uiState.rows.reduce((sum, row) => sum + row.size, 0)
        const totalCount = uiState.rows.length
        const successRows = uiState.rows.filter((row) => row.status === 'success').length
        // 整体进度与计数统一按「已上传成功数 / 总数」计算
        const percent = totalCount > 0 ? Math.min(100, successRows / totalCount * 100) : 0
        const remaining = percent >= 100
            ? '00:00'
            : (percent > 0 && state.activeStart ? formatDuration(elapsedMs * (100 - percent) / percent) : '--:--')
        uiState.percent = percent
        uiState.countText = `${successRows}/${totalCount}`
        uiState.sizeText = `${formatFileSize(uploadedBytes)} / ${formatFileSize(totalBytes)}`
        uiState.timeText = `已用 ${formatDuration(elapsedMs)} · 预计剩余 ${remaining}`
    }

    function startTimer() {
        if (!state.activeStart) {
            state.activeStart = Date.now()
        }
        if (!state.timer) {
            state.timer = setInterval(render, 500)
        }
        render()
    }

    function pauseTimer() {
        if (state.activeStart) {
            state.elapsedBase += Date.now() - state.activeStart
            state.activeStart = 0
        }
        stopTimer()
        render()
    }

    function countUploaded() {
        return state.successCount
    }

    function close(count) {
        if (state.finished) {
            return
        }
        state.finished = true
        state.canceled = true
        stopTimer()
        state.controller?.abort?.()
        if (state.mounted) {
            app?.unmount()
            state.mounted = false
        }
        app = null
        mountEl.remove()
        if (target) {
            target.classList.remove('files-upload-mask-host')
        }
        resolveResult(count)
    }

    /** 点击右上角 ×：二次确认后中止全部上传并关闭遮罩 */
    function requestClose() {
        showConfirmTip('是否确定关闭窗口？').then(() => close(countUploaded()))
    }

    async function uploadTask(task) {
        const row = task.row
        if (row.removed || state.finished || state.canceled) {
            return
        }
        row.status = 'uploading'
        row.percent = 0
        row.errorMessage = ''
        uiState.activeRowKey = row.key
        render()
        state.controller = new AbortController()
        try {
            await uploadFile(task.file, {
                folderId: task.folderId,
                // 文件管理页上传不落 shared：按当前所在文件夹落点（根目录为 0）
                shared: false,
                signal: state.controller.signal,
                onProgress({ percent }) {
                    if (state.finished || state.canceled || row.removed) {
                        return
                    }
                    row.percent = percent
                    render()
                }
            })
            if (state.finished || state.canceled || row.removed) {
                return
            }
            row.percent = 100
            row.status = 'success'
            if (!row.uploaded) {
                row.uploaded = true
                state.successCount++
            }
            render()
        } catch (error) {
            if (state.finished || state.canceled || row.removed || state.controller?.signal?.aborted) {
                return
            }
            row.status = 'error'
            row.errorMessage = error?.data?.message || error?.message || '未知错误'
            render()
        }
    }

    async function runQueue(list) {
        if (list.length === 0 || state.finished || state.canceled) {
            return
        }
        uiState.running = true
        uiState.phase = 'uploading'
        startTimer()
        for (const task of list) {
            if (state.finished || state.canceled) {
                return
            }
            if (!task.row.removed) {
                await uploadTask(task)
            }
        }
        state.controller = null
        uiState.activeRowKey = null
        uiState.running = false
        pauseTimer()
        const uploadableRows = uiState.rows.filter((row) => row.uploadable)
        if (uploadableRows.length > 0 && uploadableRows.every((row) => row.status === 'success')) {
            const count = countUploaded()
            ElMessage.success(`已上传 ${count} 个文件`)
            uiState.phase = 'done'
            return
        }
        uiState.phase = 'interrupted'
    }

    function retryRow(row) {
        if (uiState.running || uiState.phase === 'preparing' || row.removed) {
            return
        }
        if (row.status !== 'success' && row.status !== 'error') {
            return
        }
        const task = state.tasks.find((item) => item.row.key === row.key)
        if (task) {
            runQueue([task])
        }
    }

    function retryFailed() {
        if (uiState.running || uiState.phase === 'preparing') {
            return
        }
        const list = state.tasks.filter((task) => !task.row.removed && task.row.status === 'error')
        if (list.length > 0) {
            runQueue(list)
        }
    }

    /** 从上传列表移除该文件；上传中则中止当前请求，剩余队列继续 */
    function deleteRow(row) {
        if (uiState.phase === 'preparing' || row.removed) {
            return
        }
        // 待上传阶段仅允许移除不支持/超出大小限制的文件
        if (uiState.phase === 'ready' && row.uploadable) {
            return
        }
        const index = uiState.rows.findIndex((item) => item.key === row.key)
        if (index === -1) {
            return
        }
        row.removed = true
        if (row.status === 'uploading') {
            state.controller?.abort?.()
        }
        uiState.rows.splice(index, 1)
        render()
        if (uiState.rows.length === 0) {
            close(countUploaded())
            return
        }
        if (uiState.phase === 'ready') {
            return
        }
        if (!uiState.running && uiState.rows.every((item) => item.status === 'success')) {
            const count = countUploaded()
            ElMessage.success(`已上传 ${count} 个文件`)
            close(count)
        }
    }

    /** 开始上传：普通上传自动调用；文件夹上传由用户点击「开始上传」触发 */
    async function startUpload() {
        if (state.finished || state.canceled || state.started) {
            return
        }
        if (uiState.rows.some((row) => !row.uploadable)) {
            return
        }
        state.started = true
        const targetRows = uiState.rows.filter((row) => !row.removed)
        const activeFiles = targetRows.map((row) => state.filesByKey.get(row.key))
        if (activeFiles.length === 0) {
            close(0)
            return
        }
        startTimer()
        let prepared = []
        try {
            if (prepareTasks) {
                uiState.phase = 'preparing'
                prepared = await prepareTasks(activeFiles, { isClosed: () => state.finished })
                if (state.finished || state.canceled) {
                    return
                }
                if (!prepared) {
                    close(0)
                    return
                }
            } else {
                prepared = activeFiles.map((file) => ({ file, folderId }))
            }
        } catch (error) {
            if (state.finished || state.canceled) {
                return
            }
            ElMessage.error({
                message: `准备上传失败：${error?.data?.message || error?.message || '未知错误'}`,
                duration: 5000
            })
            close(0)
            return
        }
        state.tasks = prepared.map((task, index) => ({ ...task, row: targetRows[index] }))
        uiState.phase = 'uploading'
        await runQueue(state.tasks)
    }

    const mountEl = document.createElement('div')
    if (target) {
        target.classList.add('files-upload-mask-host')
        target.appendChild(mountEl)
    } else {
        document.body.appendChild(mountEl)
    }
    app = createApp(UploadBatchMask, {
        state: uiState,
        // 卡片固定 640×440，局部表格容器高度不足会被裁切，因此批量遮罩固定全屏居中
        fullscreen: true,
        onClose: requestClose,
        onDismiss: () => close(countUploaded()),
        onStart: () => startUpload(),
        onRetry: (row) => retryRow(row),
        onRetryFailed: () => retryFailed(),
        onDelete: (row) => deleteRow(row)
    })
    // 遮罩是独立 createApp，需要把 vxe 表格组件同样注册到这个应用实例
    ensureVxe(app).then(() => {
        if (state.finished || !app) {
            return
        }
        app.mount(mountEl)
        state.mounted = true
    }).catch(() => {
        if (!state.finished) {
            ElMessage.error('上传列表组件加载失败')
            close(0)
        }
    })
    render()

    return new Promise((resolve) => {
        resolveResult = resolve
        if (!manualStart) {
            startUpload()
        }
    })
}

/** 允许上传的扩展名缓存（小写、不含点）；页面初始化时请求一次，后续检测复用 */
let uploadConfigPromise = null

/**
 * 读取系统上传配置（允许的扩展名与最大文件大小）
 * 默认复用缓存结果；force 为 true 时重新请求并更新缓存
 * @param {boolean} [force] 是否强制重新请求
 * @returns {Promise<{ allowedTypes: string[], maxSize: number }>}
 */
export function loadUploadConfig(force = false) {
    if (force || !uploadConfigPromise) {
        uploadConfigPromise = api.uploadConfig(null, { _isShowMessage: false })
            .then((res) => {
                const conf = res?.result || res?.content || res || {}
                const allowedTypes = String(conf.type || '')
                    .split(',')
                    .map((item) => item.trim().toLowerCase().replace(/^\./, ''))
                    .filter(Boolean)
                return { allowedTypes, maxSize: Number(conf.max_size) || 0 }
            })
            .catch(() => {
                // 读取配置失败时不阻断上传，后端仍会做最终校验
                return { allowedTypes: [], maxSize: 0 }
            })
    }
    return uploadConfigPromise
}

/**
 * 提前按系统配置校验文件类型与大小
 * @param {File[]} files 待上传文件
 * @returns {Promise<{ validFiles: File[], invalidTypeFiles: File[], oversizedFiles: File[], allowedTypes: string[], maxSize: number }>}
 */
async function validateFiles(files) {
    const { allowedTypes, maxSize } = await loadUploadConfig()
    const allowedSet = new Set(allowedTypes)
    const validFiles = []
    const invalidTypeFiles = []
    const oversizedFiles = []
    files.forEach((file) => {
        const ext = extname(file.name || '').toLowerCase()
        if (allowedTypes.length > 0 && (!ext || !allowedSet.has(ext))) {
            invalidTypeFiles.push(file)
            return
        }
        if (maxSize > 0 && (file.size || 0) > maxSize) {
            oversizedFiles.push(file)
            return
        }
        validFiles.push(file)
    })
    return { validFiles, invalidTypeFiles, oversizedFiles, allowedTypes, maxSize }
}

/** 将校验不通过的文件整理为 Map<File, { status, errorMessage }> */
function buildInvalidMap(invalidTypeFiles, oversizedFiles, maxSize) {
    const invalidMap = new Map()
    invalidTypeFiles.forEach((file) => {
        invalidMap.set(file, { status: 'unsupported', errorMessage: '不支持的文件类型' })
    })
    oversizedFiles.forEach((file) => {
        invalidMap.set(file, {
            status: 'oversized',
            errorMessage: `文件大小超出限制，最大 ${formatFileSize(maxSize)}`
        })
    })
    return invalidMap
}

/** 提示被跳过的文件数量、原因与限制 */
function notifySkippedFiles(invalidTypeFiles, oversizedFiles, maxSize) {
    if (invalidTypeFiles.length > 0) {
        ElMessage.warning({
            message: `已跳过 ${invalidTypeFiles.length} 个不支持的文件`,
            duration: 5000
        })
    }
    if (oversizedFiles.length > 0) {
        ElMessage.warning({
            message: `已跳过 ${oversizedFiles.length} 个超出大小限制的文件，最大 ${formatFileSize(maxSize)}`,
            duration: 5000
        })
    }
}

/** 全部文件都被拒绝时的错误提示 */
function getAllInvalidMessage(selectedFiles, invalidTypeFiles, oversizedFiles, allowedTypes, maxSize) {
    if (invalidTypeFiles.length === selectedFiles.length) {
        return selectedFiles.length === 1
            ? `不支持的文件类型 [${selectedFiles[0]?.name || ''}]`
            : `所选文件均不支持上传，支持的类型：${allowedTypes.join('、')}`
    }
    if (oversizedFiles.length === selectedFiles.length) {
        return selectedFiles.length === 1
            ? `文件大小超出限制，最大 ${formatFileSize(maxSize)}`
            : `所选文件均超出大小限制，最大 ${formatFileSize(maxSize)}`
    }
    return `所选文件均不符合上传要求，支持的类型：${allowedTypes.join('、')}，最大 ${formatFileSize(maxSize)}`
}

/**
 * 选择并逐个上传文件
 * @param {object} [options]
 * @param {number} [options.folderId] 目标文件夹 id，缺省 0（根目录）
 * @param {HTMLElement} [options.target] 上传遮罩的目标容器
 * @returns {Promise<number>} 成功上传的个数（0 表示用户取消或全部失败）
 */
export async function pickAndUpload({ folderId = 0, target } = {}) {
    const selectedFiles = await pickFiles({ multiple: true })
    if (selectedFiles.length === 0) {
        return 0
    }
    const { validFiles, invalidTypeFiles, oversizedFiles, allowedTypes, maxSize } = await validateFiles(selectedFiles)
    if (invalidTypeFiles.length > 0 || oversizedFiles.length > 0) {
        if (validFiles.length === 0) {
            ElMessage.error({
                message: getAllInvalidMessage(selectedFiles, invalidTypeFiles, oversizedFiles, allowedTypes, maxSize),
                duration: 5000
            })
            return 0
        }
        notifySkippedFiles(invalidTypeFiles, oversizedFiles, maxSize)
    }
    // 单文件走单文件遮罩；多文件复用列表遮罩
    if (validFiles.length === 1) {
        return uploadSingleFile(validFiles[0], folderId, target)
    }
    return uploadBatch(validFiles, { folderId, target })
}

/** 读取全部文件夹列表 */
async function fetchFolders() {
    const res = await api.folders()
    return res?.result || []
}

/** 文件夹唯一键：同一父级下的同名文件夹视为同一个 */
function buildFolderKey(parentId, name) {
    return `${parentId}\u0000${name}`
}

/** 读取文件夹列表并建立 (parent_id, name) -> id 映射 */
async function fetchFolderState() {
    const folderList = await fetchFolders()
    const idByKey = new Map(folderList.map((item) => [
        buildFolderKey(Number(item.parent_id) || 0, item.name),
        Number(item.id)
    ]))
    return { idByKey }
}

/**
 * 确保一个相对目录路径存在（递归创建缺失层级），返回目录 id
 * @param {number} folderId 当前所在文件夹 id
 * @param {string} dirPath 相对目录路径，如 a/b
 * @param {Map<string, number>} pathToId 已解析的目录路径 -> id
 * @param {{ idByKey: Map<string, number> }} state 文件夹缓存
 * @returns {Promise<number|null>} 目录 id，失败返回 null
 */
async function ensureFolder(folderId, dirPath, pathToId, state) {
    if (pathToId.has(dirPath)) {
        return pathToId.get(dirPath)
    }

    const segments = dirPath.split('/')
    const name = segments[segments.length - 1]
    const parentPath = segments.slice(0, -1).join('/')
    const parentId = await ensureFolder(folderId, parentPath, pathToId, state)
    if (parentId === null) {
        return null
    }

    // 仿 Windows：目标已存在同名目录时自动重命名为「名称 (1)」等，保留两者
    let folderName = name
    let suffix = 1
    while (state.idByKey.has(buildFolderKey(parentId, folderName))) {
        folderName = `${name} (${suffix})`
        suffix += 1
    }
    try {
        await api.folderAdd({ name: folderName, parent_id: parentId }, { _isShowMessage: false })
    } catch (error) {
        ElMessage.error({
            message: `创建文件夹「${folderName}」失败：${error?.data?.message || error?.message || '未知错误'}`,
            duration: 5000
        })
        return null
    }
    state.idByKey = (await fetchFolderState()).idByKey
    const id = state.idByKey.get(buildFolderKey(parentId, folderName))

    if (id) {
        pathToId.set(dirPath, id)
    }
    return id || null
}

/**
 * 选择文件夹并上传（保留目录层级，缺失的文件夹按需创建）
 * @param {object} [options]
 * @param {number} [options.folderId] 目标父文件夹 id，缺省 0（根目录）
 * @param {HTMLElement} [options.target] 上传遮罩的目标容器
 * @returns {Promise<number>} 成功上传的个数（0 表示用户取消或全部失败）
 */
export async function pickAndUploadFolder({ folderId = 0, target } = {}) {
    const selectedFiles = await pickFolderFiles()
    if (selectedFiles.length === 0) {
        return 0
    }
    const { invalidTypeFiles, oversizedFiles, maxSize } = await validateFiles(selectedFiles)

    return uploadBatch(selectedFiles, {
        folderId,
        target,
        getRowPath: getRelativePath,
        invalidMap: buildInvalidMap(invalidTypeFiles, oversizedFiles, maxSize),
        manualStart: true,
        prepareTasks: async(selectedFiles, { isClosed }) => {
            const pathToId = new Map([['', folderId]])
            const folderState = await fetchFolderState()
            if (isClosed()) {
                return null
            }

            // 收集所有文件涉及的相对目录路径，从浅到深逐个确保存在
            const dirSet = new Set()
            selectedFiles.forEach((file) => {
                const parts = getRelativePath(file).split('/').filter(Boolean)
                for (let i = 1; i < parts.length; i++) {
                    dirSet.add(parts.slice(0, i).join('/'))
                }
            })
            const sortedDirs = [...dirSet].sort((a, b) => a.split('/').length - b.split('/').length)
            for (const dirPath of sortedDirs) {
                if (isClosed()) {
                    return null
                }
                if (await ensureFolder(folderId, dirPath, pathToId, folderState) === null) {
                    return null
                }
            }
            if (isClosed()) {
                return null
            }

            // 每个文件上传到其所在目录（解析不到目录时回退到当前文件夹）
            return selectedFiles.map((file) => {
                const parts = getRelativePath(file).split('/').filter(Boolean)
                const dirPath = parts.slice(0, -1).join('/')
                return {
                    file,
                    folderId: pathToId.has(dirPath) ? pathToId.get(dirPath) : folderId
                }
            })
        }
    })
}

/** 读取文件相对目录路径（webkitRelativePath 形如 文件夹/子目录/文件.txt） */
function getRelativePath(file) {
    return file.webkitRelativePath || file.name
}

export default {
    pickFiles,
    pickFolderFiles,
    pickAndUpload,
    pickAndUploadFolder
}
