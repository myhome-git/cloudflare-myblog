<template>
    <div class="blog-detail">
        <c-card-shell class="detail-toolbar" padding="none">
            <div class="detail-toolbar-inner">
                <el-button text :icon="ArrowLeft" @click="goBack">
                    返回列表
                </el-button>
            </div>
        </c-card-shell>

        <el-card v-if="article" class="detail-card">
            <div class="detail-head">
                <h1 class="detail-title">
                    {{ article.title }}
                </h1>
                <div class="detail-meta">
                    <el-tag v-if="article.className" size="small" effect="plain">
                        {{ article.className }}
                    </el-tag>
                    <span v-if="article.tags" class="meta-tags">{{ article.tags }}</span>
                    <span class="meta-item">
                        <el-icon><Clock /></el-icon>
                        {{ article.create_time }}
                    </span>
                    <span class="meta-item">
                        <el-icon><View /></el-icon>
                        {{ article.readCount || 0 }}
                    </span>
                </div>
            </div>

            <div class="detail-content">
                <c-markdown
                    type="view"
                    :value="article.content || ''"
                    no-scroll
                    catalog
                    catalog-fixed
                    :scroll-element="'.front-main'"
                />
            </div>
        </el-card>

        <el-card v-else-if="!loading" class="detail-card">
            <el-empty description="没有找到这篇文章，可能已被删除或链接有误">
                <el-button type="primary" @click="goBack">
                    返回文章列表
                </el-button>
            </el-empty>
        </el-card>

        <div v-else v-loading="true" class="detail-loading"></div>
    </div>
</template>

<script lang="ts" setup>
import { ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Clock, View } from '@element-plus/icons-vue'
import api from '../api'
import { handleDecodemultiple } from '@/utils/utils'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const article = ref<any>(null)

function currentId() {
    const value = route.query.id
    return typeof value === 'string' ? value : ''
}

async function loadDetail() {
    const id = currentId()
    if (!id) {
        article.value = null
        return
    }
    loading.value = true
    try {
        const res: any = await api.detail({ id }, { _isShowMessage: false })
        const rows = res?.result || []
        const row = rows[0] || null
        if (row) {
            try {
                handleDecodemultiple(row, row.key, ['title', 'content'])
            } catch {
                // 解码失败时保留原文展示
            }
        }
        article.value = row
    } catch {
        article.value = null
    } finally {
        loading.value = false
    }
}

function goBack() {
    location.href = router.resolve('/app/blogs').href
}

// 从侧栏热门文章点进来只改 query.id，不会重建组件，需要监听后重新拉取
watch(() => route.query.id, (value, oldValue) => {
    if (value !== oldValue) {
        loadDetail()
    }
})

onMounted(loadDetail)
</script>

<style scoped>
.blog-detail {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.detail-toolbar {
    /* 放在自适应高度的列布局里，避免 CardShell 默认 flex:1 被压扁 */
    flex: none;
}

.detail-toolbar-inner {
    display: flex;
    align-items: center;
    padding: 8px 12px;
}

.detail-card :deep(.el-card__body) {
    padding: 20px 24px;
}

.detail-head {
    padding-bottom: 14px;
    border-bottom: 1px solid var(--app-border);
}

.detail-title {
    margin: 0 0 10px;
    font-size: 24px;
    line-height: 1.4;
    color: var(--app-text);
    word-break: break-word;
}

.detail-meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    font-size: 12px;
    color: var(--app-text-dim);
}

.meta-tags {
    padding: 1px 8px;
    border-radius: var(--app-radius-sm);
    background: var(--app-hover);
}

.meta-item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-variant-numeric: tabular-nums;
}

.detail-content {
    padding-top: 12px;
}

.detail-loading {
    min-height: 240px;
}

@media (max-width: 767px) {
    .detail-card :deep(.el-card__body) {
        padding: 14px;
    }

    .detail-title {
        font-size: 20px;
    }
}
</style>
