<template>
    <c-form ref="formRef" :options="formOptions" :data="formData"></c-form>
</template>
<script setup>
import { reactive, ref, computed } from 'vue'
import api from '../api'
import { initModal } from '@/hooks/useModal'
import useForm from '@/hooks/useForm'

const props = defineProps({
    status: {
        type: String,
        default: 'add'
    },
    data: {
        type: Object,
        default: () => ({})
    }
})

const formRef = ref(null)
const { validate } = useForm({ ref: formRef })
const formData = reactive(Object.assign({ is_public: 1 }, props.data))

const isEdit = computed(() => props.status === 'edit')

const formOptions = {
    items: [
        {
            label: () => '类型',
            prop: 'type',
            type: 'input',
            span: 24,
            options: {
                required: true,
                placeholder: '如 SYSTEM_APP、FILE_UPLOAD'
            }
        },
        {
            label: () => '键',
            prop: 'key',
            type: 'input',
            span: 24,
            options: {
                required: true,
                placeholder: '同类型下唯一，如 update_mode'
            }
        },
        {
            label: () => '值',
            prop: 'value',
            type: 'input',
            span: 24,
            options: {
                placeholder: '配置值'
            }
        },
        {
            label: () => '备注',
            prop: 'remark',
            type: 'input',
            span: 24,
            options: {
                placeholder: '配置说明（选填）'
            }
        },
        {
            label: () => '公开',
            prop: 'is_public',
            type: 'switch',
            span: 24,
            options: {
                items: [
                    { label: '公开', value: 1 },
                    { label: '不公开', value: 0 }
                ]
            }
        }
    ]
}

initModal({
    confirmDisabled() {
        return false
    },
    confirm() {
        const method = isEdit.value ? 'put' : 'post'
        return validate().then(() => {
            return api[method]({ ...formData })
        })
    }
})
</script>
<style scoped></style>
