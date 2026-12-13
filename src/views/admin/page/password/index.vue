<template>
    <div class="password-page">
        <p class="tip">
            修改当前登录账号
            <strong>{{ form.username || '—' }}</strong>
            的密码，保存后需要用新密码重新登录。
        </p>

        <a-form
            ref="formRef"
            :model="form"
            :rules="rules"
            class="password-form"
            layout="vertical"
            autocomplete="off"
            @finish="onSubmit"
        >
            <a-form-item label="新密码" name="password">
                <a-input-password
                    v-model:value="form.password"
                    placeholder="至少 6 位"
                    autocomplete="new-password"
                    allow-clear
                />
            </a-form-item>

            <a-form-item label="确认新密码" name="confirm">
                <a-input-password
                    v-model:value="form.confirm"
                    placeholder="再输入一次"
                    autocomplete="new-password"
                    allow-clear
                />
            </a-form-item>

            <div class="actions">
                <a-button type="primary" html-type="submit" :loading="saving">
                    保存修改
                </a-button>
                <a-button :disabled="saving" @click="onReset">清空</a-button>
            </div>
        </a-form>
    </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { message } from 'ant-design-vue'
import api from './api'

/**
 * 修改当前登录账号的密码
 *
 * blog-api 没有「自助改密」接口，复用管理员的 PUT /api/admin：
 * 该接口接收主键 id + username + password（密码为空则只改用户名），
 * 所以这里必须把当前账号的 id 与用户名一起带上。
 * id 存在登录时写入的 sessionStorage 里，缺失时回退到列表按用户名查找。
 */
const formRef = ref(null)
const saving = ref(false)

const form = reactive({
    username: sessionStorage.getItem('username') || localStorage.getItem('username') || '',
    password: '',
    confirm: ''
})

function validateConfirm(_rule, value) {
    if (!value) {
        return Promise.reject('请再输入一次新密码')
    }
    if (value !== form.password) {
        return Promise.reject('两次输入的密码不一致')
    }
    return Promise.resolve()
}

const rules = {
    password: [
        { required: true, message: '请输入新密码', trigger: 'blur' },
        { min: 6, message: '至少 6 位', trigger: 'blur' }
    ],
    confirm: [{ validator: validateConfirm, trigger: 'blur' }]
}

/** 解析当前账号：优先用 sessionStorage，缺失时按用户名查一次列表 */
async function resolveAccount() {
    const cachedId = sessionStorage.getItem('admin_id')
    if (cachedId && form.username) {
        return { id: cachedId, username: form.username }
    }

    const res = await api.list({ pageIndex: 1, pageSize: 100, searchText: form.username })
    const rows = res?.content || res?.result || []
    const matched = cachedId
        ? rows.find((item) => String(item.id) === String(cachedId))
        : rows.find((item) => item.username === form.username)

    if (!matched) {
        throw new Error('未找到当前登录账号，请重新登录后重试')
    }

    sessionStorage.setItem('admin_id', String(matched.id))
    form.username = matched.username
    return { id: matched.id, username: matched.username }
}

async function onSubmit() {
    saving.value = true
    try {
        const { id, username } = await resolveAccount()
        await api.put({ id, username, password: form.password })

        form.password = ''
        form.confirm = ''
        formRef.value?.clearValidate()

        // 与顶栏「修改密码」一致：改完必须重新登录，令牌里带的是旧凭据
        message.success('密码修改成功，3 秒后需要重新登录')
        setTimeout(() => {
            top.location.href = '/logout'
        }, 3000)
    } finally {
        saving.value = false
    }
}

function onReset() {
    form.password = ''
    form.confirm = ''
    formRef.value?.clearValidate()
}
</script>

<style scoped>
.password-page {
    padding-top: 4px;
}

.tip {
    margin: 0 0 16px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    font-size: 13px;
    line-height: 1.6;
}

.tip strong {
    margin: 0 2px;
    color: var(--app-text, rgba(0, 0, 0, 0.88));
    font-weight: 600;
}

/* 表单一列就够：输入框太宽反而不好扫读 */
.password-form {
    max-width: 320px;
}

.actions {
    display: flex;
    gap: 8px;
}
</style>
