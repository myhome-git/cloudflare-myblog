<template>
    <div class="confirm-delete-text">
        您确认要删除
        <span class="confirm-delete-count">{{ props.data.length }}</span>
        条数据吗？删除后不可恢复！
    </div>
</template>
<script lang="ts" setup>
// @ts-ignore
import { initModal } from '@/hooks/useModal'

// 接收父层传递对象
const props = defineProps({
    data: {
        type: Array,
        default: () => ([])
    }
})

initModal({
    confirmDisabled() {
        return false
    },
    confirm() {
        return Promise.resolve(true)
    }
})
</script>
<style scoped>
.confirm-delete-text {
    text-align: left;
    line-height: 1.7;
}

.confirm-delete-count {
    color: #f56c6c;
    font-size: 18px;
    font-weight: 600;
    margin: 0 2px;
}
</style>