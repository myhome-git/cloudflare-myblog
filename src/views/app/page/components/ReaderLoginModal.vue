<template>
    <a-modal
        :open="open"
        title="登录后解锁"
        :footer="null"
        :mask-closable="false"
        :width="420"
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
import { computed, onUnmounted, ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import { sendReaderCode, verifyReaderCode } from '../../api/reader'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const COUNTDOWN_SECONDS = 60

const open = defineModel('open', { type: Boolean, default: false })
const emit = defineEmits(['success'])

const email = ref('')
const code = ref('')
const sending = ref(false)
const submitting = ref(false)
const countdown = ref(0)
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

onUnmounted(clearTimer)

function reset() {
    email.value = ''
    code.value = ''
    countdown.value = 0
    clearTimer()
}

watch(open, (value) => {
    if (value) {
        reset()
    }
})

const canSendCode = computed(() => EMAIL_RE.test(email.value.trim()) && !sending.value && countdown.value <= 0)
const canVerify = computed(() => EMAIL_RE.test(email.value.trim()) && /^\d{6}$/.test(code.value.trim()) && !submitting.value)

async function handleSendCode() {
    if (!canSendCode.value) {
        return
    }
    sending.value = true
    try {
        await sendReaderCode({ email: email.value.trim() })
        message.success('验证码已发送，请查收邮件')
        startCountdown()
    } catch {
        // 错误提示已由 readerRequest 统一弹出
    } finally {
        sending.value = false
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
    margin-bottom: 16px;
}

.reader-login__send {
    flex-shrink: 0;
    min-width: 108px;
    height: 40px;
}

.reader-login__submit {
    height: 40px;
}
</style>