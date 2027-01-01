<template>
    <div class="c-virtual-tile-wrap">
        <div ref="wrapRef" class="c-virtual-tile" @scroll.passive="onScroll">
            <div class="c-virtual-tile__phantom" :style="{ height: totalHeight + 'px' }">
                <div
                    v-for="rowInfo in visibleRows"
                    :key="rowInfo.rowIndex"
                    class="c-virtual-tile__row"
                    :style="rowStyle(rowInfo.rowIndex)"
                >
                    <div
                        v-for="item in rowInfo.items"
                        :key="item.key"
                        class="c-virtual-tile__card"
                        :class="{ 'is-selected': item.selected }"
                        @click="onCardClick(item.row)"
                    >
                        <span class="c-virtual-tile__check" :class="{ 'is-checked': item.selected }">
                            <el-icon v-if="item.selected">
                                <Check />
                            </el-icon>
                        </span>
                        <ItemContent :row="item.row" :render-item="renderItem" />
                    </div>
                    <div
                        v-for="n in rowInfo.placeholders"
                        :key="'placeholder-' + n"
                        class="c-virtual-tile__card is-placeholder"
                    ></div>
                </div>
            </div>
        </div>
        <div v-if="showTopTip" class="c-virtual-tile__tip is-top">加载中…</div>
        <div v-if="showBottomTip" class="c-virtual-tile__tip is-bottom">加载中…</div>
    </div>
</template>
<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { Check } from '@element-plus/icons-vue'
import { useVirtualTile } from './useVirtualTile'
import { ItemContent } from './tileItem'
import { createTileClickHandler } from './tileClick'

/**
 * 平铺模式虚拟滚动网格
 * - 只渲染可视区域内的卡片
 * - 单击卡片派发 item-click（由父层切换勾选），双击派发 item-dblclick
 * - 滚动接近窗口顶部/底部时派发 edge，由父层续接上一页 / 下一页
 * - 相邻页请求中时按滚动方向在窗口边缘显示「加载中…」
 */
const props = defineProps({
    items: { type: Array, default: () => [] },
    itemKey: { type: String, default: 'id' },
    selectedKeys: { type: Array, default: () => [] },
    renderItem: { type: Function, default: null },
    windowOffset: { type: Number, default: 0 },
    loadingPrev: { type: Boolean, default: false },
    loadingNext: { type: Boolean, default: false }
})

const emit = defineEmits(['item-click', 'item-dblclick', 'edge'])

const wrapRef = ref(null)

// 卡片单击延迟派发 item-click（父层切换勾选），短时间再次点击同一张卡片派发 item-dblclick
const { handleClick: onCardClick, dispose: disposeTileClick } = createTileClickHandler({
    onClick: (row) => emit('item-click', row),
    onDblclick: (row) => emit('item-dblclick', row)
})

onUnmounted(disposeTileClick)

const { totalHeight, visibleRows, rowStyle, onScroll, scrollDirection, nearTop, nearBottom } = useVirtualTile({
    wrapRef,
    items: () => props.items,
    itemKey: () => props.itemKey,
    selectedKeys: () => props.selectedKeys,
    windowOffset: () => props.windowOffset
})

// 加载提示跟随滚动方向：向上滚在顶部提示，向下滚在底部提示
const showTopTip = computed(() => props.loadingPrev && scrollDirection.value === 'up')
const showBottomTip = computed(() => props.loadingNext && scrollDirection.value === 'down')

// 接近窗口边缘（或数据变化后仍接近边缘）时通知父层续接
watch([nearTop, nearBottom, () => props.items], () => {
    if (nearTop.value) {
        emit('edge', 'older')
    }
    if (nearBottom.value) {
        emit('edge', 'newer')
    }
})
</script>
<style scoped>
.c-virtual-tile-wrap {
    position: relative;
    width: 100%;
    height: 100%;
}
.c-virtual-tile {
    position: relative;
    width: 100%;
    height: 100%;
    overflow-y: auto;
    box-sizing: border-box;
}
.c-virtual-tile__phantom {
    position: relative;
    width: 100%;
}
.c-virtual-tile__row {
    position: absolute;
    left: 12px;
    right: 12px;
    display: flex;
}
.c-virtual-tile__card {
    flex: 1 1 0;
    min-width: 0;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 10px 8px;
    box-sizing: border-box;
    border: 1px solid var(--app-border, #e5e7eb);
    border-radius: 6px;
    background: var(--app-surface, #fff);
    cursor: pointer;
    user-select: none;
    overflow: hidden;
    transition: border-color 0.15s, background-color 0.15s;
}
.c-virtual-tile__card:hover {
    border-color: var(--el-color-primary);
}
.c-virtual-tile__card.is-selected {
    border-color: var(--el-color-primary);
    background: color-mix(in srgb, var(--app-surface, #fff) 92%, var(--el-color-primary) 8%);
}
.c-virtual-tile__card.is-placeholder {
    visibility: hidden;
    pointer-events: none;
}
.c-virtual-tile__check {
    position: absolute;
    left: 6px;
    top: 6px;
    width: 16px;
    height: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    border: 1px solid var(--el-border-color, #dcdfe6);
    border-radius: 3px;
    background: var(--app-surface, #fff);
    color: #fff;
    font-size: 12px;
    pointer-events: none;
}
.c-virtual-tile__check.is-checked {
    border-color: var(--el-color-primary);
    background: var(--el-color-primary);
}
.c-virtual-tile__tip {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    z-index: 5;
    padding: 2px 10px;
    border-radius: 10px;
    font-size: 12px;
    line-height: 18px;
    color: var(--el-text-color-secondary, #909399);
    background: var(--app-surface, #fff);
    box-shadow: 0 0 6px rgba(0, 0, 0, 0.12);
    pointer-events: none;
}
.c-virtual-tile__tip.is-top { top: 8px; }
.c-virtual-tile__tip.is-bottom { bottom: 8px; }
</style>
