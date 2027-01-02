<template>
    <el-form
        ref="formRef"
        :model="formData"
        :rules="rules"
        label-width="110px"
        class="node-form"
    >
        <el-form-item label="节点名称" prop="name">
            <el-input v-model="formData.name" placeholder="如：主存储节点" maxlength="100" />
        </el-form-item>
        <el-form-item label="账户 ID" prop="account_id">
            <el-input v-model="formData.account_id" placeholder="Cloudflare Account ID" />
        </el-form-item>
        <el-form-item label="Access Key ID" prop="access_key_id">
            <el-input v-model="formData.access_key_id" placeholder="R2 API 令牌的 Access Key ID" />
        </el-form-item>
        <el-form-item label="Secret Key" prop="secret_access_key">
            <el-input
                v-model="formData.secret_access_key"
                type="password"
                show-password
                :placeholder="isEdit && hasSecret ? '留空表示不修改' : 'R2 API 令牌的 Secret Access Key'"
            />
        </el-form-item>
        <el-form-item label="存储桶" prop="bucket_name">
            <el-input v-model="formData.bucket_name" placeholder="R2 存储桶名称" />
        </el-form-item>
        <el-form-item label="公开访问域名">
            <el-input v-model="formData.base_url" placeholder="如 https://files.example.com（不带结尾斜杠）" />
        </el-form-item>
        <el-form-item label="容量上限">
            <div class="disk-size-field">
                <el-input
                    v-model="formData.disk_size"
                    placeholder="字节数，0 表示不限容量"
                    @input="onDiskSizeInput"
                />
                <span class="field-tip">{{ diskSizeText }}</span>
            </div>
        </el-form-item>
        <el-form-item label="允许备份">
            <el-switch v-model="formData.allow_backup" />
        </el-form-item>
        <el-form-item label="设置为默认">
            <el-switch v-model="formData.is_default" />
        </el-form-item>
        <el-form-item label="排序">
            <el-input-number
                v-model="formData.sort"
                :min="0"
                :max="99999"
                controls-position="right"
            />
        </el-form-item>
        <el-form-item label="状态">
            <el-radio-group v-model="formData.status">
                <el-radio :value="1">启用</el-radio>
                <el-radio :value="0">停用</el-radio>
            </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
            <el-input
                v-model="formData.remark"
                type="textarea"
                :rows="2"
                placeholder="备注（可选）"
            />
        </el-form-item>
    </el-form>
</template>

<script setup>
import { reactive, ref, computed } from 'vue'
import api from '../api'
import { initModal } from '@/hooks/useModal'
import { formatCapacity } from '@/hooks/useUploadFile'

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
const isEdit = computed(() => props.status === 'edit')
const hasSecret = Boolean(props.data.has_secret || props.data.secret_access_key)

const formData = reactive({
    id: props.data.id,
    name: props.data.name || '',
    account_id: props.data.account_id || '',
    access_key_id: props.data.access_key_id || '',
    secret_access_key: props.data.secret_access_key || '',
    bucket_name: props.data.bucket_name || '',
    base_url: props.data.base_url || '',
    disk_size: String(Math.round(Number(props.data.disk_size) || 0)),
    allow_backup: Number(props.data.allow_backup) === 1,
    is_default: Number(props.data.is_default) === 1,
    sort: Number(props.data.sort) || 0,
    status: props.data.status === undefined ? 1 : Number(props.data.status),
    remark: props.data.remark || ''
})

const rules = {
    name: [{ required: true, message: '请输入节点名称', trigger: 'blur' }]
}

/** 容量只允许输入数字（字节数） */
function onDiskSizeInput(value) {
    formData.disk_size = String(value).replace(/\D/g, '')
}

/** 右侧容量提示：按十进制自适应 B / KB / MB / GB（保留 2 位小数）；0 表示不限容量 */
const diskSizeText = computed(() => {
    const bytes = Number(formData.disk_size) || 0
    if (bytes <= 0) { return '不限容量' }
    return `转换后为：${formatCapacity(bytes)}`
})

initModal({
    confirmDisabled() {
        return false
    },
    confirm() {
        const method = props.status === 'add' ? 'post' : 'put'
        return formRef.value.validate().then(() => {
            const payload = {
                id: formData.id,
                name: formData.name,
                account_id: formData.account_id,
                access_key_id: formData.access_key_id,
                secret_access_key: formData.secret_access_key,
                bucket_name: formData.bucket_name,
                base_url: formData.base_url,
                disk_size: Math.round(Number(formData.disk_size) || 0),
                allow_backup: formData.allow_backup ? 1 : 0,
                is_default: formData.is_default ? 1 : 0,
                sort: formData.sort,
                status: formData.status,
                remark: formData.remark
            }
            return api[method](payload)
        })
    }
})
</script>

<style scoped>
.node-form {
    padding: 8px 12px 0 0;
}

.disk-size-field {
    display: flex;
    align-items: center;
    width: 100%;
}

.disk-size-field .el-input {
    width: 220px;
    flex: none;
}

.field-tip {
    margin-left: 10px;
    font-size: 12px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
}
</style>
