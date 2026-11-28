<template>
    <template v-if="props.pageOption">
        <div class="container">
            <div v-if="props.pageOption.query" class="grid-from" style="flex: 0 0 auto;">
                <Form
                    :data="model"
                    :query="props.pageOption.query"
                    :options="props.pageOption.formConfig"
                    @submit="onHandleQuery"
                >
                    <template #button>
                        <a-space>
                            <Button code="search" title="查询" @click="onHandleQuery"></Button>
                            <Button code="reset" title="重置" @click="onHandleReset"></Button>
                        </a-space>
                    </template>
                </Form>
            </div>
            <template v-if="props.pageOption.tableConfig">
                <template v-for="(value) in props.pageOption.tableConfig" :key="value">
                    <div class="table-container" style="width:100%;overflow: hidden;flex: 1;">
                        <template v-if="value.alert && toObject(value.alert).message">
                            <a-alert v-bind="toObject(value.alert)"></a-alert>
                        </template>
                        <template v-if="value.slots">
                            <a-space v-if="value.actions && value.actions.length > 0" style="padding:8px 15px;">
                                <template v-for="(v, i) in value.actions" :key="i">
                                    <Button v-bind="v" :size="size"></Button>
                                </template>
                            </a-space>
                            <component :is="value.slots" :ref="el => setTableRef(el, value.tabKey)"></component>
                        </template>
                        <template v-else>
                            <Table v-if="value" :ref="el => setTableRef(el, value.tabKey)" :grid-option="value"></Table>
                        </template>
                    </div>
                </template>
            </template>
            <template v-for="(value, name) in slots">
                <slot :name="name"></slot>
            </template>
        </div>
    </template>
</template>

<script lang="ts" setup>
import { ref, useSlots, reactive } from 'vue'
import { useVModel } from '@/hooks/useVModel'
import Form from '@/components/Form/src/index.vue'
import Table from '@/components/Table/src/index.vue'
import Button from '@/components/Button/src/index.vue'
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
    }
})

// 定义事件
const emit = defineEmits(['submit', 'update:pageData', 'onCheck'])
const model = useVModel(props, 'pageData', emit)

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
    // console.log(`el 是 Table 组件的实例:`, el, `键值:`, key)
    // el 代表 Table 组件的实例，通过 ref 回调函数传递进来
    // 我们将它存储在 tableRefs 对象中，以便父组件可以通过键值访问特定的 Table 实例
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
    /* 查询区与表格之间的分隔线：改用主题变量，跟随明暗切换。
       原先硬编码 #f5f5f5（浅灰），深色模式下几乎看不见且与主题不符。 */
    border-bottom: 1px solid var(--app-border, #f5f5f5);
  }
  .table-container{
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
</style>
