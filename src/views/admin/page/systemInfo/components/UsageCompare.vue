<template>
    <div class="usage-compare">
        <div class="section-head">
            <span class="section-title">占用对照</span>
            <a-tag v-if="allConsistent" color="green" class="head-tag">
                记录值与真实值一致
            </a-tag>
            <a-tag v-else color="orange" class="head-tag">
                存在偏差，见「差值」列
            </a-tag>
        </div>

        <a-table
            :columns="columns"
            :data-source="rows"
            :pagination="false"
            :scroll="{ x: 640 }"
            size="small"
            row-key="key"
        >
            <template #bodyCell="{ column, record }">
                <template v-if="column.dataIndex === 'label'">
                    <span>{{ record.label }}</span>
                    <span class="binding">{{ record.binding }}</span>
                </template>

                <template v-else-if="column.dataIndex === 'record'">
                    <span class="num">{{ formatCapacity(record.record) }}</span>
                </template>

                <template v-else-if="column.dataIndex === 'real'">
                    <template v-if="record.available">
                        <span class="num">{{ formatCapacity(record.real) }}</span>
                        <a-tooltip v-if="record.complete === false" title="对象超过 10 万个，只累加了前 10 万个">
                            <span class="partial">部分</span>
                        </a-tooltip>
                    </template>
                    <span v-else class="dim">未绑定</span>
                </template>

                <template v-else-if="column.dataIndex === 'objects'">
                    <span class="num">{{ record.recordObjects }}</span>
                    <span class="num dim"> / {{ record.available ? record.realObjects : '—' }}</span>
                </template>

                <!-- 差值为 0 一律留一个淡破折号：三行都写「一致」与顶部那个标签重复，
                     反而多了三个视觉噪点 -->
                <template v-else-if="column.dataIndex === 'diff'">
                    <span v-if="!record.available || record.diff === 0" class="dim">—</span>
                    <a-tooltip v-else :title="diffTip(record.diff)">
                        <span class="num" :class="record.diff > 0 ? 'over' : 'under'">
                            {{ record.diff > 0 ? '+' : '-' }}{{ formatCapacity(Math.abs(record.diff)) }}
                        </span>
                    </a-tooltip>
                </template>
            </template>
        </a-table>

        <div class="hint">
            <strong>记录值</strong>取自 D1 的 <code>SUM(size)</code>，上传拦截用它，秒级响应；
            <strong>真实值</strong>逐个列出 R2 对象累加，准确但慢，只在打开本页时算一次。
            差值为<strong>正</strong>说明对象被手工删过，为<strong>负</strong>说明存在孤儿对象。
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { formatCapacity } from '@/hooks/useUploadFile'

const props = defineProps({
    // 后端 /api/admin/system/info 的完整 result
    info: {
        type: Object,
        default: () => ({})
    }
})

/* 数字列右对齐：三行数字位数不同，左对齐时小数点参差，右对齐才能一眼比大小 */
const columns = [
    { title: '项目', dataIndex: 'label', key: 'label' },
    { title: '记录值（D1）', dataIndex: 'record', key: 'record', width: 130, align: 'right' },
    { title: '真实值（ListObjects）', dataIndex: 'real', key: 'real', width: 160, align: 'right' },
    { title: '对象数（记录 / 真实）', dataIndex: 'objects', key: 'objects', width: 160, align: 'right' },
    { title: '差值', dataIndex: 'diff', key: 'diff', width: 110, align: 'right' }
]

const rows = computed(() => {
    const disk = props.info.disk || {}
    const real = props.info.real || {}
    const diff = props.info.diff || {}
    const files = real.files || {}
    const backup = real.backup || {}
    const total = real.total || {}

    return [
        {
            key: 'files',
            label: '文件占用',
            binding: 'R2_FILES',
            record: disk.fileUsed || 0,
            recordObjects: disk.fileObjects || 0,
            real: files.bytes || 0,
            realObjects: files.objects || 0,
            available: files.available !== false,
            complete: files.complete,
            diff: diff.files || 0
        },
        {
            key: 'backup',
            label: '数据库备份占用',
            binding: 'R2_DATABASE_BACKUP',
            record: disk.backupUsed || 0,
            recordObjects: disk.backupObjects || 0,
            real: backup.bytes || 0,
            realObjects: backup.objects || 0,
            available: backup.available !== false,
            complete: backup.complete,
            diff: diff.backup || 0
        },
        {
            key: 'total',
            label: '合计',
            binding: '两个桶共用 10GB 免费额度',
            record: disk.used || 0,
            recordObjects: disk.objects || 0,
            real: total.bytes || 0,
            realObjects: total.objects || 0,
            available: true,
            complete: total.complete,
            diff: diff.total || 0
        }
    ]
})

const allConsistent = computed(() => rows.value.every((row) => !row.available || row.diff === 0))

function diffTip(value) {
    return value > 0
        ? '数据库里有记录，但 R2 上找不到对应对象'
        : 'R2 上有对象，但数据库里没有记录（孤儿对象）'
}
</script>

<style scoped>
.section-head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
}

.section-title {
    color: var(--app-text, rgba(0, 0, 0, 0.88));
    font-size: 13px;
    font-weight: 600;
}

.head-tag {
    margin-inline-end: 0;
    font-size: 12px;
    line-height: 18px;
}

.binding {
    margin-left: 6px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    font-size: 12px;
}

.num {
    font-variant-numeric: tabular-nums;
}

.dim {
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
}

.over {
    color: #ff4d4f;
    cursor: help;
}

.under {
    color: #1677ff;
    cursor: help;
}

.partial {
    margin-left: 6px;
    color: #faad14;
    font-size: 12px;
    cursor: help;
}

.hint {
    margin-top: 8px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    font-size: 12px;
    line-height: 1.7;
}

.hint code {
    padding: 1px 4px;
    border-radius: 3px;
    background: var(--app-hover, rgba(0, 0, 0, 0.05));
    font-size: 11px;
}
</style>
