<template>
    <div class="index-page">
        <section class="index-container">
            <!-- 顶部欢迎区域 -->
            <el-card class="index-header" shadow="always">
                <div class="index-header-inner">
                    <div class="index-info">
                        <h1 class="index-title">
                            欢迎回来
                        </h1>
                        <div class="index-subtitle">
                            {{ systemName }} · 内容运营概览
                        </div>
                    </div>
                    <div class="index-time">
                        <div class="time-display">
                            {{ currentTime }}
                        </div>
                        <div class="date-display">
                            {{ currentDate }}
                        </div>
                    </div>
                </div>
            </el-card>

            <!-- 趋势图：近一周 / 近一个月 / 近一年 -->
            <TrendCharts :trend="blogTrend" class="section-gap" />

            <!-- 统计卡片 -->
            <StatCards :stats="stats" />

            <!-- 功能模块入口（与侧边栏菜单同源） -->
            <ModuleGrid :groups="moduleGroups" :loading="moduleLoading" class="section-gap" />
        </section>
    </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import api from './api'
import StatCards from './components/StatCards.vue'
import ModuleGrid from './components/ModuleGrid.vue'
import TrendCharts from './components/TrendCharts.vue'
import { useModuleEntries } from './hooks/useModuleEntries'

const systemName = typeof process !== 'undefined'
    ? String(process.env.SYSTEM_NAME || 'MyBlog')
    : 'MyBlog'

// ========== 模块入口（与左侧菜单同源，display===false 的已过滤） ==========
const { grouped, loading: moduleLoading } = useModuleEntries()
const moduleGroups = computed(() => grouped())

// ========== 时间 ==========
const currentTime = ref('')
const currentDate = ref('')
let timer = null

function updateTime() {
    const now = new Date()
    currentTime.value = now.toLocaleTimeString('zh-CN', { hour12: false })
    currentDate.value = now.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long'
    })
}

// ========== 统计 ==========
const stats = ref({
    articleCount: 0,
    classCount: 0,
    notepadCount: 0,
    linkCount: 0
})

/**
 * 加载统计
 *
 * blog-api 的 GET /api/admin/index 返回 { status, message, result: {...} }，
 * 这里把 result 里的原始字段映射成页面用的四个统计。
 */
function loadStats() {
    api.stats(null, { _isShowMessage: false }).then((res) => {
        const result = res?.result || res || {}
        stats.value = {
            articleCount: result.blogTotal || 0,
            classCount: result.blogClassTotal || 0,
            notepadCount: result.notepadTotal || 0,
            linkCount: result.linkTotal || 0
        }
    }).catch(() => {
        // 静默处理：首页统计失败不阻断其它区块
    })
}

// ========== 趋势图数据（后端聚合：近 30 天按天 + 近 12 个月按月） ==========
const blogTrend = ref({ daily: [], monthly: [] })

function loadBlogTrend() {
    api.trend(null, { _isShowMessage: false }).then((res) => {
        const result = res?.result || {}
        blogTrend.value = {
            daily: Array.isArray(result.daily) ? result.daily : [],
            monthly: Array.isArray(result.monthly) ? result.monthly : []
        }
    }).catch(() => {
        // 静默处理：趋势图失败不阻断其它区块
    })
}

// ========== 生命周期 ==========
onMounted(() => {
    updateTime()
    timer = setInterval(updateTime, 1000)
    loadStats()
    loadBlogTrend()
})

onUnmounted(() => {
    if (timer) {
        clearInterval(timer)
    }
})
</script>

<style scoped>
.index-page {
    width: 100%;
    height: 100%;
    overflow-y: auto;
    background: transparent;
}

.index-container {
    padding: 16px;
}

.index-header {
    margin-bottom: 16px;
}

.index-header :deep(.el-card__body) {
    padding: 20px 24px;
}

.index-header-inner {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
}

.index-info {
    flex: 1;
    min-width: 0;
}

.index-title {
    margin: 0 0 6px 0;
    font-size: 22px;
    font-weight: 600;
    color: var(--app-text, rgba(0, 0, 0, 0.88));
    line-height: 1.4;
}

.index-subtitle {
    font-size: 14px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    line-height: 1.5;
}

.index-time {
    text-align: right;
    flex-shrink: 0;
}

.time-display {
    font-size: 32px;
    font-weight: 600;
    line-height: 1.2;
    color: var(--app-text, rgba(0, 0, 0, 0.88));
    font-variant-numeric: tabular-nums;
}

.date-display {
    font-size: 13px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    margin-top: 4px;
}

.section-gap {
    margin-top: 16px;
}

@media (max-width: 768px) {
    .index-header-inner {
        flex-direction: column;
        align-items: flex-start;
    }

    .index-time {
        text-align: left;
        width: 100%;
    }

    .time-display {
        font-size: 26px;
    }

    .index-title {
        font-size: 20px;
    }
}
</style>
