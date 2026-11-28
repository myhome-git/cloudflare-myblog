<template>
    <c-form ref="formRef" :options="formOptions" :data="formData"></c-form>
</template>
<script setup>
import { reactive, ref } from "vue"
import api from "../api"
import { initModal } from '@/hooks/useModal'
import useForm from '@/hooks/useForm'
import { getKey, handleEncodemultiple, handleDecodemultiple } from '@/utils/utils'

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
if (props.status === 'edit' && formData.key && formData.content) {
    const decoded = handleDecodemultiple({ content: formData.content }, formData.key, ['content'])
    formData.content = decoded.content
}

const formOptions = {
    items: [
        {
            label: () => '内容',
            prop: 'content',
            type: 'content',
            height: 'calc(100vh - 320px)',
            span: 24,
            options: {
                required: true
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
            const key = formData.key || getKey()
            const sendValue = { ...formData, key }
            // 正文按 key 加扰后存储，明文由后端派生到 contentDecodeValue 供搜索
            handleEncodemultiple(sendValue, key, ['content'])
            return api[method](sendValue)
        })
    }
})
</script>
<style scoped></style>