<template>
    <div class="move-modal">
        <div class="move-label">
            目标文件夹
        </div>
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
        <div class="move-tip">
            被移动文件夹自身及其子文件夹不可选；「全部文件」即根目录
        </div>
    </div>
</template>
<script setup>
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../api'
import { initModal } from '@/hooks/useModal'

/**
 * 移动文件/文件夹到指定文件夹（支持多选）
 *
 * folders 为全部文件夹（扁平数组），这里按 parent_id 组装成树，
 * 根节点固定为 id=0 的「全部文件」；被移动文件夹自身及其子孙目录不可选。
 */
const props = defineProps({
    rows: {
        type: Array,
        default: () => []
    },
    folders: {
        type: Array,
        default: () => []
    }
})

const targetId = ref(null)

const treeProps = {
    label: 'label',
    children: 'children',
    disabled: 'disabled'
}

/** 被移动文件夹自身及其所有子孙文件夹 id（不可作为目标） */
const blockedIds = computed(() => {
    const ids = new Set()
    const childrenMap = new Map()
    props.folders.forEach((item) => {
        const parentId = Number(item.parent_id) || 0
        if (!childrenMap.has(parentId)) {
            childrenMap.set(parentId, [])
        }
        childrenMap.get(parentId).push(Number(item.id))
    })
    const stack = props.rows.filter((row) => row.isFolder).map((row) => Number(row.id))
    while (stack.length > 0) {
        const id = stack.pop()
        if (ids.has(id)) {
            continue
        }
        ids.add(id)
        const childIds = childrenMap.get(id) || []
        childIds.forEach((childId) => stack.push(childId))
    }
    return ids
})

const treeData = computed(() => {
    const blocked = blockedIds.value
    const nodes = props.folders.map((item) => ({
        id: Number(item.id),
        label: item.name || '未命名文件夹',
        disabled: blocked.has(Number(item.id)),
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
            disabled: false,
            children: roots
        }
    ]
})

/** 取行当前所在文件夹 id：文件夹看 parent_id，文件看 folder_id */
function getRowFolderId(row) {
    return row.isFolder ? (Number(row.parent_id) || 0) : (Number(row.folder_id) || 0)
}

initModal({
    confirmDisabled() {
        return false
    },
    confirm() {
        if (targetId.value === null || targetId.value === undefined) {
            ElMessage.warning('请选择目标文件夹')
            return Promise.reject(new Error('请选择目标文件夹'))
        }
        const target = Number(targetId.value)
        if (blockedIds.value.has(target)) {
            ElMessage.warning('不能移动到自身或其子文件夹')
            return Promise.reject(new Error('不能移动到自身或其子文件夹'))
        }
        const pendingRows = props.rows.filter((row) => getRowFolderId(row) !== target)
        if (pendingRows.length === 0) {
            ElMessage.warning('已全部在所选文件夹中')
            return Promise.reject(new Error('已全部在所选文件夹中'))
        }
        const folderRows = pendingRows.filter((row) => row.isFolder)
        const fileRows = pendingRows.filter((row) => !row.isFolder)
        return folderRows.reduce((promise, row) => {
            return promise.then(() => api.folderMove({ id: row.id, parent_id: target }))
        }, Promise.resolve()).then(() => {
            return fileRows.reduce((promise, row) => {
                return promise.then(() => api.put({ id: row.id, folder_id: target }))
            }, Promise.resolve())
        })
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
