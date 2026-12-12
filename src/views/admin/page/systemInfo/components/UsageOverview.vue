<template>
    <div class="usage-overview">
        <div class="metrics">
            <div class="metric">
                <span class="metric-label">已用</span>
                <span class="metric-value">{{ usedText }}</span>
                <span v-if="disk.limited" class="metric-sub">/ {{ maxText }}</span>
                <a-tooltip title="1 GB = 1,000,000,000 字节，与 Cloudflare 的额度、计费口径一致">
                    <InfoCircleOutlined class="metric-icon" />
                </a-tooltip>
            </div>

            <div class="metric">
                <span class="metric-label">剩余</span>
                <span class="metric-value">{{ remainingText }}</span>
            </div>

            <div class="metric">
                <span class="metric-label">使用率</span>
                <span class="metric-value" :class="percentClass">{{ percent }}%</span>
            </div>

            <!-- 统计时间与「重新统计」由父级传入，放在指标行右侧 -->
            <div class="metric-extra">
                <slot name="extra" />
            </div>
        </div>

        <a-progress
            v-if="disk.limited"
            :percent="percent"
            :status="progressStatus"
            :show-info="false"
            :stroke-color="progressColor"
            :stroke-width="6"
            class="usage-progress"
        />

        <div class="usage-hint">
            合计 = 文件占用 + 数据库备份占用，两个桶共用同一份账号级免费额度。
            <template v-if="!disk.limited">
                当前未配置上限，不限制。
            </template>
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { InfoCircleOutlined } from '@ant-design/icons-vue'
import { formatCapacity } from '@/hooks/useUploadFile'

const props = defineProps({
    // 后端 /api/admin/system/info 的 disk 段
    disk: {
        type: Object,
        default: () => ({})
    }
})

const usedText = computed(() => formatCapacity(props.disk.used))
const maxText = computed(() => (props.disk.limited ? formatCapacity(props.disk.max) : '不限制'))
const remainingText = computed(() => (props.disk.limited ? formatCapacity(props.disk.remaining) : '—'))
const percent = computed(() => Number(props.disk.percent) || 0)

/** 80% 起提示注意，95% 起标红；与常见的磁盘告警阈值一致 */
const progressStatus = computed(() => {
    if (percent.value >= 95) {
        return 'exception'
    }
    if (percent.value >= 80) {
        return 'active'
    }
    return 'normal'
})

const progressColor = computed(() => {
    if (percent.value >= 95) {
        return '#ff4d4f'
    }
    if (percent.value >= 80) {
        return '#faad14'
    }
    return 'var(--app-primary)'
})

/** 使用率数值与进度条同步变色，一眼能看出是否接近上限 */
const percentClass = computed(() => {
    if (percent.value >= 95) {
        return 'is-danger'
    }
    if (percent.value >= 80) {
        return 'is-warn'
    }
    return ''
})
</script>

<style scoped>
.metrics {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 8px 28px;
}

.metric {
    display: flex;
    align-items: baseline;
    gap: 6px;
    line-height: 1.4;
}

.metric-label {
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    font-size: 12px;
}

.metric-value {
    color: var(--app-text, rgba(0, 0, 0, 0.88));
    font-size: 18px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
}

.metric-value.is-warn {
    color: #faad14;
}

.metric-value.is-danger {
    color: #ff4d4f;
}

.metric-sub {
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    font-size: 12px;
    font-variant-numeric: tabular-nums;
}

.metric-icon {
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    font-size: 12px;
    cursor: help;
}

.metric-extra {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
}

.usage-progress {
    margin: 6px 0 0;
}

.usage-progress :deep(.ant-progress-outer) {
    padding-right: 0;
}

.usage-hint {
    margin-top: 6px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    font-size: 12px;
    line-height: 1.6;
}
</style>
