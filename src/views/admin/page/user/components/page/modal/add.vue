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

const isAdd = props.status === 'add'

const formOptions = {
    items: [
        {
            label: () => '登录账户',
            prop: 'username',
            type: 'input',
            span: 24,
            options: {
                required: true,
                placeholder: '请输入登录账户'
            }
        },
        {
            label: () => (isAdd ? '登录密码' : '登录密码（留空表示不修改）'),
            prop: 'password',
            type: 'input',
            span: 24,
            options: {
                required: isAdd,
                placeholder: isAdd ? '请输入登录密码' : '不修改请留空'
            }
        }
    ]
}

initModal({
    confirmDisabled() {
        return false
    },
    confirm() {
        const method = isAdd ? 'post' : 'put'
        return validate().then(() => {
            return api[method]({ ...formData })
        })
    }
})
</script>
<style scoped></style>