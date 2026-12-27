<template>
    <div class="folder-bar">
        <el-button size="small" :disabled="!folderId" @click="emit('navigate', parentId)">返回上级</el-button>
        <el-breadcrumb separator="/">
            <el-breadcrumb-item>
                <span class="folder-link" @click="emit('navigate', 0)">全部文件</span>
            </el-breadcrumb-item>
            <el-breadcrumb-item v-for="item in path" :key="item.id">
                <span class="folder-link" @click="emit('navigate', item.id)">{{ item.name || '未命名文件夹' }}</span>
            </el-breadcrumb-item>
        </el-breadcrumb>
        <el-tag
            v-if="searching"
            size="small"
            type="warning"
            effect="plain"
        >
            全局搜索结果，清空搜索回到当前文件夹
        </el-tag>
    </div>
</template>
<script setup>
import { computed } from 'vue'

/**
 * 文件夹导航条：返回上级 + 面包屑
 *
 * 搜索状态下由外层展示提示；点击任意层级会清空搜索并进入该文件夹。
 */
const props = defineProps({
    folderId: {
        type: Number,
        default: 0
    },
    folders: {
        type: Array,
        default: () => []
    },
    searching: {
        type: Boolean,
        default: false
    }
})

const emit = defineEmits(['navigate'])

/** 当前文件夹的父级 id（根目录或找不到父级时为 0） */
const parentId = computed(() => {
    if (!props.folderId) {
        return 0
    }
    const current = props.folders.find((item) => Number(item.id) === props.folderId)
    return current ? (Number(current.parent_id) || 0) : 0
})

/** 从根目录到当前文件夹的路径（按层级顺序） */
const path = computed(() => {
    const map = new Map(props.folders.map((item) => [Number(item.id), item]))
    const list = []
    const visited = new Set()
    let current = map.get(props.folderId)

    while (current && !visited.has(Number(current.id))) {
        visited.add(Number(current.id))
        list.unshift(current)
        const nextId = Number(current.parent_id) || 0
        current = nextId ? map.get(nextId) : null
    }

    return list
})
</script>
<style scoped>
.folder-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
}

.folder-link {
    cursor: pointer;
    color: var(--el-color-primary);
    font-size: 13px;
}

.folder-link:hover {
    opacity: 0.8;
}
</style>
