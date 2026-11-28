<template>
    <a-row :gutter="16" class="stats-grid">
        <a-col
            v-for="item in items"
            :key="item.key"
            :xs="24"
            :sm="12"
            :md="6"
        >
            <a-card class="stat-card" hoverable @click="handleClick(item)">
                <a-statistic :title="item.label" :value="item.value">
                    <template #prefix>
                        <component :is="item.icon" class="stat-icon" :style="{ color: item.colorVar }" />
                    </template>
                </a-statistic>
            </a-card>
        </a-col>
    </a-row>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { FileTextOutlined, AppstoreOutlined, EditOutlined, LinkOutlined } from '@ant-design/icons-vue'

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
 * 配色：主卡用主色（青绿），其余三张用琥珀 / 紫 / 蓝，与主色形成区分。
 */
const items = computed(() => [
    {
        key: 'article',
        label: '文章总数',
        value: props.stats.articleCount || 0,
        icon: FileTextOutlined,
        colorVar: 'var(--app-primary)',
        path: '/admin/blogs'
    },
    {
        key: 'class',
        label: '分类总数',
        value: props.stats.classCount || 0,
        icon: AppstoreOutlined,
        colorVar: '#faad14',
        path: '/admin/blogClass'
    },
    {
        key: 'notepad',
        label: '日记总数',
        value: props.stats.notepadCount || 0,
        icon: EditOutlined,
        colorVar: '#722ed1',
        path: '/admin/notepad'
    },
    {
        key: 'link',
        label: '友链总数',
        value: props.stats.linkCount || 0,
        icon: LinkOutlined,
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
    margin-bottom: 16px;
}

.stat-card {
    cursor: pointer;
}

.stat-card :deep(.ant-card-body) {
    padding: 20px 24px;
}

.stat-icon {
    font-size: 20px;
    margin-right: 8px;
    vertical-align: middle;
}
</style>