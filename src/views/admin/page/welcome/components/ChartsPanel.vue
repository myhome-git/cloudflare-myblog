<template>
    <el-row :gutter="16" class="charts-row">
        <el-col :xs="24" :lg="16">
            <el-card class="chart-card">
                <template #header>
                    <span class="chart-title">文章发布趋势（近一年）</span>
                </template>
                <div class="chart-wrap">
                    <div ref="lineChartRef" class="chart-container"></div>
                    <div v-if="!hasTrend" class="chart-empty">暂无发文数据</div>
                </div>
            </el-card>
        </el-col>
        <el-col :xs="24" :lg="8">
            <el-card class="chart-card">
                <template #header>
                    <span class="chart-title">文章分类分布</span>
                </template>
                <div class="chart-wrap">
                    <div ref="pieChartRef" class="chart-container"></div>
                    <div v-if="!hasPie" class="chart-empty">暂无分类数据</div>
                </div>
            </el-card>
        </el-col>
    </el-row>
</template>

<script lang="ts" setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import useTheme from '@/hooks/useTheme'

/**
 * 首页图表区（折线 + 饼图）
 *
 * 数据来自 /api/admin/welcome：
 *   blogAddDateCount: [{ publish_date, publish_count }]
 *   blogClassCount:   [{ class_id, class_name, blog_count }]
 */
const props = defineProps({
    trend: {
        type: Object,
        default: () => ({ date: [], data: [] })
    },
    classes: {
        type: Array,
        default: () => []
    }
})

const { resolved } = useTheme()

const hasTrend = computed(() => (props.trend?.date?.length || 0) > 0)
const hasPie = computed(() => (props.classes?.length || 0) > 0)

const lineChartRef = ref<HTMLElement | null>(null)
const pieChartRef = ref<HTMLElement | null>(null)
let lineChart: echarts.ECharts | null = null
let pieChart: echarts.ECharts | null = null

function palette() {
    const dark = resolved.value === 'dark'
    return {
        axis: dark ? '#94a3b8' : '#6b7280',
        splitLine: dark ? '#334155' : '#e5e7eb',
        tooltipBg: dark ? '#1e293b' : '#ffffff',
        tooltipText: dark ? '#f1f5f9' : '#0f172a'
    }
}

function lineOption() {
    const p = palette()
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
            left: 20,
            containLabel: true
        },
        xAxis: {
            type: 'category',
            data: props.trend.date,
            axisLabel: { color: p.axis },
            axisLine: { lineStyle: { color: p.splitLine } }
        },
        yAxis: {
            type: 'value',
            axisLabel: { color: p.axis },
            splitLine: { lineStyle: { color: p.splitLine } }
        },
        series: [
            {
                data: props.trend.data,
                type: 'line',
                smooth: true,
                areaStyle: { color: 'rgba(13, 148, 136, 0.18)' },
                lineStyle: { color: '#0d9488' },
                itemStyle: { color: '#0d9488' }
            }
        ]
    }
}

function pieOption() {
    const p = palette()
    return {
        tooltip: {
            trigger: 'item',
            backgroundColor: p.tooltipBg,
            textStyle: { color: p.tooltipText }
        },
        legend: {
            orient: 'vertical',
            left: 'left',
            textStyle: { color: p.axis }
        },
        series: [
            {
                type: 'pie',
                radius: '75%',
                center: ['62%', '50%'],
                data: props.classes,
                emphasis: {
                    itemStyle: {
                        shadowBlur: 10,
                        shadowOffsetX: 0,
                        shadowColor: 'rgba(0, 0, 0, 0.35)'
                    }
                }
            }
        ]
    }
}

function render() {
    if (lineChart) {
        if (hasTrend.value) {
            lineChart.setOption(lineOption(), true)
        } else {
            lineChart.clear()
        }
    }
    if (pieChart) {
        if (hasPie.value) {
            pieChart.setOption(pieOption(), true)
        } else {
            pieChart.clear()
        }
    }
}

function resizeCharts() {
    lineChart?.resize()
    pieChart?.resize()
}

onMounted(async() => {
    await nextTick()
    if (lineChartRef.value) {
        lineChart = echarts.init(lineChartRef.value)
    }
    if (pieChartRef.value) {
        pieChart = echarts.init(pieChartRef.value)
    }
    render()
    window.addEventListener('resize', resizeCharts)
})

watch(resolved, () => render())
watch(() => [props.trend, props.classes], () => render(), { deep: true })

onUnmounted(() => {
    window.removeEventListener('resize', resizeCharts)
    lineChart?.dispose()
    pieChart?.dispose()
    lineChart = null
    pieChart = null
})
</script>

<style scoped>
.chart-card {
    height: 100%;
}

.chart-card :deep(.el-card__body) {
    padding: 12px 16px;
}

.chart-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--app-text, rgba(0, 0, 0, 0.88));
}

.chart-container {
    width: 100%;
    height: 300px;
}

.chart-wrap {
    position: relative;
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
    .charts-row .el-col + .el-col {
        margin-top: 16px;
    }
}
</style>
