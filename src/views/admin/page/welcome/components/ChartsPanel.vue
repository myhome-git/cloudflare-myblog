<template>
    <a-row :gutter="[16, 16]" class="charts-row">
        <a-col :xs="24" :lg="16">
            <a-card title="文章发布趋势（近一年）" class="chart-card" :bordered="true">
                <div class="chart-wrap">
                    <div ref="lineChartRef" class="chart-container"></div>
                    <div v-if="!hasTrend" class="chart-empty">暂无发文数据</div>
                </div>
            </a-card>
        </a-col>
        <a-col :xs="24" :lg="8">
            <a-card title="文章分类分布" class="chart-card" :bordered="true">
                <div class="chart-wrap">
                    <div ref="pieChartRef" class="chart-container"></div>
                    <div v-if="!hasPie" class="chart-empty">暂无分类数据</div>
                </div>
            </a-card>
        </a-col>
    </a-row>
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
 *
 * echarts 不认 CSS 变量，文字/轴线颜色按当前明暗主题显式给值，
 * 并在主题切换时重设 option（不销毁实例，避免闪动）。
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

/** 是否有可用数据：空数据时用「暂无数据」占位，避免图表画出一个空心/灰圈 */
const hasTrend = computed(() => (props.trend?.date?.length || 0) > 0)
const hasPie = computed(() => (props.classes?.length || 0) > 0)

const lineChartRef = ref<HTMLElement | null>(null)
const pieChartRef = ref<HTMLElement | null>(null)
let lineChart: echarts.ECharts | null = null
let pieChart: echarts.ECharts | null = null

/** 当前主题下的图表配色 */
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

onMounted(async () => {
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

// 主题切换：只重设 option，不重建实例
watch(resolved, () => render())
// 数据后到（接口慢于挂载）也要重绘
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
.chart-card :deep(.ant-card-body) {
    padding: 12px 16px;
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
</style>