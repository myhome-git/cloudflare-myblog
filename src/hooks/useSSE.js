import { ref, onMounted, onUnmounted } from 'vue'

/**
 * 通用 SSE 连接 Hook
 *
 * 只负责 EventSource 的连接、事件绑定、断线重连、连接状态和生命周期清理，
 * 不包含任何业务逻辑。事件回调收到的 data 保持原始字符串。
 */
export function useSSE(url, options = {}) {
    const {
        immediate = true,
        withCredentials = false,
        events = {},
        onOpen,
        onError,
        onMessage,
        reconnectDelay = 30000,
        maxReconnectDelay = 30000,
        // 服务端每 30 秒推送一次心跳/版本，空闲超时放宽到 5 分钟，避免网络抖动误判断线
        idleTimeout = 300000
    } = options

    const connected = ref(false)
    const error = ref(null)
    let source = null
    let reconnectTimer = null
    let idleTimer = null
    let reconnectAttempts = 0
    let stopped = false

    function clearReconnectTimer() {
        if (reconnectTimer) {
            clearTimeout(reconnectTimer)
            reconnectTimer = null
        }
    }

    function clearIdleTimer() {
        if (idleTimer) {
            clearTimeout(idleTimer)
            idleTimer = null
        }
    }

    function handleIdleTimeout() {
        idleTimer = null
        if (stopped || !source) { return }
        connected.value = false
        error.value = new Error(`SSE 超过 ${idleTimeout} 毫秒未收到推送`)
        closeSource()
        scheduleReconnect()
    }

    function resetIdleTimer() {
        clearIdleTimer()
        if (stopped || !source) { return }
        idleTimer = setTimeout(handleIdleTimeout, idleTimeout)
    }

    function closeSource() {
        clearIdleTimer()
        if (source) {
            source.onopen = null
            source.onerror = null
            source.onmessage = null
            source.close()
            source = null
        }
        connected.value = false
    }

    function scheduleReconnect() {
        if (stopped || reconnectTimer || source) { return }
        const delay = Math.min(reconnectDelay * (2 ** reconnectAttempts), maxReconnectDelay)
        reconnectAttempts += 1
        reconnectTimer = setTimeout(() => {
            reconnectTimer = null
            if (stopped) { return }
            createSource()
        }, delay)
    }

    function bindEvents(es) {
        es.onopen = (event) => {
            if (source !== es) { return }
            reconnectAttempts = 0
            connected.value = true
            error.value = null
            resetIdleTimer()
            if (typeof onOpen === 'function') { onOpen(event) }
        }
        es.onerror = (event) => {
            if (source !== es) { return }
            connected.value = false
            error.value = event
            closeSource()
            if (typeof onError === 'function') { onError(event) }
            scheduleReconnect()
        }
        es.onmessage = (event) => {
            resetIdleTimer()
            if (typeof onMessage === 'function') { onMessage(event.data, event) }
        }
        // 后端心跳 ping 事件也视为有效通讯，重置空闲计时
        es.addEventListener('ping', resetIdleTimer)
        Object.entries(events).forEach(([name, handler]) => {
            if (typeof handler === 'function') {
                es.addEventListener(name, (event) => {
                    resetIdleTimer()
                    handler(event.data, event)
                })
            }
        })
    }

    function createSource() {
        if (stopped || source) { return }
        if (typeof EventSource === 'undefined') {
            error.value = new Error('当前浏览器不支持 EventSource')
            return
        }
        if (!url) {
            error.value = new Error('SSE 地址不能为空')
            return
        }
        source = new EventSource(url, { withCredentials })
        bindEvents(source)
        resetIdleTimer()
    }

    function connect() {
        stopped = false
        clearReconnectTimer()
        closeSource()
        reconnectAttempts = 0
        createSource()
    }

    function close() {
        stopped = true
        clearReconnectTimer()
        closeSource()
        clearIdleTimer()
    }

    function reconnect() {
        connect()
    }

    function handleOnline() {
        if (stopped || source) { return }
        clearReconnectTimer()
        reconnectAttempts = 0
        createSource()
    }

    if (immediate) {
        onMounted(() => {
            window.addEventListener('online', handleOnline)
            connect()
        })
    }
    onUnmounted(() => {
        window.removeEventListener('online', handleOnline)
        close()
    })

    return { connected, error, connect, close, reconnect }
}

export default useSSE
