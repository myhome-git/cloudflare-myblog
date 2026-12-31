<template>
    <el-dialog
        v-model="visible"
        :width="`${width}px`"
        class="c-confirm-dialog-win"
        :show-close="false"
        :close-on-click-modal="maskClosable"
        :close-on-press-escape="true"
        :destroy-on-close="true"
        align-center
        append-to-body
        @close="handleClose"
    >
        <template #header>
            <div class="c-confirm-dialog-head">
                <span class="c-confirm-dialog-title">{{ title }}</span>
                <el-button
                    text
                    class="c-confirm-dialog-close"
                    title="关闭"
                    @click="handleCancel"
                >
                    <el-icon><Close /></el-icon>
                </el-button>
            </div>
        </template>
        <CardShell :scrollable="false">
            <div class="c-confirm-dialog-body">
                <template v-for="(part, index) in messageParts" :key="index">
                    <span v-if="part.highlight" class="c-confirm-dialog-highlight">
                        {{ part.text }}
                    </span>
                    <template v-else>
                        {{ part.text }}
                    </template>
                </template>
            </div>
        </CardShell>
        <template v-if="showFooter" #footer>
            <div class="c-confirm-dialog-foot">
                <el-button v-if="showCancel" @click="handleCancel">
                    {{ cancelText }}
                </el-button>
                <el-button v-if="showOk" type="primary" @click="handleConfirm">
                    {{ okText }}
                </el-button>
            </div>
        </template>
    </el-dialog>
</template>
<script setup>
import { computed, ref } from 'vue'
import { ElButton, ElDialog, ElIcon } from 'element-plus'
import { Close } from '@element-plus/icons-vue'
import CardShell from '@/components/CardShell/src/index.vue'

/**
 * 确认/提示弹窗：独立渲染，正文默认嵌套 CardShell
 * 支持确定+取消、纯提醒（无底部按钮）、仅确定/仅取消等组合
 */
const props = defineProps({
    message: {
        type: String,
        default: ''
    },
    /** 需要标红高亮的文本片段 */
    highlight: {
        type: [String, Number],
        default: ''
    },
    title: {
        type: String,
        default: '提示'
    },
    okText: {
        type: String,
        default: '确定'
    },
    cancelText: {
        type: String,
        default: '取消'
    },
    width: {
        type: Number,
        default: 460
    },
    maskClosable: {
        type: Boolean,
        default: true
    },
    /** 是否显示确定按钮 */
    showOk: {
        type: Boolean,
        default: true
    },
    /** 是否显示取消按钮 */
    showCancel: {
        type: Boolean,
        default: true
    }
})
const emit = defineEmits(['confirm', 'cancel'])

const visible = ref(true)
let resolved = false

const showFooter = computed(() => props.showOk || props.showCancel)

const messageParts = computed(() => {
    const text = String(props.message || '')
    const target = props.highlight === undefined || props.highlight === null
        ? ''
        : String(props.highlight)
    const index = target ? text.indexOf(target) : -1
    if (index === -1) {
        return [{ text, highlight: false }]
    }
    return [
        { text: text.slice(0, index), highlight: false },
        { text: target, highlight: true },
        { text: text.slice(index + target.length), highlight: false }
    ].filter((part) => part.text !== '')
})

function finish(type) {
    if (resolved) {
        return
    }
    resolved = true
    visible.value = false
    emit(type)
}

function handleConfirm() {
    finish('confirm')
}

function handleCancel() {
    finish('cancel')
}

/** 点击遮罩或 ESC 关闭时按取消处理 */
function handleClose() {
    finish('cancel')
}
</script>
<style scoped>
:global(.c-confirm-dialog-win.el-dialog) {
    margin: auto;
    padding: 0;
    display: flex;
    flex-direction: column;
    max-height: calc(100vh - 40px);
    overflow: hidden;
    border-radius: var(--app-radius);
}

:global(.c-confirm-dialog-win .el-dialog__header) {
    padding: 0;
    margin: 0;
}

:global(.c-confirm-dialog-win .el-dialog__body) {
    padding: 0;
    border-radius: inherit;
    overflow: hidden;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background-color: var(--app-dialog-body-bg, var(--el-dialog-bg-color, transparent));
}

/* 提示文字 CardShell 紧贴 body，并继承父层圆角/直角 */
:global(.c-confirm-dialog-win .el-dialog__body .c-card-shell.style-enabled) {
    border: none;
    border-radius: inherit;
    box-shadow: none;
}

:global(.c-confirm-dialog-win .el-dialog__footer) {
    padding: 16px 24px;
    border-top: 1px solid rgba(238, 238, 238, 0.5);
}

.c-confirm-dialog-head {
    display: flex;
    align-items: center;
    padding: 16px 24px 12px;
    border-bottom: 1px solid var(--app-border, #eee);
}

.c-confirm-dialog-title {
    font-weight: 600;
    color: var(--app-text, #303133);
}

.c-confirm-dialog-close {
    margin-left: auto;
    padding: 5px;
    height: auto;
    font-size: 16px;
    color: var(--app-text-dim, #606266);
}

.c-confirm-dialog-body {
    line-height: 1.6;
    color: var(--el-text-color-primary, #303133);
}

.c-confirm-dialog-highlight {
    color: var(--el-color-danger, #f56c6c);
    font-size: 18px;
}

.c-confirm-dialog-foot {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}

.c-confirm-dialog-foot :deep(.el-button + .el-button) {
    margin-left: 0;
}
</style>
