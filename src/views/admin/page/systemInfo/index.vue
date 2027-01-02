<template>
    <div v-loading="loading" class="system-info">
        <div class="info-head">
            <div class="info-title">
                存储容量对账
                <span v-if="checkedText" class="checked-at">{{ checkedText }} 统计</span>
            </div>
            <el-button size="small" :loading="loading" @click="load">
                <el-icon class="btn-icon"><Refresh /></el-icon>
                重新统计
            </el-button>
        </div>

        <el-table :data="nodes" size="small" empty-text="暂未配置云存储节点">
            <el-table-column prop="nodeName" label="节点" min-width="130" />
            <el-table-column label="记录占用（D1）" min-width="150">
                <template #default="{ row }">
                    {{ formatCapacity(row.record?.bytes) }}（{{ row.record?.objects || 0 }} 个对象）
                </template>
            </el-table-column>
            <el-table-column label="真实占用（ListObjects）" min-width="190">
                <template #default="{ row }">
                    <span v-if="row.real?.available">
                        {{ formatCapacity(row.real?.bytes) }}（{{ row.real?.objects || 0 }} 个对象）
                        <el-tag
                            v-if="!row.real?.complete"
                            size="small"
                            type="warning"
                            class="tag-gap"
                        >未列完</el-tag>
                    </span>
                    <span v-else class="error-text">{{ row.real?.error || '读取失败' }}</span>
                </template>
            </el-table-column>
            <el-table-column label="差异" min-width="150">
                <template #default="{ row }">
                    <span :class="{ 'error-text': row.diff?.bytes !== 0 }">
                        {{ formatCapacity(row.diff?.bytes) }} / {{ row.diff?.objects || 0 }} 个
                    </span>
                </template>
            </el-table-column>
        </el-table>

        <div class="totals">
            <span>合计记录占用：{{ formatCapacity(totals.record) }}</span>
            <span>合计真实占用：{{ formatCapacity(totals.real) }}</span>
            <span :class="{ 'error-text': totals.diff !== 0 }">差异：{{ formatCapacity(totals.diff) }}</span>
        </div>
    </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import api from './api'
import { formatCapacity } from '@/hooks/useUploadFile'

const loading = ref(false)
const nodes = ref([])
const totals = reactive({ record: 0, real: 0, objects: 0, diff: 0 })
const checkedAt = ref(0)

const checkedText = computed(() => {
    if (!checkedAt.value) {
        return ''
    }
    return new Date(checkedAt.value).toLocaleString('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    })
})

async function load() {
    loading.value = true
    try {
        const res = await api.info(null, { _isShowMessage: false })
        const result = res?.result || {}
        nodes.value = Array.isArray(result.nodes) ? result.nodes : []
        const t = result.totals || {}
        totals.record = t.record || 0
        totals.real = t.real || 0
        totals.objects = t.objects || 0
        totals.diff = t.diff || 0
        checkedAt.value = result.checkedAt || 0
    } catch (error) {
        ElMessage.error(error?.data?.message || error?.message || '系统信息加载失败')
    } finally {
        loading.value = false
    }
}

onMounted(load)
</script>

<style scoped>
.system-info {
    padding: 4px 0 12px;
}

.info-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
}

.info-title {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 15px;
    font-weight: 600;
    color: var(--app-text, rgba(0, 0, 0, 0.88));
}

.checked-at {
    font-size: 12px;
    font-weight: 400;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
}

.btn-icon {
    margin-right: 4px;
}

.tag-gap {
    margin-left: 6px;
}

.error-text {
    color: #f56c6c;
}

.totals {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;
    margin-top: 12px;
    font-size: 13px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.65));
}
</style>
