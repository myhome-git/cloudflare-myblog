<template>
    <c-form ref="formRef" :options="formOptions" :data="formData"></c-form>
</template>
<script setup>
import { reactive, ref, onMounted } from "vue"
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

/**
 * 编辑时 data 来自列表行：
 *   标题已被列表解码（明文），正文仍是加扰后的密文 —— 这里只用 key 解正文
 */
const formData = reactive(Object.assign({ readTop: false }, props.data))
if (props.status === 'edit' && formData.key && formData.content) {
    const decoded = handleDecodemultiple({ content: formData.content }, formData.key, ['content'])
    formData.content = decoded.content
}
formData.readTop = String(formData.readTop)

// 付费阅读：库里 price 存「分」，表单里按「元」编辑；previewChars=0 表示试读默认前 100 字
formData.payMode = formData.payMode === 'paid' ? 'paid' : 'free'
formData.priceYuan = Number(formData.price) > 0 ? (Number(formData.price) / 100).toFixed(2) : ''
formData.previewChars = formData.previewChars ?? 0

// 分类下拉：取分类分页接口的前 200 条
const classOptions = ref([])
onMounted(() => {
    api.classList({ pageIndex: 1, pageSize: 200 }).then((res) => {
        const rows = res?.content || res?.result || []
        classOptions.value = rows.map((item) => ({ label: item.name, value: item.id }))
    }).catch(() => {
        classOptions.value = []
    })
})

const formOptions = {
    items: [
        {
            label: () => '分类',
            prop: 'classId',
            type: 'select',
            span: 12,
            options: {
                placeholder: '请选择分类',
                allowClear: true,
                list: () => classOptions.value
            }
        },
        {
            label: () => '标题',
            prop: 'title',
            type: 'input',
            span: 12,
            options: {
                required: true,
                placeholder: '请输入文章标题'
            }
        },
        {
            label: () => '标签',
            prop: 'tags',
            type: 'input',
            span: 12,
            options: {
                placeholder: '多个标签用逗号分隔'
            }
        },
        {
            label: () => '置顶',
            prop: 'readTop',
            type: 'radio',
            span: 12,
            options: {
                required: true,
                items: [
                    { value: 'true', label: '置顶' },
                    { value: 'false', label: '不置顶' }
                ]
            }
        },
        {
            label: () => '内容',
            prop: 'content',
            type: 'content',
            // 弹窗高度自适应（不再写死 768），编辑器按视口留出头部/底部/其他行的空间
            height: 'max(260px, calc(100vh - 430px))',
            span: 24,
            options: {
                required: true
            }
        },
        {
            label: () => '付费阅读',
            prop: 'payMode',
            type: 'radio',
            span: 8,
            options: {
                required: true,
                items: [
                    { value: 'free', label: '免费' },
                    { value: 'paid', label: '付费' }
                ]
            }
        },
        {
            label: () => '价格（元）',
            prop: 'priceYuan',
            type: 'input',
            span: 8,
            options: {
                placeholder: '例如 3 或 9.90'
            }
        },
        {
            label: () => '试读字数',
            prop: 'previewChars',
            type: 'input',
            span: 8,
            options: {
                placeholder: '0 表示默认前 100 字'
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
            // 元 → 分（整数），试读字数转非负整数；付费开关归一化
            sendValue.payMode = sendValue.payMode === 'paid' ? 'paid' : 'free'
            sendValue.price = Math.round((Number(sendValue.priceYuan) || 0) * 100)
            sendValue.previewChars = Math.max(0, Math.floor(Number(sendValue.previewChars) || 0))
            delete sendValue.priceYuan
            // 标题与正文在库里都是加扰存储，写入前统一加密
            handleEncodemultiple(sendValue, key, ['title', 'content'])
            sendValue.readTop = String(sendValue.readTop)
            return api[method](sendValue)
        })
    }
})
</script>
<style scoped></style>