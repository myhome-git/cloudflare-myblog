<template>
    <c-form ref="formRef" :options="formOptions" :data="formData"></c-form>
</template>
<script setup>
import { reactive, ref } from "vue"
import api from "../api"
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
const formData = reactive(Object.assign({}, props.data))

const formOptions = {
    items: [
        {
            label: () => '类型',
            prop: 'type',
            type: 'input',
            span: 24,
            options: {
                required: true,
                placeholder: '配置分组，如 SYSTEM_APP / FILE_UPLOAD'
            }
        },
        {
            label: () => '键',
            prop: 'key',
            type: 'input',
            span: 24,
            options: {
                required: true,
                placeholder: '全局唯一，如 theme / uploadMaxSize'
            }
        },
        {
            label: () => '值',
            prop: 'value',
            type: 'input',
            span: 24,
            options: {
                placeholder: '一律按字符串保存'
            }
        },
        {
            label: () => '备注',
            prop: 'remark',
            type: 'input',
            span: 24,
            options: {
                placeholder: '说明该配置的用途'
            }
        }
    ]
}

initModal({
    confirmDisabled() {
        return false
    },
    confirm() {
        const method = props.status === 'add' ? 'post' : 'put'
        return validate().then(() => {
            return api[method]({ ...formData })
        })
    }
})
</script>
<style scoped></style>