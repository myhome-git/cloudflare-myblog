<template>
    <div class="node-mask">
        <CardShell class="node-panel" :scrollable="false">
            <div class="node-panel-inner">
                <div class="node-head">
                    {{ title }}
                </div>
                <div v-if="loading" class="node-tip">
                    正在加载节点列表…
                </div>
                <div v-else-if="!nodes.length" class="node-tip">
                    暂无可用的云存储节点，请先在后台「云存储节点」中添加并启用节点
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
                    </label>
                </div>
                <div class="node-actions">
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
                </div>
            </div>
        </CardShell>
    </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import CardShell from '@/components/CardShell/src/index.vue'
import { createApi } from '@/hooks/useApi'

const props = defineProps({
    title: {
        type: String,
        default: '选择云存储节点'
    },
    backupOnly: {
        type: Boolean,
        default: false
    }
})
const emit = defineEmits(['confirm', 'cancel'])

const api = createApi({
    options: { url: '/admin/storageNode/options', method: 'get' }
})

const loading = ref(true)
const nodes = ref([])
const selectedId = ref(null)

function formatCapacity(bytes) {
    const value = Number(bytes) || 0
    if (value <= 0) {
        return '0 GB'
    }
    if (value >= 1e9) {
        return `${(value / 1e9).toFixed(2)} GB`
    }
    if (value >= 1e6) {
        return `${(value / 1e6).toFixed(2)} MB`
    }
    if (value >= 1e3) {
        return `${(value / 1e3).toFixed(2)} KB`
    }
    return `${value} B`
}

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
    const node = nodes.value.find((item) => Number(item.id) === Number(selectedId.value))
    if (node) {
        emit('confirm', node)
    }
}

onMounted(async() => {
    try {
        const res = await api.options(null, { _isShowMessage: false })
        const list = res?.result || []
        nodes.value = props.backupOnly ? list.filter((item) => item.allow_backup) : list
        const firstAvailable = nodes.value.find((item) => !isFull(item))
        selectedId.value = firstAvailable ? Number(firstAvailable.id) : null
    } catch {
        nodes.value = []
    } finally {
        loading.value = false
    }
})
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

.node-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 320px;
    overflow-y: auto;
    margin-bottom: 14px;
}

.node-item {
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
