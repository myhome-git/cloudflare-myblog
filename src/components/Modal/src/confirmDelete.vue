<template>
    <div>
        <div style="text-align: left;padding:10px 15px;margin-bottom:15px;">
            您确认要删除 
            <span style="color:red;font-size:18px;">{{ props.data.length }}</span>
            条数据吗？删除后不可恢复！
        </div>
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