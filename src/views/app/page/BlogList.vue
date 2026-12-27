<template>
    <div class="blog-list">
        <!-- 分类筛选 -->
        <c-card-shell class="filter-shell" padding="none">
            <div class="filter-bar">
                <button
                    class="filter-chip"
                    :class="{ 'is-active': !currentClassId }"
                    type="button"
                    @click="selectClass('')"
                >
                    全部
                </button>
                <button
                    v-for="item in classes"
                    :key="item.id"
                    class="filter-chip"
                    :class="{ 'is-active': String(item.id) === currentClassId }"
                    type="button"
                    @click="selectClass(String(item.id))"
                >
                    {{ item.name }}
                </button>
            </div>
        </c-card-shell>

        <!-- 搜索结果提示 -->
        <el-alert
            v-if="searchText"
            :title="searchAlertText"
            :type="pagination.total > 0 ? 'success' : 'warning'"
            show-icon
            :closable="false"
            class="search-alert"
        />

        <div v-loading="loading" class="list-body">
            <article v-for="item in list" :key="item.id" class="blog-card">
                <div class="blog-main">
                    <a
                        :href="blogHref(item.id)"
                        class="blog-title"
                    >
                        <el-tag
                            v-if="isTop(item)"
                            size="small"
                            type="danger"
                            effect="light"
                        >
                            置顶
                        </el-tag>
                        <span>{{ item.title }}</span>
                    </a>
                    <p class="blog-excerpt">
                        {{ item.jianshu || '暂无摘要' }}
                    </p>
                    <div class="blog-meta">
                        <el-tag v-if="item.className" size="small" effect="plain">
                            {{ item.className }}
                        </el-tag>
                        <span v-if="item.tags" class="meta-tags">
                            {{ item.tags }}
                        </span>
                        <span class="meta-time">{{ item.create_time }}</span>
                    </div>
                </div>
            </article>

            <el-empty
                v-if="!loading && list.length === 0"
                :description="searchText ? '没有找到相关文章，换个关键词试试' : '暂无文章'"
            />
        </div>

        <c-card-shell v-if="pagination.total > 0" class="pager-shell" padding="none">
            <div class="pager">
                <el-pagination
                    :current-page="pagination.index"
                    :page-size="pagination.size"
                    :page-sizes="[10, 20]"
                    :total="pagination.total"
                    layout="total, sizes, prev, pager, next, jumper"
                    @current-change="onPageChange"
                    @size-change="onSizeChange"
                />
            </div>
        </c-card-shell>
    </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../api'
import { handleDecodemultiple, isValidValue } from '@/utils/utils'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const list = ref<any[]>([])
const classes = ref<any[]>([])
const pagination = ref({ index: 1, size: 10, total: 0 })

const searchText = computed(() => {
    const value = route.query.searchText
    return typeof value === 'string' && isValidValue(value) ? value : ''
})

const currentClassId = computed(() => {
    const value = route.query.classId
    return typeof value === 'string' ? value : ''
})

const searchAlertText = computed(() => {
    if (pagination.value.total > 0) {
        return `找到了 ${pagination.value.total} 条与「${searchText.value}」相关的结果`
    }
    return `没有找到与「${searchText.value}」相关的结果`
})

function isTop(item: any) {
    return item?.readTop === true || item?.readTop === 'true' || item?.readTop === 1 || item?.readTop === '1'
}

/** 文章链接用原生 a 标签整页跳转，避免 SPA 跳转保留上一页滚动位置 */
function blogHref(id: any) {
    return router.resolve({ path: '/app/blog', query: { id: String(id) } }).href
}

function readQuery() {
    const index = Number(route.query.index)
    const size = Number(route.query.size)
    pagination.value.index = Number.isFinite(index) && index > 0 ? index : 1
    pagination.value.size = Number.isFinite(size) && size > 0 ? Math.min(20, size) : 10
}

