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
import { computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import useTheme from '@/hooks/useTheme'

/**
 * 首页「趋势图」版块：近一周 / 近一个月 / 近一年 发文量
 *
 * 数据来源：GET /api/admin/blogs/trend 后端聚合结果
 *   daily   近 30 天 [{ date: 'YYYY-MM-DD', count }]
 *   monthly 近 12 个月 [{ month: 'YYYY-MM', count }]
 */
const props = defineProps({
    trend: {
        type: Object,
        default: () => ({ daily: [], monthly: [] })
    }
})

const { resolved } = useTheme()

const charts = [
    { key: 'week', label: '近一周' },
    { key: 'month', label: '近一个月' },
    { key: 'year', label: '近一年' }
]

const dailyList = computed(() => (Array.isArray(props.trend?.daily) ? props.trend.daily : []))
const monthlyList = computed(() => (Array.isArray(props.trend?.monthly) ? props.trend.monthly : []))

const hasAny = computed(() => {
    const hasDaily = dailyList.value.some((item: any) => Number(item?.count) > 0)
    const hasMonthly = monthlyList.value.some((item: any) => Number(item?.count) > 0)
    return hasDaily || hasMonthly
})

const chartRefs: Record<string, HTMLElement | null> = {}
const chartInstances: Record<string, echarts.ECharts | null> = {}

function setChartRef(key: string, el: any) {
    chartRefs[key] = el as HTMLElement | null
}

/** 取近 N 天的日期与数量（后端已按日期升序补 0） */
function buildDays(days: number) {
    const list = dailyList.value.slice(-days)
    return {
        date: list.map((item: any) => String(item?.date || '').slice(5)),
        data: list.map((item: any) => Number(item?.count) || 0)
    }
}

/** 取近 N 个月的月份与数量（后端已按月份升序补 0） */
function buildMonths(months: number) {
    const list = monthlyList.value.slice(-months)
    return {
        date: list.map((item: any) => String(item?.month || '')),
        data: list.map((item: any) => Number(item?.count) || 0)
    }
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
watch(() => props.trend, () => render(), { deep: true })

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
