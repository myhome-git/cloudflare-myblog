<template>
    <el-row class="stats-grid">
        <el-col
            v-for="item in items"
            :key="item.key"
            class="stats-item"
        >
            <el-card class="stat-card" shadow="always" @click="handleClick(item)">
                <el-statistic :title="item.label" :value="item.value">
                    <template #prefix>
                        <component :is="item.icon" class="stat-icon" :style="{ color: item.colorVar }" />
                    </template>
                </el-statistic>
            </el-card>
        </el-col>
    </el-row>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { Document, Grid, Edit, Link } from '@element-plus/icons-vue'

const props = defineProps({
    // 统计数据：{ articleCount, classCount, notepadCount, linkCount }
    stats: {
        type: Object,
        default: () => ({})
    }
})

const router = useRouter()

/**
 * 四张统计卡
 *
 * 对应博客后台的四个核心模块（文章 / 分类 / 日记 / 友链），
 * 与侧边栏菜单一一对应，点卡片直达列表页。
 */
const items = computed(() => [
    {
        key: 'article',
        label: '文章总数',
        value: props.stats.articleCount || 0,
        icon: Document,
        colorVar: 'var(--app-primary)',
        path: '/admin/blogs'
    },
    {
        key: 'class',
        label: '分类总数',
        value: props.stats.classCount || 0,
        icon: Grid,
        colorVar: '#faad14',
        path: '/admin/blogClass'
    },
    {
        key: 'notepad',
        label: '日记总数',
        value: props.stats.notepadCount || 0,
        icon: Edit,
        colorVar: '#722ed1',
        path: '/admin/notepad'
    },
    {
        key: 'link',
        label: '友链总数',
        value: props.stats.linkCount || 0,
        icon: Link,
        colorVar: '#1677ff',
        path: '/admin/link'
    }
])

function handleClick(item) {
    if (item?.path) {
        router.push(item.path)
    }
}
</script>

<style scoped>
.stats-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
    margin-bottom: 16px;
}

.stats-item {
    min-width: 0;
}

@media (max-width: 991.98px) {
    .stats-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (max-width: 767.98px) {
    .stats-grid {
        grid-template-columns: 1fr;
    }
}

.stat-card {
    cursor: pointer;
}

.stat-card :deep(.el-card__body) {
    padding: 20px 24px;
}

.stat-icon {
    font-size: 20px;
    margin-right: 8px;
    vertical-align: middle;
}
</style>
