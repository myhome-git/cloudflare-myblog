<template>
    <a-card class="recent-card" :bordered="true">
        <template #title>
            <span class="card-title">
                <FileTextOutlined class="card-title-icon" />
                最近文章
            </span>
        </template>
        <template #extra>
            <a class="card-more" @click="handleMore">
                查看更多
            </a>
        </template>

        <a-table
            :data-source="blogs"
            :columns="columns"
            :pagination="false"
            size="small"
            :loading="loading"
            row-key="id"
            :show-header="false"
            :custom-row="customRow"
        >
            <template #bodyCell="{ column, record, index }">
                <template v-if="column.key === 'title'">
                    <div class="blog-item">
                        <span class="blog-index">{{ String(index + 1).padStart(2, '0') }}</span>
                        <a class="blog-title" @click="handleOpen(record)">{{ record.title }}</a>
                        <span class="blog-time">{{ record.create_time }}</span>
                    </div>
                </template>
            </template>
            <template #emptyText>
                <a-empty :image="false" description="暂无文章数据" />
            </template>
        </a-table>
    </a-card>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { FileTextOutlined } from '@ant-design/icons-vue'

defineProps({
    // 文章列表数据（标题已在父层解码）
    blogs: {
        type: Array,
        default: () => []
    },
    loading: {
        type: Boolean,
        default: false
    }
})

const router = useRouter()

const columns = [
    { title: '标题', dataIndex: 'title', key: 'title' }
]

function customRow() {
    return {
        class: 'blog-table-row'
    }
}

/** 打开前台文章详情（与文章管理页的标题跳转保持一致） */
function handleOpen(record) {
    if (record?.id) {
        window.open(`/app/blog?id=${record.id}`, '_blank')
    }
}

/** 查看更多：跳到文章管理 */
function handleMore() {
    router.push('/admin/blogs')
}
</script>

<style scoped>
.card-title {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
    font-weight: 600;
}

.card-title-icon {
    color: var(--app-primary, #0d9488);
}

.card-more {
    font-size: 13px;
}

.blog-item {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
}

.blog-index {
    font-size: 12px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.25));
    font-variant-numeric: tabular-nums;
    flex-shrink: 0;
    min-width: 20px;
}

.blog-title {
    font-size: 14px;
    color: var(--app-text, rgba(0, 0, 0, 0.88));
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: color 0.3s;
    min-width: 0;
    flex: 1;
}

.blog-title:hover {
    color: var(--app-primary, #0d9488);
}

.blog-time {
    flex-shrink: 0;
    font-size: 12px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    font-variant-numeric: tabular-nums;
}
</style>