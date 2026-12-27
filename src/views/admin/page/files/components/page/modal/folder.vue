<template>
    <c-form ref="formRef" :options="formOptions" :data="formData"></c-form>
</template>
<script setup>
import { reactive, ref } from 'vue'
import api from '../api'
import { initModal } from '@/hooks/useModal'
import useForm from '@/hooks/useForm'

/**
 * 文件夹弹窗（新建 / 重命名共用）
 *
 * status 由 showModal 的配置传入：
 *   add  → 在 data.parent_id（当前所在文件夹）下新建
 *   edit → 重命名 data.id 对应的文件夹
 */
const props = defineProps({
    data: {
        type: Object,
        default: () => ({})
    },
    status: {
        type: String,
        default: 'add'
    }
})

const formRef = ref(null)
const { validate } = useForm({ ref: formRef })
const formData = reactive({ name: props.data.name || '' })

const formOptions = {
    items: [
        {
            label: () => '文件夹名称',
            prop: 'name',
            type: 'input',
            span: 24,
            options: {
                required: true,
                placeholder: '请输入文件夹名称'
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
            if (props.status === 'edit') {
                return api.folderRename({ id: props.data.id, name: formData.name })
            }
            return api.folderAdd({ name: formData.name, parent_id: props.data.parent_id || 0 })
        })
    }
})
</script>
<style scoped></style>
