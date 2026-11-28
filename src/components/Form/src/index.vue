<template>
    <div ref="formContainerRef" style="width:100%;position:relative;">
        <div v-show="loadingMask" class="form-mask">
            <span>Loading...</span>
        </div>
        <a-form
            :ref="setFormRef"
            :model="model" 
            :size="size" 
            :rules="rules" 
            style="width:calc(100% - 10px);padding: 8px 15px;"
            layout="vertical"
            autocomplete="off"
        >
            <a-row :gutter="[16, 0]" type="flex" :align="'bottom'">
                <a-col v-for="item in formItems" :key="item.prop" :span="toObject(item.span) || aFormItemSpan">
                    <a-form-item :name="item.prop" :label="toObject(item.label)" :style="item.style">
                        <!--input-->
                        <a-input
                            v-if="item.type=='input'"
                            v-model:value="model[item.prop]"
                            v-bind="item.options"
                            @press-enter="handlePressEnter()"
                            @click="handleItemClick(item)"
                            @dblclick="handleItemDblClick(item)"
                        >
                            <template v-if="item.addonBefore!==false && item.addonBefore!== undefined && item.addonBefore!== null && item.addonBefore!== ''" #addonBefore>
                                {{ item.addonBefore }}
                            </template>
                        </a-input>
                        <!--upload-->
                        <InputUploadField
                            v-if="item.type=='upload'"
                            v-model:value="model[item.prop]"
                            :item="item"
                        >
                            <!-- 转发 slotButton 插槽给 InputUploadField -->
                            <template v-if="item.options?.slotButton" #[item.options.slotButton]>
                                <slot :name="item.options.slotButton"></slot>
                            </template>
                        </InputUploadField>
                        <!--search-->
                        <a-input-search
                            v-if="item.type=='search'"
                            v-model:value="model[item.prop]"
                            v-bind="item.options"
                            enter-button
                            @press-enter="handleSubmit"
                            @search="handleSubmit"
                        />
                        <!--select-->
                        <Select
                            v-if="item.type=='select'"
                            v-model:value="model[item.prop]"
                            style="width:100%;"
                            v-bind="item.options"
                            :options="toObject(toObject(item.options).list) || []"
                            @on-change="(val) => handleItemChange(item, val)"
                        >
                        </Select>
                        <a-radio-group
                            v-if="item.type=='radio'"
                            v-model:value="model[item.prop]"
                            v-bind="item.options"
                            :name="model[item.prop]"
                        >
                            <template v-for="radioItem of item.options.items" :key="radioItem.value">
                                <a-radio :value="radioItem.value">
                                    {{ radioItem.label }}
                                </a-radio>
                            </template>
                        </a-radio-group>
                        <!--switch-->
                        <a-switch
                            v-if="item.type=='switch'"
                            :checked="model[item.prop] === item.options.items?.[0]?.value"
                            v-bind="item.options"
                            @change="(val) => model[item.prop] = val ? item.options.items?.[0]?.value : item.options.items?.[1]?.value"
                        />
                        <!--checkbox-->
                        <a-checkbox-group
                            v-if="item.type=='checkbox'"
                            v-model:value="model[item.prop]"
                            v-bind="item.options"
                        >
                            <template v-for="checkboxItem of item.options.items" :key="checkboxItem.value">
                                <a-checkbox :value="checkboxItem.value">
                                    {{ checkboxItem.label }}
                                </a-checkbox>
                            </template>
                        </a-checkbox-group>
                        <c-markdown
                            v-if="item.type=='content'"
                            v-bind="item.options"
                            v-model:field="item.prop"
                            v-model:value="model[item.prop]"
                            :height="item.height || `300px`"
                        />
                        <template v-if="item.type=='slot' || item.type=='slots'">
                            <component :is="item.options"></component> 
                        </template>
                        <!-- 按钮插槽作为表单项参与布局 -->
                        <template v-if="item.type=='_button'">
                            <slot name="button">
                                默认按钮
                            </slot>
                        </template>
                    </a-form-item>
                </a-col>
            </a-row>
        </a-form>
    </div>
</template>

<script lang="ts" setup>
import { computed, ref, unref, onMounted, onUnmounted, nextTick } from 'vue';
import useStorage from '@/hooks/useStorage'
import { useVModel } from '@/hooks/useVModel'
import { debounce } from '@/utils/utils'
import Select from "@/components/Select.vue"
import InputUploadField from './InputUploadField.vue'

const storage = useStorage()
const size = storage.getValue('size')

const props = defineProps({
    formRef: {
        type: Object
    },
    query: {
        type: Boolean,
        default: false
    },
    options: {
        type: Object,
        default: () => ({})
    },
    data: {
        type: Object,
        default: () => ({})
    }
});

// 定义事件
const emit = defineEmits(['submit', 'update:data'])
const model = useVModel(props, 'data', emit)

const disabledFields = computed(() => {
    return props.options.disabledFields || []
})

const canEdit = computed(() => {
    return props.options.canEdit ?? true
})

