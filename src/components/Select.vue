<template>
    <el-select
        :model-value="value"
        filterable
        clearable
        allow-create
        default-first-option
        placeholder="请选择"
        style="width: 100%"
        v-bind="attrs"
        @update:model-value="handleChange"
        @focus="handleFocus"
        @blur="handleBlur"
    >
        <el-option
            v-for="(option, index) in options"
            :key="`${option.value}-${index}`"
            :label="option.label"
            :value="option.value"
            :disabled="option.disabled"
        />
        <!-- 循环 slots 对象，将所有插槽（包括作用域插槽）都透传下去 -->
        <template v-for="(_, name) in slots" #[name]="scopedData">
            <slot :name="name" v-bind="scopedData" />
        </template>
    </el-select>
</template>
<script lang="ts" setup>
import { useAttrs, useSlots, ref, onMounted, nextTick, watch } from 'vue';

interface Option {
  label: string;
  value: string | number;
  disabled?: boolean;
  [key: string]: any;
}

interface Props {
  value?: string | number | null;
  options?: Option[];
}

const props = withDefaults(defineProps<Props>(), {
    value: '',
    options: () => []
});

const attrs = useAttrs();
const slots = useSlots();

const emit = defineEmits(["update:value", "onChange"]);
// 使用 props 和 emits 实现 v-model 双向绑定
const value = ref(props.value);
const options = ref<Option[]>(props.options);

/**
 * el-select 用 update:model-value 回传选中值，
 * 对外仍保持原来的 value / update:value / onChange 契约（调用方无需改动）。
 */
const handleChange = (val: string | number | null) => {
    value.value = val;
    emit("update:value", val);
    if (val !== null) {
        const result: Option[] = options.value.filter((item: Option) => {
            return `${item.value}` === `${val}`;
        });
        if (result.length > 0) {
            emit("onChange", result[0]);
        }
    }
};
const handleBlur = () => {
};
const handleFocus = () => {
};

// 监听 props 变化
watch(() => props.value, (newVal) => {
    if (newVal !== undefined && newVal !== value.value) {
        value.value = newVal;
    }
});

watch(() => props.options, (newData) => {
    if (newData) {
        options.value = newData;
    }
});

// 挂在事件
onMounted(async () => {
    await nextTick(() => {

    });
});
</script>
