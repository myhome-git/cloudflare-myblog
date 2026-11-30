<template>
    <a-modal
        :open="open"
        title="登录后解锁"
        :footer="null"
        :mask-closable="false"
        :width="420"
        :destroy-on-close="true"
        @cancel="handleClose"
    >
        <div class="reader-login">
            <p class="reader-login__tip">
                输入邮箱获取验证码。同一邮箱在任何设备登录，都能看到已购文章。
            </p>
            <a-input
                v-model:value="email"
                class="reader-login__input"
                placeholder="邮箱地址"
                size="large"
                :disabled="submitting"
                @press-enter="handleSendCode"
            />
            <div class="reader-login__code-row">
                <a-input
                    v-model:value="code"
                    placeholder="6 位验证码"
                    size="large"
                    :maxlength="6"
                    :disabled="submitting"
                    @press-enter="handleVerify"
                />
                <a-button
                    class="reader-login__send"
                    :disabled="!canSendCode"
                    :loading="sending"
                    @click="handleSendCode"
                >
                    {{ countdown > 0 ? `${countdown}s 后重发` : '获取验证码' }}
                </a-button>
            </div>
            <div v-if="siteKey" ref="turnstileRef" class="reader-login__turnstile"></div>
            <a-button
                type="primary"
                block
                size="large"
                class="reader-login__submit"
                :loading="submitting"
                :disabled="!canVerify"
                @click="handleVerify"
            >
                登录
            </a-button>
        </div>
    </a-modal>
</template>

<script setup>
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import { getReaderConfig, sendReaderCode, verifyReaderCode } from '../../api/reader'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const COUNTDOWN_SECONDS = 60
const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

const open = defineModel('open', { type: Boolean, default: false })
const emit = defineEmits(['success'])

const email = ref('')
const code = ref('')
const sending = ref(false)
const submitting = ref(false)
const countdown = ref(0)
/** Turnstile 配置：站长没开人机验证时 siteKey 为空，不渲染组件 */
const siteKey = ref('')
const configLoaded = ref(false)
const turnstileToken = ref('')
const turnstileRef = ref(null)
let widgetId = null
let scriptPromise = null
let timer = null

function clearTimer() {
    if (timer) {
        clearInterval(timer)
        timer = null
    }
}

function startCountdown() {
    countdown.value = COUNTDOWN_SECONDS
    clearTimer()
    timer = setInterval(() => {
        countdown.value -= 1
        if (countdown.value <= 0) {
            clearTimer()
            countdown.value = 0
        }
    }, 1000)
}

onUnmounted(() => {
    clearTimer()
    removeTurnstile()
})

function reset() {
    email.value = ''
    code.value = ''
    countdown.value = 0
    turnstileToken.value = ''
    clearTimer()
}

/** 加载 Turnstile 脚本（只加载一次） */
function loadTurnstileScript() {
    if (window.turnstile) {
        return Promise.resolve()
    }
    if (scriptPromise) {
        return scriptPromise
    }
    scriptPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = TURNSTILE_SCRIPT
        script.async = true
        script.onload = () => resolve()
        script.onerror = () => reject(new Error('Turnstile 加载失败'))
        document.head.appendChild(script)
    })
    return scriptPromise
}

/** 移除组件（关闭弹窗时），避免 DOM 被销毁后残留 */
function removeTurnstile() {
    if (widgetId !== null && window.turnstile) {
        try {
            window.turnstile.remove(widgetId)
        } catch {
            // 组件已被销毁时忽略
        }
    }
    widgetId = null
}

/** 拉取读者侧配置（siteKey），失败按未开启处理 */
async function ensureConfig() {
    if (configLoaded.value) {
        return
    }
    try {
        const res = await getReaderConfig({ _isShowMessage: false })
        siteKey.value = res?.result?.turnstileSiteKey || ''
    } catch {
        siteKey.value = ''
    } finally {
        configLoaded.value = true
    }
}

/** 渲染人机验证组件 */
async function renderTurnstile() {
    if (!siteKey.value || !turnstileRef.value) {
        return
    }
    try {
        await loadTurnstileScript()
        removeTurnstile()
        widgetId = window.turnstile.render(turnstileRef.value, {
            sitekey: siteKey.value,
            callback: (token) => {
                turnstileToken.value = token
            },
            'expired-callback': () => {
                turnstileToken.value = ''
            }
        })
    } catch {
        message.warning('人机验证组件加载失败，请稍后重试')
    }
}

/** 重置人机验证（验证码 token 是一次性的） */
function resetTurnstile() {
    turnstileToken.value = ''
    if (widgetId !== null && window.turnstile) {
        try {
            window.turnstile.reset(widgetId)
        } catch {
            // 忽略
        }
    }
}

watch(open, async (value) => {
    if (value) {
        reset()
        await ensureConfig()
        await nextTick()
        renderTurnstile()
    } else {
        removeTurnstile()
    }
})

const canSendCode = computed(() => {
    if (sending.value || countdown.value > 0) {
        return false
    }
    if (!EMAIL_RE.test(email.value.trim())) {
        return false
    }
    return !siteKey.value || !!turnstileToken.value
})
const canVerify = computed(() => EMAIL_RE.test(email.value.trim()) && /^\d{6}$/.test(code.value.trim()) && !submitting.value)

async function handleSendCode() {
    if (!canSendCode.value) {
        return
    }
    sending.value = true
    try {
        await sendReaderCode({
            email: email.value.trim(),
            turnstileToken: turnstileToken.value || undefined
        })
        message.success('验证码已发送，请查收邮件')
        startCountdown()
    } catch {
        // 错误提示已由 readerRequest 统一弹出
    } finally {
        sending.value = false
        resetTurnstile()
    }
}

async function handleVerify() {
    if (!canVerify.value) {
        return
    }
    submitting.value = true
    try {
        const res = await verifyReaderCode({ email: email.value.trim(), code: code.value.trim() })
        message.success('登录成功')
        emit('success', res?.result?.reader || null)
        open.value = false
    } catch {
        // 错误提示已由 readerRequest 统一弹出
    } finally {
        submitting.value = false
    }
}

function handleClose() {
    open.value = false
}
</script>

<style scoped>
.reader-login__tip {
    margin: 0 0 14px;
    color: #999;
    font-size: 13px;
    line-height: 1.6;
}

.reader-login__input {
    margin-bottom: 12px;
}

.reader-login__code-row {
    display: flex;
    gap: 10px;
    margin-bottom: 12px;
}

.reader-login__send {
    flex-shrink: 0;
    min-width: 108px;
    height: 40px;
}

.reader-login__turnstile {
    margin-bottom: 12px;
}

.reader-login__submit {
    height: 40px;
}
</style>