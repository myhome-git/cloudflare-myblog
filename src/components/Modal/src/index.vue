<template>
    <el-dialog
        v-model="open"
        :width="dialogWidth"
        :class="dialogClass"
        :show-close="false"
        :close-on-click-modal="maskClosable"
        :destroy-on-close="true"
        align-center
        append-to-body
    >
        <template #header>
            <div ref="modalTitleRef" class="c-modal-head">
                <slot name="title">
                    <el-icon v-if="statusIcon" class="c-modal-head-icon">
                        <component :is="statusIcon" />
                    </el-icon>
                    <span class="c-modal-head-text">{{ titleText }}</span>
                    <div class="title-button">
                        <el-button
                            v-if="props.fullscreen || props.allowFullscreen"
                            text
                            :class="{ 'is-restore': fullscreen }"
                            :title="fullscreen ? '恢复' : '全屏'"
                            :aria-label="fullscreen ? '恢复' : '全屏'"
                            @click="handleClickFullscreen"
                        >
                            <el-icon>
                                <FullScreen v-if="!fullscreen" />
                                <CopyDocument v-else />
                            </el-icon>
                        </el-button>
                        <el-button text @click="onClickCancel">
                            <el-icon><Close /></el-icon>
                        </el-button>
                    </div>
                </slot>
            </div>
        </template>
        <CardShell :enabled="useCardShell">
            <div class="diy-form" :style="{ height: formatHeight(props.height) }">
                <slot name="default">
                    表单内容
                </slot>
            </div>
        </CardShell>
        <template #footer>
            <div class="c-modal-foot">
                <el-button v-bind="cancelButtonProps" @click="onClickCancel">
                    {{ cancelText }}
                </el-button>
                <el-button
                    v-bind="okButtonProps"
                    :loading="confirmLoading"
                    @click="onClickOK"
                >
                    {{ okText }}
                </el-button>
            </div>
        </template>
    </el-dialog>
</template>
<script lang="ts" setup>
// 模态对话框（Element Plus 版）
import { computed, ref } from 'vue'
import { Close, CopyDocument, Edit, FullScreen, Plus, View } from '@element-plus/icons-vue'
import { toObject } from '@/utils/utils'
import CardShell from '@/components/CardShell/src/index.vue'
import useModalDrag from './useModalDrag'

const props = defineProps({
    title: {
        type: [String, Function],
        default: '提示'
    },
    status: {
        type: String,
        required: true
    },
    maskClosable: {
        type: Boolean
    },
    fullscreen: {
        type: Boolean,
        default: false
    },
    /** 是否允许全屏：显示标题栏全屏/恢复按钮（初始是否全屏仍由 fullscreen 决定） */
    allowFullscreen: {
        type: Boolean,
        default: false
    },
    width: {
        type: Number
    },
    height: {
        type: [Number, String]
    },
    visible: {
        type: [Boolean, Function],
        default: true
    },
    disabled: {
        type: [Boolean, Function],
        default: false
    },
    handleClickOK: {
        type: Function
    },
    handleClickCancel: {
        type: Function
    },
    okButtonProps: {
        type: Object,
        default: () => ({})
    },
    cancelButtonProps: {
        type: Object,
        default: () => ({})
    },
    cancelText: {
        type: [String, Function],
        default: '取消'
    },
    okText: {
        type: [String, Function],
        default: '确定'
    },
    /** 是否由 Modal 自动套 CardShell 薄壳；传 false 时由弹窗内容自行使用 CardShell 布局 */
    cardShell: {
        type: Boolean,
        default: true
    }
})

const open = defineModel<boolean>('open')
const fullscreen = ref(props.fullscreen)
const confirmLoading = ref(false)
const modalTitleRef = ref<HTMLElement | null>(null)

const titleText = computed(() => String(toObject(props.title) || ''))
const okText = computed(() => String(toObject(props.okText) || '确定'))
const cancelText = computed(() => String(toObject(props.cancelText) || '取消'))
const dialogWidth = computed(() => (props.width ? `${props.width}px` : '520px'))
// 确认类弹窗（confirm）同样套 CardShell，与新增/编辑弹窗保持一致的卡片外观
const isConfirmModal = computed(() => props.status === 'confirm')
// cardShell=false 表示由弹窗内容自行使用 CardShell 布局，关闭顶层薄壳
const useCardShell = computed(() => props.cardShell !== false)
// 必须跟随响应式 fullscreen 状态，点击全屏/退出全屏时才会实时切换样式
const dialogClass = computed(() => [
    'c-modal-win',
    fullscreen.value ? 'is-fullscreen' : '',
    useCardShell.value ? '' : 'is-no-shell',
    isConfirmModal.value ? 'is-confirm' : ''
])

/** 状态图标：add / edit / view 三种 */
const statusIcon = computed(() => {
    const status = props.status || ''
    if (status.includes('add')) { return Plus }
    if (status.includes('edit')) { return Edit }
    if (status.includes('view')) { return View }
    return null
})

/** 按钮是否可见：visible === false 或 view 态时隐藏 */
const buttonVisible = computed(() => (
    toObject(props.visible) !== false && props.status !== 'view'
))

/** antd 的按钮配置 → el-button 配置 */
function normalizeButtonProps(raw: any, visible: boolean, disabled: boolean, defaultType = '') {
    const source = toObject(raw) || {}
    const result: any = {
        style: { ...(source.style || {}), display: visible ? 'inline-block' : 'none' },
        disabled
    }
    if (defaultType) { result.type = defaultType }
    if (['primary', 'danger', 'success', 'warning', 'info'].includes(source.type)) {
        result.type = source.type
    } else if (source.type === 'text') {
        result.text = true
    } else if (source.type === 'link') {
        result.link = true
    }
    if (source.danger) { result.type = 'danger' }
    if (source.ghost) { result.plain = true }
    if (source.loading !== undefined) { result.loading = !!source.loading }
    return result
}

const okButtonProps = computed(() => (
    normalizeButtonProps(props.okButtonProps, buttonVisible.value, !!toObject(props.disabled), 'primary')
))
const cancelButtonProps = computed(() => (
    normalizeButtonProps(props.cancelButtonProps, buttonVisible.value, !!toObject(props.disabled))
))

function formatHeight(height: any) {
    if (typeof height === 'number') { return `${height}px` }
    return height || '100%'
}

const maskClosable = computed(() => {
    if (props.maskClosable !== undefined) { return props.maskClosable }
    return props.status === 'view'
})

/** 确认按钮：统一处理同步/异步错误，返回 false 时保持弹窗打开 */
async function onClickOK(e: MouseEvent) {
    if (!props.handleClickOK) {
        defaultHandleCancel()
        return
    }
    confirmLoading.value = true
    try {
        const result = await Promise.resolve(props.handleClickOK(e))
        if (result !== false) { defaultHandleCancel() }
        return result
    } catch {
        return false
    } finally {
        confirmLoading.value = false
    }
}

async function onClickCancel(e: MouseEvent) {
    if (props.handleClickCancel) {
        const result = await props.handleClickCancel(e)
        if (result !== false) { defaultHandleCancel() }
        return result
    }
    defaultHandleCancel()
    return undefined
}

function handleClickFullscreen() {
    fullscreen.value = !fullscreen.value
}

function defaultHandleCancel() {
    open.value = false
}

// 拖动
useModalDrag(modalTitleRef, { isFullscreen: fullscreen })
</script>
<style src="./modal.css"></style>
