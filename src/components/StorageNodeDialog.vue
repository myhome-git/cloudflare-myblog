<template>
    <div class="node-mask">
        <CardShell class="node-panel" :scrollable="false">
            <div class="node-panel-inner">
                <div class="node-head">
                    {{ title }}
                </div>
                <div v-if="loading" class="node-tip">
                    正在获取云存储节点...
                </div>
                <div v-else-if="errorMessage" class="node-tip node-error">
                    {{ errorMessage }}
                </div>
                <div v-else-if="!nodes.length" class="node-tip">
                    {{ emptyText }}
                </div>
                <div v-else class="node-list">
                    <label
                        v-for="node in nodes"
                        :key="node.id"
                        class="node-item"
                        :class="{ 'is-active': selectedId === node.id, 'is-disabled': isFull(node) }"
                    >
                        <input
                            v-model="selectedId"
                            type="radio"
                            name="storage-node"
                            :value="node.id"
                            :disabled="isFull(node)"
                        >
                        <div class="node-info">
                            <div class="node-name">
                                {{ node.name }}
                            </div>
                            <div class="node-meta">
                                {{ usageText(node) }}
                            </div>
                        </div>
                        <span v-if="Number(node.is_default) === 1" class="node-default-badge">默认</span>
                    </label>
                </div>
                <div class="node-actions">
                    <template v-if="!loading && errorMessage">
                        <button type="button" class="node-btn node-btn--primary" @click="emit('retry')">
                            重试
                        </button>
                    </template>
                    <template v-else>
                        <button type="button" class="node-btn" @click="emit('cancel')">
                            取消
                        </button>
                        <button
                            type="button"
                            class="node-btn node-btn--primary"
                            :disabled="!selectedId"
                            @click="onConfirm"
                        >
                            确定
                        </button>
                    </template>
                </div>
            </div>
        </CardShell>
    </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import CardShell from '@/components/CardShell/src/index.vue'
import { formatCapacity } from '@/hooks/useUploadFile'

const props = defineProps({
    title: {
        type: String,
        default: '选择云存储节点'
    },
    backupOnly: {
        type: Boolean,
        default: false
    },
    loading: {
        type: Boolean,
        default: false
    },
    errorMessage: {
        type: String,
        default: ''
    },
    nodes: {
        type: Array,
        default: () => []
    }
})
const emit = defineEmits(['confirm', 'cancel', 'retry'])

const selectedId = ref(null)

const emptyText = computed(() => (
    props.backupOnly
        ? '暂无可用的备份节点，请先在后台「云存储节点」中开启节点的「允许备份」并启用节点'
        : '暂无可用的文件节点，请先在后台「云存储节点」中添加并启用节点'
))

function isFull(node) {
    const usage = node?.usage || {}
    if (!usage.limited) {
        return false
    }
    return Number(usage.used) >= Number(usage.max)
}

function usageText(node) {
    const usage = node?.usage || {}
    if (usage.limited) {
        return `已用 ${formatCapacity(usage.used)} / 上限 ${formatCapacity(usage.max)}（${usage.percent || 0}%）`
    }
    return `已用 ${formatCapacity(usage.used)}（不限容量）`
}

function onConfirm() {
    const node = props.nodes.find((item) => Number(item.id) === Number(selectedId.value))
    if (node) {
        emit('confirm', node)
    }
}

// 列表返回（或重试后）优先选中默认节点，其次第一个未满节点
watch(() => props.nodes, (list) => {
    const defaultNode = list.find((item) => Number(item.is_default) === 1 && !isFull(item))
    const firstAvailable = defaultNode || list.find((item) => !isFull(item))
    selectedId.value = firstAvailable ? Number(firstAvailable.id) : null
}, { immediate: true })
</script>

<style scoped>
.node-mask {
    position: fixed;
    inset: 0;
    z-index: 3000;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.45);
}

.node-panel {
    /* 覆盖 CardShell 的 flex: 1，否则会被遮罩层 flex 拉伸成整屏宽 */
    flex: none;
    width: min(460px, calc(100vw - 32px));
}

.node-panel-inner {
    padding: 18px 20px 16px;
}

.node-head {
    font-size: 16px;
    font-weight: 600;
    color: var(--app-text, rgba(0, 0, 0, 0.88));
    margin-bottom: 12px;
}

.node-tip {
    padding: 16px 0;
    font-size: 13px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.55));
}

.node-error {
    color: var(--app-danger, #e5484d);
}

.node-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 320px;
    overflow-y: auto;
    margin-bottom: 14px;
}

.node-item {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 8px;
    border: 1px solid var(--app-border, #e5e7eb);
    background: var(--app-surface, #fff);
    cursor: pointer;
    transition: all 0.2s;
}

.node-default-badge {
    position: absolute;
    top: 0;
    right: 0;
    padding: 0 8px;
    font-size: 12px;
    font-weight: 500;
    line-height: 20px;
    border-radius: 0 7px 0 8px;
    background: var(--el-color-primary, #409eff);
    color: #fff;
}

.node-item.is-active {
    border-color: var(--app-primary, #0d9488);
    background: var(--app-active, rgba(13, 148, 136, 0.08));
}

.node-item.is-disabled {
    cursor: not-allowed;
    opacity: 0.55;
}

.node-item input {
    margin-top: 3px;
}

.node-info {
    min-width: 0;
    flex: 1;
    padding-right: 48px;
}

.node-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--app-text, rgba(0, 0, 0, 0.88));
}

.node-meta {
    margin-top: 4px;
    font-size: 12px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.55));
}

.node-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}

.node-btn {
    height: 32px;
    padding: 0 16px;
    border-radius: 6px;
    border: 1px solid var(--app-border, #e5e7eb);
    background: var(--app-surface, #fff);
    color: var(--app-text, rgba(0, 0, 0, 0.88));
    font-size: 13px;
    cursor: pointer;
}

.node-btn--primary {
    border-color: var(--app-primary, #0d9488);
    background: var(--app-primary, #0d9488);
    color: #fff;
}

.node-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}
</style>
