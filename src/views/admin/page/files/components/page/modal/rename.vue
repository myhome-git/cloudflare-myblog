<template>
    <c-form ref="formRef" :options="formOptions" :data="formData"></c-form>
</template>
<script setup>
import { reactive, ref } from 'vue'
import api from '../api'
import { initModal } from '@/hooks/useModal'
import useForm from '@/hooks/useForm'

const props = defineProps({
    data: {
        type: Object,
        default: () => ({})
    }
})

const formRef = ref(null)
const { validate } = useForm({ ref: formRef })
const formData = reactive({ originalname: props.data.originalname || '' })

const formOptions = {
    items: [
        {
            label: () => '文件名',
            prop: 'originalname',
            type: 'input',
            span: 24,
            options: {
                required: true,
                placeholder: '下载时会以此名称保存，请保留扩展名'
            }
        }
    ]
}

initModal({
    confirmDisabled() {
        return false
    },
    confirm() {
        return validate().then(() => {
            return api.put({ id: props.data.id, originalname: formData.originalname })
        })
    }
})
</script>
<style scoped></style>