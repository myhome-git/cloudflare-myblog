<template>
    <c-form ref="formRef" :options="formOptions" :data="formData"></c-form>
</template>
<script setup>
import { reactive, ref } from "vue"
import api from "../api"
import { initModal } from '@/hooks/useModal'
import useForm from '@/hooks/useForm'
import { TARGET_OPTIONS } from '../table'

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
const formData = reactive(Object.assign({ target: '_blank' }, props.data))

const formOptions = {
    items: [
        {
            label: () => '名称',
            prop: 'name',
            type: 'input',
            span: 24,
            options: {
                required: true,
                placeholder: '请输入链接名称'
            }
        },
        {
            label: () => '地址',
            prop: 'link_url',
            type: 'input',
            span: 24,
            options: {
                required: true,
                placeholder: 'https://example.com'
            }
        },
        {
            label: () => '打开方式',
            prop: 'target',
            type: 'select',
            span: 24,
            options: {
                required: true,
                list: () => TARGET_OPTIONS
            }
        },
        {
            label: () => '排序',
            prop: 'sort',
            type: 'input',
            span: 24,
            options: {
                placeholder: '数字越大越靠前'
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