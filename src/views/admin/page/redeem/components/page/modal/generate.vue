<template>
    <div>
        <c-form ref="formRef" :options="formOptions" :data="formData"></c-form>
        <a-button
            type="primary"
            :loading="loading"
            class="generate-btn"
            @click="handleGenerate"
        >
            生成
        </a-button>
        <div v-if="codes.length" class="generate-result">
            <p class="generate-result__tip">
                已生成 {{ codes.length }} 张，批次：{{ batchNo }}
            </p>
            <a-textarea :value="codesText" :rows="6" readonly />
            <a-button size="small" class="generate-result__copy" @click="copyCodes">复制全部</a-button>
        </div>
    </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import api from '../api'
import { initModal } from '@/hooks/useModal'
import useForm from '@/hooks/useForm'

const formRef = ref(null)
const { validate } = useForm({ ref: formRef })
const formData = reactive({
    count: '10',
    expireDays: '0',
    batchNo: ''
})
const loading = ref(false)
const codes = ref([])
const batchNo = ref('')

const codesText = computed(() => codes.value.join('\n'))

const formOptions = {
    items: [
        {
            label: () => '生成数量',
            prop: 'count',
            type: 'input',
            span: 12,
            options: {
                required: true,
                placeholder: '1~200'
            }
        },
        {
            label: () => '有效期（天）',
            prop: 'expireDays',
            type: 'input',
            span: 12,
            options: {
                placeholder: '0 表示永久有效'
            }
        },
        {
            label: () => '批次号',
            prop: 'batchNo',
            type: 'input',
            span: 24,
            options: {
                placeholder: '留空自动生成'
            }
        }
    ]
}

async function handleGenerate() {
    await validate().then(async() => {
        loading.value = true
        try {
            const res = await api.generate({
                count: Number(formData.count) || 0,
                expireDays: Number(formData.expireDays) || 0,
                batchNo: formData.batchNo
            })
            const result = res?.result || {}
            codes.value = result.codes || []
            batchNo.value = result.batch_no || ''
            message.success(`已生成 ${codes.value.length} 张兑换码`)
        } finally {
            loading.value = false
        }
    }).catch(() => {
        // 校验失败已由表单提示
    })
}

async function copyCodes() {
    if (!codes.value.length) {
        return
    }
    try {
        await navigator.clipboard.writeText(codesText.value)
        message.success('兑换码已复制')
    } catch {
        message.info('复制失败，请手动选择文本复制')
    }
}

initModal({
    confirmDisabled() {
        return false
    },
    confirm() {
        // 生成由弹窗内的「生成」按钮完成，确定只负责关闭
        return Promise.resolve()
    }
})
</script>

<style scoped>
.generate-btn {
    margin-top: 4px;
}

.generate-result {
    margin-top: 14px;
}

.generate-result__tip {
    margin: 0 0 8px;
    color: #666;
    font-size: 13px;
}

.generate-result__copy {
    margin-top: 8px;
}
</style>