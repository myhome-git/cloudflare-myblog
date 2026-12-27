<template>
    <template v-if="props.pageOption">
        <div class="container" :class="{ 'is-card-shell': useCardShell }">
            <component
                :is="shellComponent"
                v-if="props.pageOption.query"
                v-bind="shellProps"
                class="grid-from-shell"
            >
                <div class="grid-from grid-search" style="flex: 0 0 auto;">
                    <Form
                        :data="model"
                        :query="props.pageOption.query"
                        :options="props.pageOption.formConfig"
                        @submit="onHandleQuery"
                    >
                        <template #button>
                            <el-space :size="8">
                                <Button code="search" title="查询" @click="onHandleQuery"></Button>
                                <Button code="reset" title="重置" @click="onHandleReset"></Button>
                            </el-space>
                        </template>
                    </Form>
                </div>
            </component>
            <template v-if="props.pageOption.tableConfig">
                <template v-for="(value) in props.pageOption.tableConfig" :key="value">
                    <component
                        :is="shellComponent"
                        v-bind="shellProps"
                        class="table-shell"
                    >
                        <div class="table-container" style="width:100%;overflow: hidden;flex: 1;">
                            <template v-if="value.alert && toObject(value.alert).message">
                                <el-alert v-bind="toAlertProps(value.alert)"></el-alert>
                            </template>
                            <template v-if="value.slots">
                                <el-button-group v-if="value.actions && value.actions.length > 0" style="padding:6px 10px;">
                                    <template v-for="(v, i) in value.actions" :key="i">
                                        <Button v-bind="v" :size="size" :compact="true"></Button>
                                    </template>
                                </el-button-group>
                                <component :is="value.slots" :ref="el => setTableRef(el, value.tabKey)"></component>
                            </template>
                            <template v-else>
                                <Table v-if="value" :ref="el => setTableRef(el, value.tabKey)" :grid-option="value"></Table>
                            </template>
                        </div>
                    </component>
                </template>
            </template>
            <template v-for="(value, name) in slots">
                <slot :name="name"></slot>
            </template>
        </div>
    </template>
</template>

<script lang="ts" setup>
import { ref, useSlots, reactive, computed } from 'vue'
import { useVModel } from '@/hooks/useVModel'
import Form from '@/components/Form/src/index.vue'
// 走 Table 的异步包装：确保 vxe 内核已注册后再渲染表格
import { Table } from '@/components/Table'
import Button from '@/components/Button/src/index.vue'
import CardShell from '@/components/CardShell/src/index.vue'
import { useInCardShell } from '@/components/CardShell/src/context'
import { usePageCardShell } from '@/hooks/usePageCardShell'
import { toObject } from '@/utils/utils'

// 插槽
const slots = useSlots()

const size = 'small'

const tableRefs = ref({})

const props = defineProps({
    pageData: {
        type: [Object],
        default: reactive({})
    },
    pageOption: {
        type: [Object],
        required: true
    },
    /** 是否启用搜索区/表格区卡片布局；不传时自动判断（有搜索表单且不在弹窗内时启用） */
    cardShell: {
        type: Boolean,
        default: undefined
    }
})

const inCardShell = useInCardShell()
// 显式传参优先；默认有搜索表单且不在普通 CardShell 内时启用卡片布局
const useCardShell = computed(() => {
    if (props.cardShell !== undefined) {
        return props.cardShell
    }
    return !!props.pageOption?.query && !inCardShell
})

// 开启 cardShell 时使用 CardShell 作为外壳，否则用普通 div 保持原有布局
const shellComponent = computed(() => useCardShell.value ? CardShell : 'div')
// padding 使用 CardShell 默认值 default（24px）
const shellProps = computed(() => useCardShell.value ? { scrollable: false } : {})

// 页面根部的 Grid 自带卡片布局，关闭布局层页面级 CardShell，避免卡片嵌套；
// 页内 TAB 里的 Grid（如系统配置）可通过 pageOption.keepPageShell 保留外层页面卡片
if (useCardShell.value && !props.pageOption?.keepPageShell) {
    usePageCardShell(false)
}

// 定义事件
const emit = defineEmits(['submit', 'update:pageData', 'onCheck'])
const model = useVModel(props, 'pageData', emit)

/**
 * antd Alert 用 message 承载标题，Element 用 title。
 * 这里只重命名字段，其余（type / showIcon / closable）两边同名，直接透传。
 */
function toAlertProps(raw: any) {
    const source = toObject(raw) || {}
    const result: any = { ...source }
    if (result.message !== undefined && result.title === undefined) {
        result.title = result.message
    }
    delete result.message
    return result
}

// 处理表单提交事件
async function onHandleQuery(data) {
    Object.assign(unref(model), unref(data))
    const value = unref(tableRefs.value)
    Object.keys(value).forEach(key => {
        const v = unref(value[key])
        if(v && v.reload) {
            v.reload()
        }
    });
    emit('onCheck', data)
    return Promise.resolve({ _isShowMessage: false })
}

async function onHandleReset(){
    const items = props.pageOption.formConfig.items
    items.map((item) => {
        unref(model)[item.prop] = null
    })
    return Promise.resolve({ _isShowMessage: false })
}

// 设置表格引用
function setTableRef(el, key) {
    if (el) {
        tableRefs.value[key] = el
    }
}

// 获取子组件对象
function getTable(key) {
    if(!key){
        throw new Error('key is not ')
    }
    return tableRefs.value[key]
}

function handleQuery(){
}

// 暴露方法给父组件
defineExpose({
    getTable,
    handleQuery,
    tableRefs
})
</script>
<style scoped>
.container{
    width:100%;
    height:100%;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
}
/* 搜索卡片与表格卡片之间的间距 */
.container.is-card-shell{
    gap: 12px;
}
/* 搜索区外壳：按内容高度，不参与剩余空间分配 */
.container > .grid-from-shell{
    flex: none;
    width: 100%;
    height: auto;
}
/* 表格区外壳：占满剩余高度 */
.container > .table-shell{
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    width: 100%;
    height: auto;
}
/* 搜索区独立成卡片后不再需要底部分隔线 */
.container.is-card-shell .grid-from::after{
    display: none;
}
  .grid-from{
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 1;
  }
  .grid-from::after{
    display: block;
    content: '';
    position: absolute;
    left: 0;
    bottom: 0;
    width: 100%;
    border-bottom: 1px solid var(--app-border, #f5f5f5);
  }
  /* 搜索区：查询表单不需要预留校验提示空间，去掉表单项底部间距 */
  .grid-search :deep(.el-form-item){
    margin-bottom: 0;
  }
  .table-container{
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
</style>
