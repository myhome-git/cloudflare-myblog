<template>
    <div class="welcome">
        <!-- 欢迎横幅 -->
        <section class="hero">
            <div class="hero-main">
                <h1 class="hero-title">
                    记录思考，分享所见
                </h1>
                <p class="hero-desc">
                    这里收纳了技术笔记、日常随想与值得一读的链接。挑一篇感兴趣的文章，慢慢看。
                </p>
                <div class="hero-actions">
                    <el-button type="primary" :icon="Document" @click="goBlogs">
                        浏览全部文章
                    </el-button>
                    <el-button :icon="Link" @click="goLink">
                        友情链接
                    </el-button>
                </div>
            </div>
            <div class="hero-stats">
                <div class="stat">
                    <span class="stat-num">{{ total }}</span>
                    <span class="stat-label">篇文章</span>
                </div>
                <div class="stat">
                    <span class="stat-num">{{ classes.length }}</span>
                    <span class="stat-label">个分类</span>
                </div>
            </div>
        </section>

        <!-- 分类 -->
        <section class="section">
            <div class="class-box">
                <span class="class-label">
                    <el-icon><Grid /></el-icon>
                    分类
                </span>
                <div v-if="classes.length" class="chip-list">
                    <a
                        v-for="item in classes"
                        :key="item.id"
                        :href="classHref(item.id)"
                        class="chip"
                    >
                        {{ item.name }}
                    </a>
                </div>
                <span v-else class="class-empty">
                    暂无分类
                </span>
            </div>
        </section>

        <!-- 最新文章 -->
        <section class="section">
            <c-card-shell class="section-head-shell" padding="none">
                <div class="section-head">
                    <h2 class="section-title">
                        <el-icon><Document /></el-icon>
                        最新文章
                    </h2>
                    <a :href="pageHref('/app/blogs')" class="section-more">
                        查看更多 →
                    </a>
                </div>
            </c-card-shell>

            <div v-loading="loading" class="article-grid">
                <article v-for="item in articles" :key="item.id" class="article-card">
                    <a :href="blogHref(item.id)" class="article-title">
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
                    <p class="article-excerpt">
                        {{ item.jianshu || '暂无摘要' }}
                    </p>
                    <div class="article-meta">
                        <el-tag v-if="item.className" size="small" effect="plain">
                            {{ item.className }}
                        </el-tag>
                        <span class="meta-time">{{ item.create_time }}</span>
                    </div>
                </article>
            </div>

            <el-empty v-if="!loading && articles.length === 0" description="还没有文章，敬请期待" />
        </section>
    </div>
</template>

<script lang="ts" setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Document, Link, Grid } from '@element-plus/icons-vue'
import api from '../api'
import { handleDecodemultiple } from '@/utils/utils'

const router = useRouter()
const loading = ref(false)
const articles = ref<any[]>([])
const total = ref(0)
const classes = ref<any[]>([])

function isTop(item: any) {
    return item?.readTop === true || item?.readTop === 'true' || item?.readTop === 1 || item?.readTop === '1'
}

/** 文章链接用原生 a 标签整页跳转，避免 SPA 跳转保留上一页滚动位置 */
function blogHref(id: any) {
    return router.resolve({ path: '/app/blog', query: { id: String(id) } }).href
}

/** 页面链接同样走整页跳转 */
function pageHref(path: string) {
    return router.resolve(path).href
}

/** 分类标签跳到文章列表对应分类 */
function classHref(id: any) {
    return router.resolve({ path: '/app/blogs', query: { classId: String(id), index: '1' } }).href
}

function decodeArticles(rows: any[]) {
    return (rows || []).map((item) => {
        try {
            return handleDecodemultiple({ ...item }, item.key, ['title', 'jianshu'])
        } catch {
            return item
        }
    })
}

async function loadArticles() {
    loading.value = true
    try {
        const res: any = await api.list({ index: 1, size: 6 }, { _isShowMessage: false })
        articles.value = decodeArticles(res?.result)
        total.value = res?.page?.total || 0
    } catch {
        articles.value = []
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

function goBlogs() {
    location.href = pageHref('/app/blogs')
}

function goLink() {
    location.href = pageHref('/app/link')
}

onMounted(() => {
    loadArticles()
    loadClasses()
})
</script>

<style scoped>
.welcome {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.hero {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    padding: 28px;
    border-radius: var(--app-radius);
    border: 1px solid var(--app-border);
    background: linear-gradient(135deg, var(--app-active), var(--app-surface) 65%);
}

.hero-title {
    margin: 0 0 10px;
    font-size: 28px;
    line-height: 1.3;
    color: var(--app-text);
}

.hero-desc {
    margin: 0 0 18px;
    max-width: 520px;
    font-size: 14px;
    line-height: 1.8;
    color: var(--app-text-dim);
}

.hero-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.hero-stats {
    display: flex;
    gap: 20px;
    flex-shrink: 0;
}

.stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 12px 16px;
    border-radius: var(--app-radius);
    background: var(--app-surface);
    border: 1px solid var(--app-border);
    min-width: 84px;
}

.stat-num {
    font-size: 24px;
    font-weight: 700;
    color: var(--app-text);
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
}

.stat-label {
    font-size: 12px;
    color: var(--app-text-dim);
}

.section-head-shell {
    flex: none;
    margin-bottom: 12px;
}

.section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
}

.section-title {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    font-size: 17px;
    color: var(--app-text);
}

.section-title .el-icon {
    color: var(--app-primary);
}

.section-more {
    font-size: 13px;
    color: var(--app-primary);
    text-decoration: none;
}

.section-more:hover {
    text-decoration: underline;
}

.class-box {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px 14px;
    padding: 12px 16px;
    border-radius: var(--app-radius);
    border: 1px solid var(--app-border);
    background: var(--app-surface);
}

.class-label {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 17px;
    font-weight: 600;
    color: var(--app-text);
}

.class-label .el-icon {
    color: var(--app-primary);
}

.chip-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    min-width: 0;
}

.chip {
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--app-hover);
    color: var(--app-text-dim);
    font-size: 12px;
    text-decoration: none;
    transition: all 0.2s;
}

.chip:hover {
    background: var(--app-active);
    color: var(--app-primary);
}

.class-empty {
    font-size: 13px;
    color: var(--app-text-dim);
}

.article-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
    min-height: 120px;
}

.article-card {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px;
    border-radius: var(--app-radius);
    border: 1px solid var(--app-border);
    background: var(--app-surface);
    transition: all 0.2s;
}

.article-card:hover {
    border-color: var(--app-primary);
    box-shadow: 0 4px 14px var(--app-shadow);
    transform: translateY(-2px);
}

.article-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
    font-weight: 600;
    color: var(--app-text);
    text-decoration: none;
    line-height: 1.5;
    min-width: 0;
}

.article-title span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.article-title:hover {
    color: var(--app-primary);
    text-decoration: underline;
}

.article-excerpt {
    margin: 0;
    font-size: 13px;
    line-height: 1.7;
    color: var(--app-text-dim);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.article-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: auto;
}

.meta-time {
    margin-left: auto;
    font-size: 12px;
    color: var(--app-text-dim);
    font-variant-numeric: tabular-nums;
}

@media (max-width: 767px) {
    .hero {
        flex-direction: column;
        align-items: flex-start;
        padding: 20px;
    }

    .hero-title {
        font-size: 22px;
    }

    .article-grid {
        grid-template-columns: minmax(0, 1fr);
    }
}
</style>
