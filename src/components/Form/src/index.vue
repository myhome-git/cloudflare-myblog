<template>
    <div ref="formContainerRef" style="width:100%;position:relative;">
        <div v-show="loadingMask" class="form-mask">
            <span>Loading...</span>
        </div>
        <el-form
            :ref="setFormRef"
            :model="model"
            :size="size"
            :rules="rules"
            :validate-on-rule-change="false"
            label-position="right"
            label-width="auto"
            style="width:100%;box-sizing:border-box;"
            autocomplete="off"
            @submit.prevent
        >
            <el-row class="form-row" align="bottom">
                <el-col
                    v-for="item in formItems"
                    :key="item.prop"
                    :span="toObject(item.span) || aFormItemSpan"
                    :style="{ gridColumn: 'span ' + (toObject(item.span) || aFormItemSpan), maxWidth: 'none' }"
                >
                    <el-form-item :prop="itemProp(item)" :label="toObject(item.label)" :style="item.style">
                        <!-- 按钮插槽作为表单项参与布局 -->
                        <template v-if="item.type === '_button'">
                            <slot name="button">
                                默认按钮
                            </slot>
                        </template>
                        <FormField
                            v-else
                            :item="item"
                            :model-value="model[item.prop]"
                            @update:model-value="(val) => setItemValue(item.prop, val)"
                            @submit="handleSubmit"
                            @click="handleItemClick(item)"
                            @dblclick="handleItemDblClick(item)"
                            @change="(val) => handleItemChange(item, val)"
                        />
                    </el-form-item>
                </el-col>
            </el-row>
        </el-form>
    </div>
</template>

<script lang="ts" setup>
import { computed, ref, unref } from 'vue';
import useStorage from '@/hooks/useStorage'
import { useVModel } from '@/hooks/useVModel'
import { debounce } from '@/utils/utils'
import FormField from './FormField.vue'
import useFormResize from './useFormResize'
import { toObject, deepResolve } from './options'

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
            disabled = !!itemCopy.options.disabled
        } else if (disabledFields.value.length > 0) {
            disabled = disabledFields.value.includes(item.prop)
        } else if (!canEdit.value) {
            disabled = true
        }
        itemCopy.options.disabled = disabled
        return itemCopy
    })
})

const rules = computed(() =>{
    const tempRules = {}
    processedItems.value.forEach((item) => {
        const itemRules = []
        if(item.options.required){
            const label = String(toObject(item.label) ?? '').replace(/[：:]\s*$/, '')
            itemRules.push({
                required: true,
                message: `${label} 不能为空`,
                trigger: ['blur', 'change']
            })
        }
        if(typeof item.validator === 'function'){
            itemRules.push({
                validator: (_rule, value, callback) => {
                    try {
                        const result = item.validator(value)
                        if(result === true || result === undefined || result === null){
                            callback()
                        }else if(result === false){
                            callback(new Error('校验不通过'))
                        }else{
                            callback(new Error(result))
                        }
                    } catch (error) {
                        callback(error)
                    }
                },
                trigger: item.validatorTrigger || ['blur', 'change']
            })
        }
        if(itemRules.length > 0){
            tempRules[item.prop] = itemRules
        }
    })
    return tempRules
})

const formRef = props.formRef || ref(null)
const formContainerRef = ref<HTMLElement | null>(null)
const { aFormItemSpan, loadingMask } = useFormResize(formContainerRef)

// 将按钮插槽作为表单项加入 items，参与同一套布局
const formItems = computed(() => {
    const items = [...processedItems.value]
    if (props.query) {
        items.push({ prop: '_buttons', type: '_button', label: '' })
    }
    return items
})

/** 按钮项不对应 model 里的字段，传 undefined 免得 el-form-item 校验时告警 */
function itemProp(item) {
    return item.type === '_button' ? undefined : item.prop
}

// 将组件实例绑定到 formRef，确保 $el 可访问
function setFormRef(el) {
    if (el) {
        formRef.value = el
    }
}

// 获取表单实例
function getForm() {
    return unref(formRef)
}

/** 子组件回传的单字段更新：写回 model 的代理即触发 update:data */
function setItemValue(prop, value) {
    model.value[prop] = value
}

// 创建防抖的表单提交函数
const debounceSubmit = debounce(() => {
    const newValue = {}
    Object.keys(unref(model))
        .filter((item) => model[item]!==undefined && model[item]!==null)
        .forEach((item) => newValue[item] = model[item])
    emit('submit', newValue)
}, 300)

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
.form-row {
  display: grid;
  grid-template-columns: repeat(24, minmax(0, 1fr));
  gap: 0 12px;
  align-items: end;
}
:deep(.el-form-item){
  /* 固定预留校验提示空间（14px 提示行高 + 4px 间距），避免校验状态切换时抖动 */
  margin-bottom: 18px;
  min-width:200px;
}
:deep(.el-form-item__error){
  line-height: 14px;
  white-space: nowrap;
}
:deep(.el-form-item__label){
  padding: 0 12px 0 0;
  color: var(--app-text-dim, #6b7280);
}
.form-mask {
  position: absolute;
  inset: 0;
  z-index: 10;
  background: var(--app-surface, #fff);
  display: flex;
  padding: 30px;
}
</style>
