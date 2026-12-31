<template>
    <div
        class="files-upload-mask"
        :class="{
            'files-upload-mask--fullscreen': fullscreen,
            'is-ready': state.phase === 'ready',
            'is-done': state.phase === 'done',
            'is-interrupted': state.phase === 'interrupted'
        }"
    >
        <CardShell class="files-upload-panel files-upload-panel--batch" :scrollable="false">
            <div class="files-upload-panel-inner">
                <button
                    type="button"
                    class="files-upload-close"
                    title="关闭"
                    @click="emit('close')"
                >
                    ×
                </button>
                <div class="files-upload-head">
                    <span class="files-upload-spinner"></span>
                    <span class="files-upload-title">{{ titleText }}</span>
                </div>
                <div class="files-upload-row">
                    <span class="files-upload-label">整体进度：</span>
                    <div class="files-upload-progress">
                        <div class="files-upload-progress-bar" :style="{ width: `${barPercent}%` }"></div>
                        <span class="files-upload-progress-text">
                            {{ percentText }}（{{ state.countText }}）
                        </span>
                    </div>
                </div>
                <div class="files-upload-row">
                    <span class="files-upload-label">文件大小：</span>
                    <span class="files-upload-value">{{ state.sizeText }}</span>
                </div>
                <div class="files-upload-row">
                    <span class="files-upload-label">上传耗时：</span>
                    <span class="files-upload-value">{{ state.timeText }}</span>
                </div>
                <div class="files-upload-row">
                    <span class="files-upload-label">总览信息：</span>
                    <span class="files-upload-value">
                        成功 {{ successCount }} 个，失败 {{ failedCount }} 个
                    </span>
                </div>
                <div class="files-upload-table">
                    <Table ref="tableRef" :grid-option="gridOption" />
                </div>
                <div
                    v-if="state.phase === 'ready'"
                    class="files-upload-actions files-upload-actions--batch"
                >
                    <span v-if="readyTip" class="files-upload-ready-tip">{{ readyTip }}</span>
                    <button
                        type="button"
                        class="files-upload-btn files-upload-btn--primary"
                        :disabled="!canStart"
                        @click="emit('start')"
                    >
                        开始上传
                    </button>
                </div>
                <div
                    v-if="state.phase === 'done'"
                    class="files-upload-actions files-upload-actions--batch"
                >
                    <button
                        type="button"
                        class="files-upload-btn"
                        @click="emit('dismiss')"
                    >
                        关闭
                    </button>
                </div>
                <div
                    v-if="!state.running && failedCount > 0"
                    class="files-upload-actions files-upload-actions--batch"
                >
                    <button
                        type="button"
                        class="files-upload-btn files-upload-btn--primary"
                        @click="emit('retryFailed')"
                    >
                        重试失败文件
                    </button>
                    <button
                        type="button"
                        class="files-upload-btn"
                        @click="emit('dismiss')"
                    >
                        关闭
                    </button>
                </div>
            </div>
        </CardShell>
    </div>
</template>
<script setup>
import { computed, h, ref, watch } from 'vue'
import CardShell from '@/components/CardShell/src/index.vue'
import { Table } from '@/components/Table'

/**
 * 多文件/文件夹上传遮罩：状态由 uploadTrigger 传入的响应式 state 驱动
 */
const props = defineProps({
    state: {
        type: Object,
        required: true
    },
    fullscreen: {
        type: Boolean,
        default: false
    }
})
const emit = defineEmits(['close', 'dismiss', 'start', 'retry', 'retryFailed', 'delete'])

const tableRef = ref(null)
const barPercent = computed(() => Math.max(0, Math.min(100, props.state.percent)))
const percentText = computed(() => `${Math.round(barPercent.value)}%`)
const titleText = computed(() => {
    if (props.state.phase === 'ready') {
        return '待上传'
    }
    if (props.state.phase === 'preparing') {
        return '正在准备文件夹…'
    }
    if (props.state.phase === 'done') {
        return '上传完成'
    }
    if (props.state.phase === 'interrupted') {
        return '上传中断'
    }
    return '正在上传'
})
const failedCount = computed(() => props.state.rows.filter((row) => row.status === 'error').length)
const successCount = computed(() => props.state.rows.filter((row) => row.status === 'success').length)
const readyTip = computed(() => {
    if (props.state.rows.some((row) => row.status === 'unsupported')) {
        return '请先移除不支持的文件'
    }
    if (props.state.rows.some((row) => row.status === 'oversized')) {
        return '请先移除超出大小限制的文件'
    }
    return ''
})
const canStart = computed(() => props.state.rows.length > 0 && props.state.rows.every((row) => row.uploadable))

