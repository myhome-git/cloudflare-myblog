<template>
    <span class="sse-system-update-listener" hidden></span>
</template>

<script lang="ts" setup>
import { onMounted, onUnmounted } from 'vue'
import { showConfirmDialog } from '@/components/Modal/src/confirmDialog'
import useSSE from '@/hooks/useSSE'

const UPDATE_MODE_KEY = 'update_mode'

function getUpdateMode() {
    if (!import.meta.env.PROD) { return 'none' }
    const mode = (localStorage.getItem(UPDATE_MODE_KEY) || '').trim().toLowerCase()
    if (mode === 'sse') { return 'sse' }
    if (mode === 'poll' || mode === 'polling') { return 'poll' }
    return 'none'
}

const props = defineProps({
    url: {
        type: String,
        default: () => `${process.env.API_PATH || '/api'}/system/update-stream`
    },
    versionUrl: {
        type: String,
        default: () => `${import.meta.env.BASE_URL}version.html`
    },
    pollInterval: {
        type: Number,
        default: 30000
    },
    snoozeInterval: {
        type: Number,
        default: 300000
    }
})

const currentVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : ''
const updateMode = getUpdateMode()
let snoozeUntil = 0
let pollingTimer: ReturnType<typeof setTimeout> | null = null
let pollingActive = false
let unmounted = false

/** 解析 SSE 事件数据：{ "version": "..." } */
function parseJsonVersion(rawData: string) {
    try {
        const payload = JSON.parse(rawData)
        return typeof payload?.version === 'string' ? payload.version.trim() : ''
    } catch {
        return ''
    }
}

/** 解析 version.html 中的 build-version */
function parseHtmlVersion(content: string) {
    const metaMatch = content.match(/<meta\s+name=["']build-version["']\s+content=["']([^"']+)["']/i)
    return metaMatch ? metaMatch[1].trim() : ''
}

function applyCooldown() {
    if (props.snoozeInterval > 0) {
        snoozeUntil = Date.now() + props.snoozeInterval
    }
}

function showUpdateDialog(version: string) {
    // 组件内部先进入冷却，后续 SSE/轮询推送由 handleVersion 过滤
    applyCooldown()
    showConfirmDialog(`系统已更新，最新版本：${version}，请刷新页面后使用最新版本。`, {
        title: '发现新版本',
        width: 500,
        okText: '立即刷新',
        cancelText: '稍后',
        onCancel: () => {
            // 弹窗支持取消回调时，从点击“稍后”起重新计算完整冷却时间
            applyCooldown()
        }
    }).then(() => {
        location.reload()
    })
}

function handleVersion(version: string) {
    if (!version || !currentVersion) { return }
    if (version === currentVersion) { return }
    if (Date.now() < snoozeUntil) { return }
    showUpdateDialog(version)
}

function handleEvent(rawData: string) {
    handleVersion(parseJsonVersion(rawData))
}

async function pollVersion() {
    try {
        const separator = props.versionUrl.includes('?') ? '&' : '?'
        const response = await fetch(`${props.versionUrl}${separator}t=${Date.now()}`, {
            cache: 'no-store'
        })
        if (!response.ok) { return }
        const content = await response.text()
        handleVersion(parseHtmlVersion(content) || parseJsonVersion(content))
    } catch {
        // 轮询失败静默忽略，等待下次
    }
}

async function pollLoop() {
    if (unmounted || !pollingActive) { return }
    await pollVersion()
    if (unmounted || !pollingActive) { return }
    pollingTimer = setTimeout(pollLoop, props.pollInterval)
}

function stopPolling() {
    pollingActive = false
    if (pollingTimer) {
        clearTimeout(pollingTimer)
        pollingTimer = null
    }
}

function startPolling() {
    if (unmounted || pollingActive || props.pollInterval <= 0) { return }
    pollingActive = true
    pollLoop()
}

const { connected, error, reconnect } = useSSE(props.url, {
    immediate: updateMode === 'sse',
    events: {
        version: handleEvent,
        update: handleEvent
    }
})

onMounted(() => {
    if (updateMode === 'poll') {
        startPolling()
    }
})

onUnmounted(() => {
    unmounted = true
    stopPolling()
})

defineExpose({ connected, error, reconnect })
</script>
