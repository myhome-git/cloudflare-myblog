<template>
    <div v-loading="loading && !loaded" class="system-info">
        <UsageOverview :disk="info.disk">
            <template #extra>
                <span v-if="checkedText" class="checked-at">{{ checkedText }} 统计</span>
                <el-button size="small" :loading="loading" @click="load">
                    <el-icon class="btn-icon"><Refresh /></el-icon>
                    重新统计
                </el-button>
            </template>
        </UsageOverview>

        <el-divider class="divider" />

        <UsageCompare :info="info" />
    </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import api from './api'
import UsageOverview from './components/UsageOverview.vue'
import UsageCompare from './components/UsageCompare.vue'

const loading = ref(false)
const loaded = ref(false)

const info = reactive({
    disk: {},
    real: {},
    diff: {},
    checkedAt: 0
})

/** 统计时间与指标同行显示，省掉单独一行 */
const checkedText = computed(() => {
    if (!info.checkedAt) {
        return ''
    }
    return new Date(info.checkedAt).toLocaleString('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    })
})

/**
 * 拉取系统信息
 *
 * 真实占用要逐个列出 R2 对象，对象多时会慢一些，所以加载态用整块 spin 兜住。
 */
async function load() {
    loading.value = true
    try {
        const res = await api.info(null, { _isShowMessage: false })
        const result = res?.result || res || {}

        info.disk = result.disk || {}
        info.real = result.real || {}
        info.diff = result.diff || {}
        info.checkedAt = result.checkedAt || 0
        loaded.value = true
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
    padding-bottom: 4px;
}

.checked-at {
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    font-size: 12px;
}

.btn-icon {
    margin-right: 4px;
}

.divider {
    margin: 12px 0;
}
</style>
