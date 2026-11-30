<template>
    <div class="pay-event-view">
        <p class="pay-event-view__tip">
            渠道：{{ data.channel || '-' }} · 结果：{{ data.result || '-' }}
        </p>
        <a-textarea :value="data.raw || '（无报文）'" :rows="16" readonly />
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { initModal } from '@/hooks/useModal'

const props = defineProps({
    data: {
        type: Object,
        default: () => ({})
    }
})

const data = computed(() => props.data || {})

initModal({
    confirmDisabled() {
        return true
    },
    confirm() {
        return Promise.resolve()
    }
})
</script>

<style scoped>
.pay-event-view__tip {
    margin: 0 0 10px;
    color: #666;
    font-size: 13px;
}
</style>