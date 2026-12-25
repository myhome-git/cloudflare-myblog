<template>
    <el-card class="recent-card">
        <template #header>
            <div class="card-header">
                <span class="card-title">
                    <el-icon class="card-title-icon"><Document /></el-icon>
                    最近文章
                </span>
                <a class="card-more" @click="handleMore">
                    查看更多
                </a>
            </div>
        </template>

        <div v-loading="loading" class="recent-body">
            <template v-if="blogs.length > 0">
                <div
                    v-for="(item, index) in blogs"
                    :key="item.id || index"
                    class="blog-item"
                    @click="handleOpen(item)"
                >
                    <span class="blog-index">{{ String(index + 1).padStart(2, '0') }}</span>
                    <a class="blog-title">{{ item.title }}</a>
                    <span class="blog-time">{{ item.create_time }}</span>
                </div>
            </template>
            <el-empty v-else-if="!loading" description="暂无文章数据" :image-size="60" />
        </div>
    </el-card>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { Document } from '@element-plus/icons-vue'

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
.card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.card-title {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
    font-weight: 600;
    color: var(--app-text, rgba(0, 0, 0, 0.88));
}

.card-title-icon {
    color: var(--app-primary, #0d9488);
    width: 20px;
    height: 20px;
    font-size: 20px;
}

.card-more {
    font-size: 13px;
    color: var(--app-primary, #0d9488);
    cursor: pointer;
}

.recent-body {
    min-height: 80px;
}

.blog-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 4px;
    border-bottom: 1px solid var(--app-border, #f0f0f0);
    cursor: pointer;
    min-width: 0;
}

.blog-item:last-child {
    border-bottom: none;
}

.blog-item:hover .blog-title {
    color: var(--app-primary, #0d9488);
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

.blog-time {
    flex-shrink: 0;
    font-size: 12px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    font-variant-numeric: tabular-nums;
}
</style>
