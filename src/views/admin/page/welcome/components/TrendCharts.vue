<template>
    <div class="trend-row">
        <c-card-shell
            v-for="item in charts"
            :key="item.key"
            class="trend-card"
            padding="none"
            :scrollable="false"
        >
            <div class="trend-head">
                <span class="trend-title">{{ item.label }}</span>
            </div>
            <div class="chart-wrap">
                <div :ref="(el) => setChartRef(item.key, el)" class="chart-container"></div>
                <div v-if="!hasAny" class="chart-empty">暂无发文数据</div>
            </div>
        </c-card-shell>
    </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import useTheme from '@/hooks/useTheme'

/**
 * 首页「趋势图」版块：近一周 / 近一个月 / 近一年 发文量
 *
 * 数据来源：文章列表各行的 create_time（YYYY-MM-DD HH:mm:ss），在前端按天 / 按月聚合。
 */
const props = defineProps({
    times: {
        type: Array,
        default: () => []
    }
})

const { resolved } = useTheme()

const charts = [
    { key: 'week', label: '近一周' },
    { key: 'month', label: '近一个月' },
    { key: 'year', label: '近一年' }
]

const hasAny = computed(() => (props.times?.length || 0) > 0)

const chartRefs: Record<string, HTMLElement | null> = {}
const chartInstances: Record<string, echarts.ECharts | null> = {}

function setChartRef(key: string, el: any) {
    chartRefs[key] = el as HTMLElement | null
}

function pad(value: number) {
    return String(value).padStart(2, '0')
}

function dateKey(date: Date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** 统计每天的发布数量 */
const dayCountMap = computed(() => {
    const map: Record<string, number> = {}
    props.times.forEach((time: string) => {
        const key = String(time || '').slice(0, 10)
        if (key) map[key] = (map[key] || 0) + 1
    })
    return map
})

/** 统计每月的发布数量 */
const monthCountMap = computed(() => {
    const map: Record<string, number> = {}
    props.times.forEach((time: string) => {
        const key = String(time || '').slice(0, 7)
        if (key) map[key] = (map[key] || 0) + 1
    })
    return map
})

/** 近 N 天的日期与数量 */
function buildDays(days: number) {
    const labels: string[] = []
    const data: number[] = []
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    for (let i = days - 1; i >= 0; i--) {
        const date = new Date(today)
        date.setDate(today.getDate() - i)
        const key = dateKey(date)
        labels.push(`${pad(date.getMonth() + 1)}-${pad(date.getDate())}`)
        data.push(dayCountMap.value[key] || 0)
    }
    return { date: labels, data }
}

/** 近 12 个月的月份与数量 */
function buildMonths(months: number) {
    const labels: string[] = []
    const data: number[] = []
    const now = new Date()
    for (let i = months - 1; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const key = `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
        labels.push(key)
        data.push(monthCountMap.value[key] || 0)
    }
    return { date: labels, data }
}

const trendData = computed<Record<string, { date: string[]; data: number[] }>>(() => ({
    week: buildDays(7),
    month: buildDays(30),
    year: buildMonths(12)
}))

function palette() {
    const dark = resolved.value === 'dark'
    return {
        axis: dark ? '#94a3b8' : '#6b7280',
        splitLine: dark ? '#334155' : '#e5e7eb',
        tooltipBg: dark ? '#1e293b' : '#ffffff',
        tooltipText: dark ? '#f1f5f9' : '#0f172a'
    }
}

function lineOption(key: string) {
    const p = palette()
    const trend = trendData.value[key]
    return {
        tooltip: {
            trigger: 'axis',
            backgroundColor: p.tooltipBg,
            textStyle: { color: p.tooltipText }
        },
        grid: {
            top: 20,
            right: 10,
            bottom: 10,
            left: 10,
            containLabel: true
        },
        xAxis: {
            type: 'category',
            boundaryGap: false,
            data: trend.date,
            axisLabel: { color: p.axis },
            axisLine: { lineStyle: { color: p.splitLine } }
        },
        yAxis: {
            type: 'value',
            minInterval: 1,
            axisLabel: { color: p.axis },
            splitLine: { lineStyle: { color: p.splitLine } }
        },
        series: [
            {
                data: trend.data,
                type: 'line',
                smooth: true,
                areaStyle: { color: 'rgba(13, 148, 136, 0.18)' },
                lineStyle: { color: '#0d9488' },
                itemStyle: { color: '#0d9488' }
            }
        ]
    }
}

function render() {
    charts.forEach((item) => {
        const chart = chartInstances[item.key]
        if (!chart) return
        if (hasAny.value) {
            chart.setOption(lineOption(item.key), true)
        } else {
            chart.clear()
        }
    })
}

function resizeCharts() {
    charts.forEach((item) => chartInstances[item.key]?.resize())
}

onMounted(async () => {
    await nextTick()
    charts.forEach((item) => {
        const el = chartRefs[item.key]
        if (el) {
            chartInstances[item.key] = echarts.init(el)
        }
    })
    render()
    window.addEventListener('resize', resizeCharts)
})

watch(resolved, () => render())
watch(() => props.times, () => render(), { deep: true })

onUnmounted(() => {
    window.removeEventListener('resize', resizeCharts)
    charts.forEach((item) => {
        chartInstances[item.key]?.dispose()
        chartInstances[item.key] = null
    })
})
</script>

<style scoped>
.trend-row {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
    margin-bottom: 16px;
}

.trend-card {
    min-width: 0;
}

/* 与 el-card 默认阴影保持一致 */
.trend-card.style-enabled {
    box-shadow: var(--el-box-shadow-light);
}

.trend-head {
    flex: none;
    padding: 12px 16px;
    border-bottom: 1px solid var(--app-border, #e5e7eb);
}

.trend-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--app-text, rgba(0, 0, 0, 0.88));
}

.chart-wrap {
    position: relative;
    padding: 12px 16px;
}

.chart-container {
    width: 100%;
    height: 150px;
}

.chart-empty {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    background: var(--app-surface, #fff);
    pointer-events: none;
}

@media (max-width: 1199px) {
    .trend-row {
        grid-template-columns: minmax(0, 1fr);
    }
}
</style>
