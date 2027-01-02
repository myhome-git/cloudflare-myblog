<template>
    <c-form ref="formRef" :options="formOptions" :data="formData"></c-form>
</template>
<script setup>
import { reactive, ref } from 'vue'
import api from '../api'
import { initModal } from '@/hooks/useModal'
import useForm from '@/hooks/useForm'

/**
 * 文件属性弹窗（查看 / 编辑共用）
 * 当前仅用于「查看」，canEdit 为 false 时所有字段只读
 */
const props = defineProps({
    data: {
        type: Object,
        default: () => ({})
    },
    status: {
        type: String,
        default: 'view'
    },
    canEdit: {
        type: Boolean,
        default: true
    }
})

const formRef = ref(null)
const { validate } = useForm({ ref: formRef })
const formData = reactive(Object.assign({}, props.data))

/** 只读展示字段 */
const readonlyItems = [
    { label: '主键', prop: 'id' },
    { label: '文件名', prop: 'originalname' },
    { label: '扩展名', prop: 'expname' },
    { label: '文件类型', prop: 'type' },
    { label: '文件大小', prop: 'size_format' },
    { label: 'md5', prop: 'md5' },
    { label: '存储节点', prop: 'node_name' },
    { label: '存储路径', prop: 'path' },
    { label: '访问地址', prop: 'apiURL' },
    { label: '阅读次数', prop: 'readCount' }
]

const formOptions = {
    canEdit: props.canEdit,
    items: readonlyItems.map((item) => ({
        label: () => item.label,
        prop: item.prop,
        type: 'input',
        span: 24,
        options: {
            disabled: true
        }
    }))
}

initModal({
    confirmDisabled() {
        return false
    },
    confirm() {
        // 属性弹窗仅用于查看，不提交修改
        if (props.status === 'view' || !props.canEdit) {
            return Promise.resolve()
        }
        return validate().then(() => {
            return api.put({ id: props.data.id, originalname: formData.originalname })
        })
    }
})
</script>
