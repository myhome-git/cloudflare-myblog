<template>
    <div class="c-table" :class="[{ 'is-has-pager': !!pager.total && !isTileView }, gridOption.tableClass, { 'is-tile-view': isTileView }]" :style="{ height: computedGridOption.panelHeight}">
        <div v-show="showLoadingMask" class="c-table-mask">
            <span>Loading...</span>
        </div>
        <div class="child">
            <div ref="refPointEl" class="c-ref-point"></div>
            <template v-if="loaded && containerHeight">
                <!-- 平铺模式工具栏：复用列表模式同一套工具栏渲染函数（文件夹导航 / 刷新 / 按钮 / 右侧操作） -->
                <div v-if="isTileView" class="c-tile-toolbar">
                    <TileToolbarSlot :render="toolbarButtonsRender" />
                    <TileToolbarSlot :render="toolbarToolsRender" />
                </div>
                <vxe-grid
                    v-show="!isTileView"
                    ref="xGrid"
                    v-bind="computedGridOption"
                    :columns="columns"
                    :data="data"
                    @checkbox-change="syncSelectedKeys"
                    @checkbox-all="syncSelectedKeys"
                >
                    <template #empty>
                        <div class="empty-placeholder" :style="{ top: emptyTop }">
                            <template v-if="errorAlert.message">
                                <el-alert :title="errorAlert.message" :type="errorAlert.type" show-icon />
                            </template>
                            <template v-else>
                                {{ computedGridOption.emptyText || '暂无数据' }}
                            </template>
                        </div>
                    </template>
                    <!--分页：平铺模式不渲染分页组件，避免页码联动触发列表重载-->
                    <template v-if="pager.total && !isTileView" #pager>
                        <div class="a-table-page-box">
                            <el-pagination
                                v-model:current-page="pager.pageIndex"
                                v-model:page-size="pager.pageSize"
                                :total="pager.total"
                                :size="size === 'small' ? 'small' : 'default'"
                                :page-sizes="[10, 50, 100, 200, 400, 1000, 2000, 5000, 10000]"
                                layout="total, sizes, prev, pager, next, jumper"
                                @change="handlePageChange"
                            />
                        </div>
                    </template>
                </vxe-grid>
                <!-- 平铺模式：虚拟滚动卡片网格（无分页组件，滚动到底前按页提前请求） -->
                <template v-if="isTileView">
                    <div class="c-tile-body">
                        <div v-if="tileRefreshing" class="c-table-mask">
                            <span>Loading...</span>
                        </div>
                        <VirtualTileGrid
                            v-if="data.length > 0"
                            :items="data"
                            :item-key="tileKeyField"
                            :selected-keys="selectedKeys"
                            :render-item="tileRenderItem"
                            :window-offset="tileWindowOffset"
                            :loading-prev="tileLoadingPrev"
                            :loading-next="tileLoadingNext"
                            @item-click="handleTileClick"
                            @item-dblclick="handleTileDblclick"
                            @edge="handleTileEdge"
                        />
                        <div v-else class="c-tile-empty">
                            <el-alert
                                v-if="errorAlert.message"
                                :title="errorAlert.message"
                                :type="errorAlert.type"
                                show-icon
                            />
                            <template v-else>
                                {{ computedGridOption.emptyText || '暂无数据' }}
                            </template>
                        </div>
                    </div>
                </template>
            </template>
        </div>
    </div>
</template>
<script lang="ts" setup>
import { computed, ref, unref, watch, onMounted, onUnmounted, onDeactivated } from 'vue'
import { useVModel } from '@/hooks/useVModel'
import useTableStatus from './useTableStatus'
import useTableActions from './useTableActions'
import useTableOption from './useTableOption'
import useTableData from './useTableData'
import useTableColumns from './useTableColumns'
import useTileView from './useTileView'
import VirtualTileGrid from './VirtualTileGrid/index.vue'
import TileToolbarSlot from './TileToolbarSlot.js'