async function loadList() {
    loading.value = true
    try {
        const params: Record<string, any> = {
            index: pagination.value.index,
            size: pagination.value.size
        }
        if (searchText.value) {
            params.searchText = searchText.value
        }
        if (currentClassId.value) {
            params.classId = currentClassId.value
        }
        const res: any = await api.list(params, { _isShowMessage: false })
        const rows = (res?.result || []).map((item: any) => {
            try {
                return handleDecodemultiple({ ...item }, item.key, ['title', 'jianshu'])
            } catch {
                return item
            }
        })
        list.value = rows
        pagination.value.total = res?.page?.total || 0

        // 当前页数据被删空时回退一页（避免停在空页上）
        if (rows.length === 0 && pagination.value.index > 1) {
            pushQuery({ index: String(pagination.value.index - 1) })
        }
    } catch {
        list.value = []
        pagination.value.total = 0
    } finally {
        loading.value = false
    }
}

async function loadClasses() {
    try {
        const res: any = await api.classes({ index: 1, size: 100 }, { _isShowMessage: false })
        classes.value = res?.result || []
    } catch {
        classes.value = []
    }
}

/** 合并写入 query（空值移除）；翻页/筛选走整页跳转，避免保留上一页滚动位置 */
function pushQuery(patch: Record<string, string>) {
    const next: Record<string, string> = {}
    Object.keys(route.query).forEach((key) => {
        const value = route.query[key]
        if (typeof value === 'string') {
            next[key] = value
        }
    })
    Object.assign(next, patch)
    Object.keys(next).forEach((key) => {
        if (!isValidValue(next[key])) {
            delete next[key]
        }
    })
    location.href = router.resolve({ path: '/app/blogs', query: next }).href
}

function onPageChange(page: number) {
    pushQuery({ index: String(page), size: String(pagination.value.size) })
}

function onSizeChange(size: number) {
    pushQuery({ index: '1', size: String(size) })
}

function selectClass(classId: string) {
    pushQuery({ classId, index: '1' })
}

// 路由 query 变化是唯一刷新入口：翻页、筛选、搜索、浏览器前进后退都走这里
watch(() => route.query, () => {
    readQuery()
    loadList()
}, { deep: true })

onMounted(() => {
    readQuery()
    loadClasses()
    loadList()
})
</script>

<style scoped>
.blog-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.filter-shell {
    flex: none;
}

.filter-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 10px 14px;
}

.filter-chip {
    padding: 4px 12px;
    border: 1px solid var(--app-border);
    border-radius: 999px;
    background: var(--app-surface);
    color: var(--app-text-dim);
    font-size: 13px;
    cursor: pointer;
    transition: all 0.2s;
    font-family: inherit;
}

.filter-chip:hover {
    border-color: var(--app-primary);
    color: var(--app-primary);
}

.filter-chip.is-active {
    border-color: var(--app-primary);
    background: var(--app-primary);
    color: #fff;
}

.search-alert {
    border-radius: var(--app-radius);
}

.list-body {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 120px;
}

.blog-card {
    padding: 16px;
    border: 1px solid var(--app-border);
    border-radius: var(--app-radius);
    background: var(--app-surface);
    transition: all 0.2s;
}

.blog-card:hover {
    border-color: var(--app-primary);
    box-shadow: 0 4px 14px var(--app-shadow);
}

.blog-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 600;
    color: var(--app-text);
    text-decoration: none;
    line-height: 1.5;
    min-width: 0;
}

.blog-title span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.blog-title:hover {
    color: var(--app-primary);
}

.blog-excerpt {
    margin: 8px 0 12px;
    font-size: 13px;
    line-height: 1.75;
    color: var(--app-text-dim);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.blog-meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
}

.meta-tags {
    font-size: 12px;
    color: var(--app-text-dim);
    padding: 1px 8px;
    border-radius: var(--app-radius-sm);
    background: var(--app-hover);
}

.meta-time {
    margin-left: auto;
    font-size: 12px;
    color: var(--app-text-dim);
    font-variant-numeric: tabular-nums;
}

.pager-shell {
    flex: none;
}

.pager {
    display: flex;
    justify-content: center;
    padding: 10px 14px;
}

.pager :deep(.el-pager li.is-active) {
    color: var(--app-text);
    font-weight: 600;
}
</style>
