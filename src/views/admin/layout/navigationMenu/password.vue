<template>
    <c-form ref="formRef" :options="formOptions" :data="formData"></c-form>
</template>
<script setup>
import { reactive, ref } from "vue"
import api from "./api"
import { initModal } from '@/hooks/useModal'
import useForm from '@/hooks/useForm'

/**
 * 修改当前登录账号的密码
 *
 * blog-api 没有「自助改密」接口，复用管理员的 PUT /api/admin/admin：
 * 该接口接收主键 id + username + password（空密码则只改用户名），
 * 因此这里把当前账号的 id 一起带上（登录时写进 sessionStorage）。
 * id 缺失时回退到 GET /api/admin/admin 列表按用户名查找。
 */
const props = defineProps({
    status: {
        type: String,
        default: 'add'
    },
    data: {
        type: Object,
        default(){
            return {}
        }
    },
    canEdit: {
        type: Boolean,
        default: true
    },
    disabledFields: {
        type: Array,
        default(){
            return []
        }
    }
})

const formRef = ref(null)
const { validate } = useForm({ ref: formRef })
const formData = reactive(Object.assign({}, props.data))
const formOptions = {
    canEdit: props.canEdit,
    disabledFields: props.disabledFields,
    items: [
        {
            label: () => '登陆账户',
            prop: 'username',
            type: 'input',
            span: 24,
            options: {
                required: true
            }
        },
        {
            label: () => '新密码',
            prop: 'password',
            type: 'input',
            span: 24,
            options: {
                required: true
            }
        }
    ]
}

/** 解析当前账号 id：优先用登录时写入的 sessionStorage，缺失时按用户名查列表 */
async function resolveAdminId() {
    const cached = sessionStorage.getItem('admin_id')
    if (cached) {
        return cached
    }
    const res = await api.list({
        pageIndex: 1,
        pageSize: 100,
        searchText: formData.username
    })
    const rows = res?.content || res?.result || []
    const matched = rows.find((item) => item.username === formData.username)
    if (matched?.id) {
        sessionStorage.setItem('admin_id', String(matched.id))
        return matched.id
    }
    throw new Error('未找到当前登录账号')
}

initModal({
    confirmDisabled() {
        return false
    },
    confirm() {
        return validate().then(async () => {
            const id = await resolveAdminId()
            return api.put({ id, username: formData.username, password: formData.password })
        }).then(() => formData)
    }
})
</script>