const props = defineProps({
    gridOption: {
        type: [Object],
        required: true
    },
    reload: {
        type: Function
    }
})
const size = 'small'
const emit = defineEmits(['update:gridOption'])
const model = useVModel(props, 'gridOption', emit)
const xGrid = ref(null)

// 基础响应式状态与容器高度测量
const {
    emptyTop,
    refPointEl,
    containerHeight,
    containerWidth,
    tableLoadingMask,
    data,
    loaded,
    errorAlert,
    pager,
    initRefPointObserver,
    disconnectRefPointObserver
} = useTableStatus()

// —— 延迟绑定 ——
// toolbarConfig 的渲染函数与 processData 仅在模板渲染时才读取 computedGridOption / handleReload，
// 因此先通过 getter 延迟访问，待 useTableOption / useTableData 创建后再回填，避免 composable 间循环依赖
const lateBindings: {
    computedGridOption: any
    handleReload: null | (() => Promise<any>)
} = {
    computedGridOption: null,
    handleReload: null
}
const getGridOption = () => unref(lateBindings.computedGridOption)
const getReload = () => lateBindings.handleReload?.() ?? Promise.resolve([])

const actions = useTableActions({
    size,
    xGrid,
    getGridOption,
    getReload
})
// 视图模式：list 列表模式（默认）/ tile 平铺模式（虚拟滚动）
const isTileView = computed(() => unref(props.gridOption?.viewMode) === 'tile')
const option = useTableOption({
    size,
    props,
    model,
    containerHeight,
    toolbarConfig: actions.toolbarConfig
})
const {
    processData,
    handleReload,
    handlePageChange,
    tileWindowOffset,
    tileLoadingPrev,
    tileLoadingNext,
    handleTileEdge
} = useTableData({
    props,
    xGrid,
    pager,
    data,
    errorAlert,
    loaded,
    emptyTop,
    defaultOption: option.defaultOption,
    getGridOption,
    isTileView
})
const columns = useTableColumns({ data, getGridOption, columnAutoWidth: option.columnAutoWidth })
// 回填延迟绑定（模板渲染必然发生在挂载之后，此时已全部就绪）
lateBindings.computedGridOption = option.computedGridOption
lateBindings.handleReload = handleReload

const computedGridOption = option.computedGridOption

// 平铺模式（虚拟滚动）：勾选同步、工具栏复用、视图切换
const {
    tileKeyField,
    selectedKeys,
    syncSelectedKeys,
    toolbarButtonsRender,
    toolbarToolsRender,
    tileRenderItem,
    handleTileClick,
    handleTileDblclick
} = useTileView({ props, actions, xGrid, data, isTileView, processData, pager })

/** 首次加载尚未完成时，即使容器尺寸防抖已隐藏遮罩，也保持 loading 直到请求结束 */
const showLoadingMask = computed(() => (
    tableLoadingMask.value || (!loaded.value && option.defaultOption.loading)
))
// 平铺模式整表刷新（点击刷新/搜索/切换文件夹）时只遮罩卡片数据区，不遮挡工具栏
const tileRefreshing = computed(() => (
    isTileView.value && loaded.value && option.defaultOption.loading
))

onMounted(() => {
    initRefPointObserver()
    if (option.defaultOption.query) {
        handleReload().catch(() => {})
        setTimeout(() => {
            tableLoadingMask.value = false
        }, 500)
    }
})
/**
 * 单元格溢出提示由 vxe 渲染在 body 上，点击单元格里的链接跳转时
 * 元素已被切走，mouseleave 不会触发，提示会残留在页面左上角。
 * 页面失活/卸载时主动收起。
 */
function closeCellTooltip() {
    xGrid.value?.closeTooltip?.()
}
onDeactivated(closeCellTooltip)

/**
 * 列宽自适应开启时，容器宽度变化（窗口缩放、侧栏折叠）后重算列宽
 * 用 rAF 节流，避免拖拽/动画过程中每帧都触发重排
 */
