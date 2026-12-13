<template>
    <div class="c-table" :style="{ height: computedGridOption.panelHeight}">
        <div v-show="tableLoadingMask" class="c-table-mask">
            <span>Loading...</span>
        </div>
        <div class="child">
            <div ref="refPointEl" class="c-ref-point"></div>
            <template v-if="loaded && containerHeight">
                <vxe-grid
                    ref="xGrid"
                    v-bind="computedGridOption"
                    :columns="columns"
                    :data="data"
                >
                    <template #empty>
                        <div class="empty-placeholder" :style="{ top: emptyTop }">
                            <template v-if="errorAlert.message">
                                <a-alert :message="errorAlert.message" :type="errorAlert.type" show-icon />
                            </template>
                            <template v-else>
                                {{ computedGridOption.emptyText || '暂无数据' }}
                            </template>
                        </div>
                    </template>
                    <!--分页-->
                    <template v-if="pager.total" #pager>
                        <div class="a-table-page-box">
                            <a-pagination
                                v-model:current="pager.pageIndex"
                                v-model:page-size="pager.pageSize"
                                v-model:total="pager.total"
                                :size="size"
                                :page-size-options="['10', '50', '100', '200', '400', '1000', '2000', '5000', '10000']"
                                show-size-changer
                                show-quick-jumper
                                :show-total="() => `共计 ${pager.total} 条`"
                                @change="handlePageChange"
                            />
                        </div>
                    </template>
                </vxe-grid>
            </template>
        </div>
    </div>
</template>
<script lang="ts" setup>
import { ref, unref, onMounted, onUnmounted } from 'vue'
import { useVModel } from '@/hooks/useVModel'
import useTableStatus from './useTableStatus'
import useTableActions from './useTableActions'
import useTableOption from './useTableOption'
import useTableData from './useTableData'
import useTableColumns from './useTableColumns'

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
const option = useTableOption({
    size,
    props,
    model,
    containerHeight,
    toolbarConfig: actions.toolbarConfig
})
const { processData, handleReload, handlePageChange } = useTableData({
    props,
    xGrid,
    pager,
    data,
    errorAlert,
    loaded,
    emptyTop,
    defaultOption: option.defaultOption,
    getGridOption
})
const columns = useTableColumns({ data, getGridOption })
// 回填延迟绑定（模板渲染必然发生在挂载之后，此时已全部就绪）
lateBindings.computedGridOption = option.computedGridOption
lateBindings.handleReload = handleReload

const computedGridOption = option.computedGridOption

onMounted(() => {
    initRefPointObserver()
    if (option.defaultOption.query) {
        handleReload().catch(() => {})
        setTimeout(() => {
            tableLoadingMask.value = false
        }, 500)
    }
})
onUnmounted(() => {
    disconnectRefPointObserver()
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
.a-table-page-box>ul {
    position: relative;
    z-index: calc(infinity);
}
</style>