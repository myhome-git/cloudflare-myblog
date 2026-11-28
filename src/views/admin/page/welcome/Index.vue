<template>
    <div class="welcome-container">
        <!-- 顶部欢迎区域 -->
        <a-card class="welcome-header" :bordered="true">
            <div class="welcome-header-inner">
                <div class="welcome-info">
                    <h1 class="welcome-title">
                        欢迎回来
                    </h1>
                    <div class="welcome-subtitle">
                        {{ systemName }} · 内容运营概览
                    </div>
                </div>
                <div class="welcome-time">
                    <div class="time-display">
                        {{ currentTime }}
                    </div>
                    <div class="date-display">
                        {{ currentDate }}
                    </div>
                </div>
            </div>
        </a-card>

        <!-- 统计卡片 -->
        <StatCards :stats="stats" />

        <!-- 功能模块入口（与侧边栏菜单同源） -->
        <ModuleGrid :groups="moduleGroups" :loading="moduleLoading" class="section-gap" />

        <!-- 图表：发文趋势 + 分类分布 -->
        <ChartsPanel :trend="trend" :classes="classPie" class="section-gap" />

        <!-- 最近文章 -->
        <RecentBlogs :blogs="recentBlogs" :loading="blogLoading" class="section-gap" />
    </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import api from './api'
import StatCards from './components/StatCards.vue'
import ModuleGrid from './components/ModuleGrid.vue'
import ChartsPanel from './components/ChartsPanel.vue'
import RecentBlogs from './components/RecentBlogs.vue'
import { useModuleEntries } from './hooks/useModuleEntries'
import { handleDecodemultiple } from '@/utils/utils'

const systemName = String(process.env.SYSTEM_NAME || 'MyBlog')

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

// ========== 统计 / 图表 ==========
const stats = ref({
    articleCount: 0,
    classCount: 0,
    notepadCount: 0,
    linkCount: 0
})
const trend = ref({ date: [], data: [] })
const classPie = ref([])

/**
 * 加载统计
 *
 * blog-api 的 GET /api/admin/welcome 返回 { status, message, result: {...} }，
 * 这里把 result 里的原始字段映射成页面用的四个统计与两组图表数据。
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
        trend.value = {
            date: (result.blogAddDateCount || []).map((item) => item.publish_date),
            data: (result.blogAddDateCount || []).map((item) => item.publish_count)
        }
        classPie.value = (result.blogClassCount || []).map((item) => ({
            name: item.class_name,
            value: item.blog_count
        }))
    }).catch(() => {
        // 静默处理：首页统计失败不阻断其它区块
    })
}

// ========== 最近文章 ==========
const recentBlogs = ref([])
const blogLoading = ref(false)

/**
 * 加载最近 5 篇文章
 *
 * 标题在库里是加扰存储的，必须用每行的 key 解码后才能显示。
 */
function loadRecentBlogs() {
    blogLoading.value = true
    api.blogs({ pageIndex: 1, pageSize: 5 }).then((res) => {
        const rows = res?.content || res?.result || []
        recentBlogs.value = rows.map((item) => {
            try {
                return handleDecodemultiple(item, item.key, ['title'])
            } catch {
                return item
            }
        })
    }).catch(() => {
        recentBlogs.value = []
    }).finally(() => {
        blogLoading.value = false
    })
}

// ========== 生命周期 ==========
onMounted(() => {
    updateTime()
    timer = setInterval(updateTime, 1000)
    loadStats()
    loadRecentBlogs()
})

onUnmounted(() => {
    if (timer) {
        clearInterval(timer)
    }
})
</script>

<style scoped>
/* 内容列：内部滚动。
   高度用 100% 而不是 100vh —— 本页被包在 layout 的 .tabs-content 里
   （已扣掉顶部标签栏），用 vh 会多出标签栏那一段，导致外层出现多余滚动条。 */
.welcome-container {
    height: 100%;
    padding: 16px;
    overflow-y: auto;
    background: var(--app-bg, #f5f5f5);
}

/* ==================== 顶部欢迎区域 ==================== */
.welcome-header {
    margin-bottom: 16px;
}

.welcome-header :deep(.ant-card-body) {
    padding: 20px 24px;
}

.welcome-header-inner {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
}

.welcome-info {
    flex: 1;
    min-width: 0;
}

.welcome-title {
    margin: 0 0 6px 0;
    font-size: 22px;
    font-weight: 600;
    color: var(--app-text, rgba(0, 0, 0, 0.88));
    line-height: 1.4;
}

.welcome-subtitle {
    font-size: 14px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    line-height: 1.5;
}

.welcome-time {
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

/* ==================== 区块间距 ==================== */
/* 只加外边距，不要写 display：
   首页里 ChartsPanel 的根节点就是 a-row（display:flex），
   这里若设 display:block 会盖掉 .ant-row 的 flex，让两个 a-col 竖向堆叠。 */
.section-gap {
    margin-top: 16px;
}

/* ==================== 响应式 ==================== */
@media (max-width: 768px) {
    .welcome-header-inner {
        flex-direction: column;
        align-items: flex-start;
    }

    .welcome-time {
        text-align: left;
        width: 100%;
    }

    .time-display {
        font-size: 26px;
    }

    .welcome-title {
        font-size: 20px;
    }
}
</style>