let widthRecalcFrame = 0
watch(containerWidth, () => {
    if (option.columnAutoWidth.value === false) {
        return
    }
    if (widthRecalcFrame) {
        return
    }
    widthRecalcFrame = requestAnimationFrame(() => {
        widthRecalcFrame = 0
        xGrid.value?.recalculate?.()
    })
})

onUnmounted(() => {
    if (widthRecalcFrame) {
        cancelAnimationFrame(widthRecalcFrame)
        widthRecalcFrame = 0
    }
    disconnectRefPointObserver()
    closeCellTooltip()
})

defineExpose({
    reload: handleReload,
    /** 回到第一页：搜索条件变化后必须从页码 1 重新取，否则会停在一个空页上 */
    resetPage: () => {
        pager.pageIndex = 1
    },
    ref: xGrid,
    processData,
    data
})

</script>
<style scoped>
/*-----------c-table组件全局样式-----------------------*/
.c-table {
    width: 100%;
    max-width: 100%;
    max-height: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    contain: layout style;
    position: relative;
    overflow: hidden;
    /**修复样式*/
    --vxe-ui-table-column-padding-small: 0
}
.c-ref-point{
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    z-index: -1;
}
.c-table-mask {
    position: absolute;
    inset: 0;
    z-index: 100;
    /* 跟随主题：遮罩层原硬编码 #fff，深色下会闪一块白 */
    background: var(--app-surface, #fff);
    display: flex;
    padding: 30px;
}

.c-table>.child {
    overflow: hidden;
    contain: layout style;
    display: flex;
    flex-direction: column;
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    overflow: auto;
}
.c-table>.child :deep(.vxe-body--column) {
    contain: layout style;
    padding: 0 !important;
}

/*----------c-table-page--------------------*/
.a-table-page-box {
    padding: 6px 20px;
    position: relative;
}
/* 分页区边框：用伪元素绘制，不占布局尺寸，跟随明暗主题。
   顶部向上一像素并与表格底边框重合，避免出现双层线。 */
.a-table-page-box::before {
    content: '';
    position: absolute;
    left: 0;
    top: -1px;
    width: calc(100% - 0px);
    height: calc(100% + 1px);
    border: 1px solid var(--app-table-border, #ddd);
    border-top-style: none;
    /* 底角跟随表格圆角，与表体共同组成一个圆角外框 */
    border-radius: 0 0 var(--app-radius-pager) var(--app-radius-pager);
    pointer-events: none;
}
.a-table-page-box>ul {
    position: relative;
    z-index: calc(infinity);
}
/* 当前页码保持默认文字色，不使用主题色，且不加粗 */
.a-table-page-box :deep(.el-pager li.is-active) {
    color: var(--el-text-color-regular);
    font-weight: normal;
}

/* 展示分页时：表体底部改为直角，底部圆角由分页区提供 */
.c-table.is-has-pager :deep(.vxe-table--border-line) {
    border-radius: var(--app-radius) var(--app-radius) 0 0;
}
.c-table.is-has-pager :deep(.vxe-table--body-wrapper) {
    border-radius: 0;
}

/*----------平铺模式（虚拟滚动）--------------------*/
/* 平铺模式的滚动由虚拟滚动容器自己负责，外层 .child 不允许出现滚动条：
   否则亚像素溢出会产生滚动条，挤占 .c-ref-point 尺寸并反复触发容器高度变化 */
.c-table.is-tile-view > .child {
    overflow: hidden;
}
.c-tile-toolbar {
    flex: none;
    display: flex;
    align-items: center;
    padding: 0.6em;
    box-sizing: border-box;
}
.c-tile-toolbar > :first-child {
    flex: 1;
    min-width: 0;
}
.c-tile-toolbar > :last-child {
    flex: none;
}
.c-tile-body {
    flex: 1;
    min-height: 0;
    position: relative;
    overflow: hidden;
    box-sizing: border-box;
    border: 1px solid var(--app-table-border, #ddd);
    border-radius: var(--app-radius, 6px);
}
.c-tile-empty {
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    box-sizing: border-box;
    font-size: 13px;
    color: var(--el-text-color-secondary, #909399);
}
</style>