/** 仅上传失败且空闲时显示重试 */
function canRetry(row) {
    if (props.state.running || props.state.phase === 'preparing') {
        return false
    }
    return row.status === 'error'
}

/** 待上传阶段允许移除不支持/超限的行；上传后仅失败行显示删除按钮 */
function canDelete(row) {
    if (props.state.phase === 'preparing' || row.removed) {
        return false
    }
    if (props.state.phase === 'ready') {
        return !row.uploadable
    }
    return row.status === 'error'
}

/** 进度列：等待/失败展示状态文字，其余展示进度条与百分比 */
function renderProgress(row) {
    if (row.status === 'waiting') {
        return h('span', { class: 'files-upload-cell-state' }, '等待')
    }
    if (row.status === 'unsupported') {
        return h('span', {
            class: 'files-upload-cell-state files-upload-file-failed',
            title: row.errorMessage
        }, '不支持')
    }
    if (row.status === 'oversized') {
        return h('span', {
            class: 'files-upload-cell-state files-upload-file-failed',
            title: row.errorMessage
        }, '超出限制')
    }
    if (row.status === 'error') {
        return h('span', {
            class: 'files-upload-cell-state files-upload-file-failed',
            title: row.errorMessage
        }, '失败')
    }
    const percent = Math.max(0, Math.min(100, row.percent || 0))
    return h('div', {
        class: ['files-upload-cell-progress', { 'is-success': row.status === 'success' }]
    }, [
        h('div', { class: 'files-upload-cell-progress-bar', style: { width: `${percent}%` } }),
        h('span', { class: 'files-upload-cell-progress-text' }, `${Math.round(percent)}%`)
    ])
}

/** 进度列内容：进度展示 + 行内重试/删除按钮 */
function renderProgressCell(row) {
    const parts = [
        h('div', { class: 'files-upload-cell-progress-main' }, [renderProgress(row)])
    ]
    const buttons = []
    if (canRetry(row)) {
        buttons.push(h('button', {
            type: 'button',
            class: 'files-upload-file-retry',
            onClick: (event) => {
                event.stopPropagation()
                emit('retry', row)
            }
        }, '重试'))
    }
    if (canDelete(row)) {
        buttons.push(h('button', {
            type: 'button',
            class: 'files-upload-file-delete',
            onClick: (event) => {
                event.stopPropagation()
                emit('delete', row)
            }
        }, '删除'))
    }
    if (buttons.length > 0) {
        parts.push(h('div', { class: 'files-upload-cell-actions' }, buttons))
    }
    return h('div', { class: 'files-upload-cell-progress-wrap' }, parts)
}

const columns = [
    {
        title: '文件名称',
        field: 'path',
        filters: [],
        slots: {
            default: ({ row }) => h('span', {
                class: 'files-upload-cell-name',
                title: row.path
            }, row.path)
        }
    },
    {
        title: '大小',
        field: 'sizeText',
        width: 90,
        filters: []
    },
    {
        title: '进度',
        field: 'percent',
        width: 190,
        filters: [],
        slots: {
            default: ({ row }) => renderProgressCell(row)
        }
    }
]

const gridOption = {
    query: true,
    border: false,
    round: false,
    height: 'auto',
    showOverflow: false,
    showHeaderOverflow: false,
    columnAutoWidth: false,
    toolbarConfig: { enabled: false },
    scrollX: { enabled: false },
    scrollY: { enabled: true },
    scrollbarConfig: { width: 8, height: 8 },
    'row-config': {
        useKey: true,
        keyField: 'key',
        isHover: true,
        height: 32,
        isCurrent: false
    },
    columns,
    data: () => Promise.resolve(props.state.rows.slice())
}

/** 删除行后行数变化，重新加载表格数据 */
watch(
    () => props.state.rows.length,
    () => {
        tableRef.value?.reload?.()
    }
)
</script>
