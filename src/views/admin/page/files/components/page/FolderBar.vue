<template>
    <div class="folder-bar">
        <el-button
            link
            type="primary"
            size="small"
            class="folder-back"
            :disabled="!folderId"
            @click="emit('navigate', parentId)"
        >
            返回上一级
        </el-button>
        <el-divider direction="vertical" class="folder-divider" />
        <el-breadcrumb separator=">">
            <el-breadcrumb-item>
                <span
                    v-if="visiblePath.length"
                    class="folder-link"
                    @click="emit('navigate', 0)"
                >全部文件</span>
                <span
                    v-else
                    class="folder-current"
                >全部文件</span>
            </el-breadcrumb-item>
            <el-breadcrumb-item v-if="path.length > MAX_VISIBLE_DEPTH">
                <el-popover
                    v-model:visible="popoverVisible"
                    placement="bottom-start"
                    trigger="click"
                    width="auto"
                    :show-arrow="true"
                >
                    <template #reference>
                        <span class="folder-link">...</span>
                    </template>
                    <div class="folder-popover-path">
                        <template v-for="(item, index) in hiddenPath" :key="item.id">
                            <span v-if="index > 0" class="folder-separator">></span>
                            <span
                                class="folder-link"
                                @click="navigateFromPopover(item.id)"
                            >{{ item.name || '未命名文件夹' }}</span>
                        </template>
                    </div>
                </el-popover>
            </el-breadcrumb-item>
            <el-breadcrumb-item v-for="(item, index) in visiblePath" :key="item.id">
                <span
                    v-if="index < visiblePath.length - 1"
                    class="folder-link"
                    @click="emit('navigate', item.id)"
                >{{ item.name || '未命名文件夹' }}</span>
                <span
                    v-else
                    class="folder-current"
                >{{ item.name || '未命名文件夹' }}</span>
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
import { computed, ref } from 'vue'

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

/** 面包屑最多展示的目录层级数 */
const MAX_VISIBLE_DEPTH = 3

/** 完整路径弹层显隐 */
const popoverVisible = ref(false)

/** 仅展示最后 3 层路径 */
const visiblePath = computed(() => path.value.slice(-MAX_VISIBLE_DEPTH))

/** 被省略收起的上级路径 */
const hiddenPath = computed(() => {
    const hiddenCount = path.value.length - visiblePath.value.length
    return hiddenCount > 0 ? path.value.slice(0, hiddenCount) : []
})

/** 点击弹层中的目录：关闭弹层并跳转 */
function navigateFromPopover(id) {
    popoverVisible.value = false
    emit('navigate', id)
}
</script>
<style scoped>
.folder-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
}

.folder-back {
    padding: 0;
    height: auto;
    font-size: 13px;
    font-weight: normal;
}

.folder-back:not(.is-disabled):hover {
    color: #005cbb;
    text-decoration: underline;
}

.folder-divider {
    margin: 0;
    height: 14px;
}

.folder-link {
    cursor: pointer;
    color: var(--el-color-primary);
    font-size: 13px;
}

.folder-link:hover {
    color: #005cbb;
    text-decoration: underline;
}

.folder-current {
    color: var(--el-text-color-placeholder);
    font-size: 13px;
    cursor: default;
}

.folder-popover-path {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    row-gap: 6px;
    max-width: 420px;
    overflow-wrap: anywhere;
}

.folder-separator {
    margin: 0 6px;
    color: var(--el-text-color-placeholder);
    font-size: 13px;
}
</style>
