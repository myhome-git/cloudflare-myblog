<template>
    <a-modal
        :open="open"
        title="解锁本文"
        :footer="null"
        :width="460"
        :mask-closable="false"
        @cancel="handleClose"
    >
        <div class="pay-modal">
            <div class="pay-modal__summary">
                <div class="pay-modal__price">¥{{ priceText }}</div>
                <div class="pay-modal__desc">单篇解锁 · 永久有效 · 同一邮箱换设备也能看</div>
            </div>

            <a-tabs v-model:activeKey="activeTab">
                <a-tab-pane key="afdian" tab="爱发电支付">
                    <div class="pay-modal__body">
                        <ol class="pay-modal__steps">
                            <li>点击下方按钮去爱发电付款（金额 ¥{{ priceText }}）</li>
                            <li>
                                付款时在「留言 / 备注」里填写单号：
                                <a-tag class="pay-modal__remark">{{ orderRemark || '生成中…' }}</a-tag>
                                <a-button
                                    v-if="orderRemark"
                                    type="link"
                                    size="small"
                                    @click="copyRemark"
                                >
                                    复制
                                </a-button>
                            </li>
                            <li>付款后回到本页，会自动检测并解锁</li>
                        </ol>
                        <a-button
                            type="primary"
                            block
                            size="large"
                            :disabled="!orderRemark || !productUrl"
                            @click="openAfdian"
                        >
                            去爱发电支付
                        </a-button>
                        <p v-if="!productUrl" class="pay-modal__warn">
                            站长尚未配置爱发电商品页，请先使用兑换码。
                        </p>
                        <div class="pay-modal__status">{{ statusText }}</div>
                    </div>
                </a-tab-pane>

                <a-tab-pane key="redeem" tab="兑换码">
                    <div class="pay-modal__body">
                        <p class="pay-modal__hint">输入站长发放的兑换码，立即解锁本文。</p>
                        <a-input
                            v-model:value="code"
                            class="pay-modal__code"
                            placeholder="输入兑换码"
                            size="large"
                            :disabled="redeeming"
                            @press-enter="handleRedeem"
                        />
                        <a-button
                            type="primary"
                            block
                            size="large"
                            :loading="redeeming"
                            :disabled="!code.trim()"
                            @click="handleRedeem"
                        >
                            立即兑换
                        </a-button>
                    </div>
                </a-tab-pane>
            </a-tabs>
        </div>
    </a-modal>
</template>

<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import { createPayOrder, getPayOrder, redeemPayCode } from '../../api/pay'

const POLL_INTERVAL = 2000
const MAX_POLL_COUNT = 150

const open = defineModel('open', { type: Boolean, default: false })
const props = defineProps({
    articleId: {
        type: [Number, String],
        default: 0
    },
    price: {
        type: Number,
        default: 0
    }
})
const emit = defineEmits(['success', 'unauthorized'])

const activeTab = ref('afdian')
const orderId = ref(0)
const orderRemark = ref('')
const productUrl = ref('')
const creating = ref(false)
const redeeming = ref(false)
const code = ref('')
const statusText = ref('')
const paid = ref(false)
let pollTimer = null

const priceText = computed(() => ((Number(props.price) || 0) / 100).toFixed(2))

function stopPoll() {
    if (pollTimer) {
        clearInterval(pollTimer)
        pollTimer = null
    }
}

function finishSuccess() {
    if (paid.value) {
        return
    }
    paid.value = true
    stopPoll()
    message.success('解锁成功')
    emit('success')
    open.value = false
}

async function pollOrder() {
    if (!orderId.value || paid.value) {
        return
    }
    try {
        const res = await getPayOrder(orderId.value, { _isShowMessage: false })
        const status = res?.result?.status
        if (status === 'paid') {
            finishSuccess()
        } else if (status === 'closed') {
            statusText.value = '订单已关闭，请刷新后重试'
            stopPoll()
        }
    } catch {
        // 轮询失败不打扰用户，下个周期继续
    }
}

function startPoll() {
    stopPoll()
    let count = 0
    pollTimer = setInterval(() => {
        count += 1
        if (count > MAX_POLL_COUNT) {
            statusText.value = '等待超时，付款后若未解锁请联系站长'
            stopPoll()
            return
        }
        pollOrder()
    }, POLL_INTERVAL)
}

async function createOrder() {
    creating.value = true
    statusText.value = '正在创建订单…'
    try {
        const res = await createPayOrder({ articleId: props.articleId })
        const result = res?.result || {}
        orderId.value = Number(result.id) || 0
        orderRemark.value = result.remark || result.out_trade_no || ''
        productUrl.value = result.product_url || ''
        statusText.value = '等待支付…'
        // 创建订单接口不带 id 时，用 remark 回查不到订单，需要服务端返回 id；兜底提示
        if (!orderId.value) {
            statusText.value = '订单创建成功，请按备注单号付款'
        } else {
            startPoll()
        }
    } catch (error) {
        statusText.value = error?.data?.message || '订单创建失败'
    } finally {
        creating.value = false
    }
}

async function handleRedeem() {
    const value = code.value.trim()
    if (!value) {
        return
    }
    redeeming.value = true
    try {
        await redeemPayCode({ code: value, articleId: props.articleId })
        finishSuccess()
    } catch {
        // 错误提示由 readerRequest 统一弹出
    } finally {
        redeeming.value = false
    }
}

function openAfdian() {
    if (!productUrl.value) {
        return
    }
    window.open(productUrl.value, '_blank', 'noopener,noreferrer')
}

async function copyRemark() {
    if (!orderRemark.value) {
        return
    }
    try {
        await navigator.clipboard.writeText(orderRemark.value)
        message.success('单号已复制')
    } catch {
        message.info(`单号：${orderRemark.value}`)
    }
}

function handleClose() {
    open.value = false
}

function reset() {
    stopPoll()
    orderId.value = 0
    orderRemark.value = ''
    productUrl.value = ''
    code.value = ''
    statusText.value = ''
    paid.value = false
    activeTab.value = 'afdian'
}

watch(open, (value) => {
    if (value) {
        reset()
        createOrder()
    } else {
        stopPoll()
    }
})

onUnmounted(stopPoll)
</script>

<style scoped>
.pay-modal__summary {
    margin-bottom: 4px;
    text-align: center;
}

.pay-modal__price {
    font-size: 26px;
    font-weight: 700;
    color: #ff5722;
}

.pay-modal__desc {
    margin-top: 4px;
    color: #999;
    font-size: 12px;
}

.pay-modal__body {
    padding-top: 4px;
}

.pay-modal__steps {
    margin: 0 0 14px;
    padding-left: 18px;
    color: #666;
    font-size: 13px;
    line-height: 1.9;
}

.pay-modal__remark {
    margin: 0 4px;
    font-family: Consolas, monospace;
}

.pay-modal__status {
    margin-top: 10px;
    color: #999;
    font-size: 12px;
    text-align: center;
}

.pay-modal__warn {
    margin-top: 8px;
    color: #d4380d;
    font-size: 12px;
}

.pay-modal__hint {
    margin-bottom: 12px;
    color: #999;
    font-size: 13px;
}

.pay-modal__code {
    margin-bottom: 14px;
}
</style>