const processedItems = computed(() => {
    const items = props.options?.items
    if (!items || !Array.isArray(items)) {
        return []
    }
    return items.map((item) => {
        // 先从 options 中提取 onUploadSuccess/onUploadRemove，避免被 deepResolve 调用执行
        // （以 on 开头的属性会被 Vue 视为事件处理器，导致类型警告）
        // 同时兼容两种写法：外层 item.onUploadSuccess 优先，options 内层为旧写法兜底
        const { onUploadSuccess: innerOnUploadSuccess, onUploadRemove: innerOnUploadRemove, ...restOptions } = toObject(item.options) || {}
        const resolvedOptions = deepResolve(restOptions) || {}
        const itemCopy = {
            ...item,
            options: { ...resolvedOptions },
            onUploadSuccess: item.onUploadSuccess ?? innerOnUploadSuccess,
            onUploadRemove: item.onUploadRemove ?? innerOnUploadRemove
        }
        
        // 优先级: options.disabled > disabledFields > canEdit
        let disabled = false
        if (itemCopy.options.disabled !== undefined) {
            // 1. options.disabled 优先级最高，一旦设置直接使用
            disabled = !!itemCopy.options.disabled
        } else if (disabledFields.value.length > 0) {
            // 2. 其次 disabledFields，指定字段禁用
            disabled = disabledFields.value.includes(item.prop)
        } else if (!canEdit.value) {
            // 3. 最后才是 canEdit，全局禁用
            disabled = true
        }
        itemCopy.options.disabled = disabled
        return itemCopy
    })
})


const rules = computed(() =>{
    const tempRules = {}
    processedItems.value.forEach((item) => {
        if(item.options.required){
            tempRules[item.prop] = [{ 
                required: true, 
                message: `${toObject(item.label)} 不能为空`
            }]
        }
    })
    return tempRules
})

const formRef = props.formRef || ref(null)
const formContainerRef = ref(null)
const aFormItemSpan = ref(24)
const loadingMask = ref(false)

// 将按钮插槽作为表单项加入 items，参与同一套布局
const formItems = computed(() => {
    const items = [...processedItems.value]
    if (props.query) {
        items.push({ prop: '_buttons', type: '_button', label: '' })
    }
    return items
})

// 将组件实例绑定到 formRef，确保 $el 可访问
function setFormRef(el) {
    if (el) {
        formRef.value = el
    }
}

// 监听document对象size变化
let resizeObserver = null

// 独立的初始计算函数（不防抖，立即执行）
function calcItemSpan(entries) {
    for (const entry of entries) {
        const containerWidth = entry.contentRect.width
        if(!containerWidth){
            return
        }
        const breakpoints = [
            { max: 480, span: 24 },
            { max: 768, span: 12 },
            { max: 1024, span: 8 },
            { max: 1400, span: 6 },
            { max: Infinity, span: 4 }
        ]
        aFormItemSpan.value = breakpoints.find(bp => containerWidth < bp.max).span
    }
}

// 防抖的观察回调
let timer = null;
const debouncedResizeHandler = (entries) => {
    if (timer) {
        clearTimeout(timer);
    }
    loadingMask.value = false
    timer = setTimeout(() => {
        calcItemSpan(entries)
        setTimeout(() => {
            loadingMask.value = false
        }, 100)
    }, 100);
}

onMounted(() => {
    nextTick(() => {
    // 添加窗口大小监听函数
        const containerEl = unref(formContainerRef)
        if (containerEl){
            resizeObserver = new ResizeObserver(debouncedResizeHandler)
            resizeObserver.observe(containerEl)
        }

        setTimeout(() => {
            loadingMask.value = false
        }, 500)
    })
})

onUnmounted(() => {
    if (resizeObserver) {
        resizeObserver.disconnect()
    }
})

// 获取表单实例
function getForm() {
    return unref(formRef)
}

function toObject(obj){
    if(typeof obj == 'function'){
        return obj()
    }
    return unref(obj)
}

function deepResolve(value) {
    const resolved = toObject(value)
    if (resolved && typeof resolved === 'object' && !Array.isArray(resolved)) {
        const result = {}
        for (const key of Object.keys(resolved)) {
            result[key] = deepResolve(resolved[key])
        }
        return result
    }
    return resolved
}

// 创建防抖的表单提交函数
const debounceSubmit = debounce(() => {
    const newValue = {}
    Object.keys(unref(model))
        .filter((item) => model[item]!==undefined && model[item]!==null)
        .forEach((item) => newValue[item] = model[item])
    emit('submit', newValue)
}, 300)

function handlePressEnter() {
    debounceSubmit()
}

// 表单项点击事件处理（支持 Promise 异步）
async function handleItemClick(item) {
    if (typeof item.onClick === 'function') {
        try {
            await item.onClick(item)
        } catch (error) {
            console.error(`表单项 ${item.prop} onClick 执行失败:`, error)
        }
    }
}

// 表单项双击事件处理（支持 Promise 异步）
async function handleItemDblClick(item) {
    if (typeof item.onDblclick === 'function') {
        try {
            await item.onDblclick(item)
        } catch (error) {
            console.error(`表单项 ${item.prop} onDblclick 执行失败:`, error)
        }
    }
}

// 表单项 change 事件处理
function handleItemChange(item, val) {
    if (typeof item.onChange === 'function') {
        item.onChange(val, item)
    }
}

function handleSubmit() {
    debounceSubmit()
}


defineExpose({ 
    formRef, 
    handleSubmit, 
    validate: () => getForm()?.validate?.(), 
    clearValidate: () => getForm()?.clearValidate?.() 
})
</script>

<style scoped>
:deep(.ant-form-item){
  margin-bottom: 10px;
  min-width:200px;
}
:deep(.ant-form-item-label){
  padding: 0;
}
.form-mask {
  position: absolute;
  inset: 0;
  z-index: 10;
  /* 跟随主题：遮罩层原硬编码 #fff，深色下会闪一块白 */
  background: var(--app-surface, #fff);
  display: flex;
  padding: 30px;
}
</style>
