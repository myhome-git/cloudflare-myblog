<template>
    <div class="move-modal">
        <div class="move-label">目标文件夹</div>
        <el-tree-select
            v-model="targetId"
            :data="treeData"
            :props="treeProps"
            node-key="id"
            check-strictly
            :render-after-expand="false"
            default-expand-all
            placeholder="请选择目标文件夹"
            style="width: 100%"
        />
        <div class="move-tip">当前所在文件夹不可选；「全部文件」即根目录</div>
    </div>
</template>
<script setup>
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../api'
import { initModal } from '@/hooks/useModal'

/**
 * 移动文件到指定文件夹
 *
 * folders 为全部文件夹（扁平数组），这里按 parent_id 组装成树，
 * 根节点固定为 id=0 的「全部文件」。
 */
const props = defineProps({
    data: {
        type: Object,
        default: () => ({})
    },
    folders: {
        type: Array,
        default: () => []
    },
    currentFolderId: {
        type: Number,
        default: 0
    }
})

const targetId = ref(null)

const treeProps = {
    label: 'label',
    children: 'children',
    disabled: 'disabled'
}

const treeData = computed(() => {
    const nodes = props.folders.map((item) => ({
        id: Number(item.id),
        label: item.name || '未命名文件夹',
        disabled: Number(item.id) === props.currentFolderId,
        children: []
    }))
    const nodeMap = new Map(nodes.map((node) => [node.id, node]))
    const roots = []

    props.folders.forEach((item, index) => {
        const node = nodes[index]
        const parentId = Number(item.parent_id) || 0
        const parent = nodeMap.get(parentId)
        if (parentId === 0 || !parent) {
            roots.push(node)
        } else {
            parent.children.push(node)
        }
    })

    return [
        {
            id: 0,
            label: '全部文件',
            disabled: props.currentFolderId === 0,
            children: roots
        }
    ]
})

initModal({
    confirmDisabled() {
        return false
    },
    confirm() {
        if (targetId.value === null || targetId.value === undefined) {
            ElMessage.warning('请选择目标文件夹')
            return Promise.reject(new Error('请选择目标文件夹'))
        }
        if (Number(targetId.value) === props.currentFolderId) {
            ElMessage.warning('文件已在所选文件夹中')
            return Promise.reject(new Error('文件已在所选文件夹中'))
        }
        return api.put({ id: props.data.id, folder_id: targetId.value })
    }
})
</script>
<style scoped>
.move-modal {
    padding: 4px 0;
}

.move-label {
    margin-bottom: 8px;
    font-size: 13px;
    color: var(--app-text-dim, #6b7280);
}

.move-tip {
    margin-top: 8px;
    font-size: 12px;
    color: var(--app-text-dim, #9ca3af);
}
</style>
