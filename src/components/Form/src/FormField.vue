<template>
    <!--input-->
    <el-input
        v-if="item.type === 'input'"
        :model-value="modelValue"
        v-bind="inputOptions"
        @update:model-value="update"
        @keyup.enter="emit('submit')"
        @clear="emit('submit')"
        @click="emit('click')"
        @dblclick="emit('dblclick')"
    >
        <template v-if="addonBefore" #prepend>
            {{ addonBefore }}
        </template>
    </el-input>

    <!--upload-->
    <InputUploadField
        v-else-if="item.type === 'upload'"
        :value="modelValue"
        :item="item"
        @update:value="update"
    >
        <!-- 转发 slotButton 插槽给 InputUploadField -->
        <template v-if="item.options?.slotButton" #[item.options.slotButton]>
            <slot :name="item.options.slotButton" />
        </template>
    </InputUploadField>

    <!--search-->
    <el-input
        v-else-if="item.type === 'search'"
        :model-value="modelValue"
        v-bind="inputOptions"
        @update:model-value="update"
        @keyup.enter="emit('submit')"
        @clear="emit('submit')"
    >
        <template #append>
            <el-button :icon="Search" @click="emit('submit')" />
        </template>
    </el-input>

    <!--select-->
    <Select
        v-else-if="item.type === 'select'"
        :value="modelValue"
        style="width:100%;"
        v-bind="fieldOptions"
        :options="selectOptions"
        @update:value="update"
        @on-change="(val: any) => emit('change', val)"
    />

    <!--radio-->
    <el-radio-group
        v-else-if="item.type === 'radio'"
        :model-value="modelValue"
        v-bind="fieldOptions"
        @update:model-value="update"
    >
        <el-radio v-for="radioItem of items" :key="radioItem.value" :value="radioItem.value">
            {{ radioItem.label }}
        </el-radio>
    </el-radio-group>

    <!--switch-->
    <el-switch
        v-else-if="item.type === 'switch'"
        :model-value="modelValue === switchOnValue"
        v-bind="fieldOptions"
        @update:model-value="(val: any) => update(val ? switchOnValue : switchOffValue)"
    />

    <!--checkbox-->
    <el-checkbox-group
        v-else-if="item.type === 'checkbox'"
        :model-value="modelValue"
        v-bind="fieldOptions"
        @update:model-value="update"
    >
        <el-checkbox v-for="checkboxItem of items" :key="checkboxItem.value" :value="checkboxItem.value">
            {{ checkboxItem.label }}
        </el-checkbox>
    </el-checkbox-group>

    <!--markdown-->
    <c-markdown
        v-else-if="item.type === 'content'"
        v-bind="item.options"
        :field="item.prop"
        :value="modelValue"
        :height="item.height || ''"
        @update:value="update"
    />

    <!--自定义组件-->
    <component :is="item.options" v-else-if="item.type === 'slot' || item.type === 'slots'" />
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { Search } from '@element-plus/icons-vue'
import Select from '@/components/Select.vue'
import InputUploadField from './InputUploadField.vue'
import { toElementFieldOptions, getAddonBefore } from './options'

/**
 * 单个表单项的渲染器：按 item.type 选控件，数据通过 update:modelValue 回传。
 */
const props = defineProps<{
    item: Record<string, any>
    modelValue?: any
}>()

const emit = defineEmits(['update:modelValue', 'submit', 'click', 'dblclick', 'change'])

const fieldOptions = computed(() => toElementFieldOptions(props.item.options))
// 输入框默认开启清除按钮（显式传 clearable: false 可关闭）
const inputOptions = computed(() => ({ clearable: true, ...fieldOptions.value }))
const addonBefore = computed(() => getAddonBefore(props.item.options))
const items = computed<any[]>(() => props.item.options?.items ?? [])
const selectOptions = computed<any[]>(() => props.item.options?.list ?? [])
const switchOnValue = computed(() => props.item.options?.items?.[0]?.value)
const switchOffValue = computed(() => props.item.options?.items?.[1]?.value)

function update(val: any) {
    emit('update:modelValue', val)
}
</script>
