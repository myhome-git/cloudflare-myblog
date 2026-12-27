<template>
    <div class="side-stack">
        <!-- 分类：文章列表页已有顶部分类筛选，避免重复展示 -->
        <el-card v-if="showCategory" class="side-card">
            <template #header>
                <span class="side-title">
                    <el-icon><Grid /></el-icon>
                    分类
                </span>
            </template>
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
            <div v-else class="side-empty">
                暂无分类
            </div>
        </el-card>

        <!-- 热门文章 -->
        <el-card class="side-card">
            <template #header>
                <span class="side-title">
                    <el-icon><TrendCharts /></el-icon>
                    热门文章
                </span>
            </template>
            <ol v-if="hotList.length" class="hot-list">
                <li v-for="(item, index) in hotList" :key="item.id" class="hot-item">
                    <el-tag
                        class="hot-rank"
                        size="small"
                        :type="rankTagType(index)"
                        effect="light"
                        disable-transitions
                    >
                        {{ index + 1 }}
                    </el-tag>
                    <a :href="blogHref(item.id)" class="hot-title">
                        {{ item.title }}
                    </a>
                </li>
            </ol>
            <div v-else class="side-empty">
                暂无热门文章
            </div>
        </el-card>

        <!-- 友情链接 -->
        <el-card class="side-card">
            <template #header>
                <span class="side-title">
                    <el-icon><Link /></el-icon>
                    友情链接
                </span>
            </template>
            <div v-if="linkList.length" class="link-list">
                <a
                    v-for="item in linkList"
                    :key="item.id"
                    class="link-item"
                    :href="item.link_url"
                    :target="item.target || '_blank'"
                    rel="noopener noreferrer"
                >
                    {{ item.name }}
                </a>
            </div>
            <div v-else class="side-empty">
                暂无友链
            </div>
            <a :href="pageHref('/app/link')" class="side-more">
                查看全部友链 →
            </a>
        </el-card>
    </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Grid, TrendCharts, Link } from '@element-plus/icons-vue'
import api from '../api'
import { handleDecodemultiple } from '@/utils/utils'

const route = useRoute()
const router = useRouter()
// 文章列表页自带分类筛选，右侧分类卡片隐藏
const showCategory = computed(() => route.path.replace(/\/+$/, '') !== '/app/blogs')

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

/** 热门文章前三名用彩色标签区分，其余保持灰色 */
function rankTagType(index: number) {
    if (index === 0) { return 'danger' }
    if (index === 1) { return 'warning' }
    if (index === 2) { return 'success' }
    return 'info'
}

const classes = ref<any[]>([])
const hotList = ref<any[]>([])
const linkList = ref<any[]>([])

function decodeRows(rows: any[], fields: string[]) {
    return (rows || []).map((item) => {
        try {
            return handleDecodemultiple({ ...item }, item.key, fields)
        } catch {
            return item
        }
    })
}

async function loadClasses() {
    try {
        const res: any = await api.classes({ pageSize: 100, pageIndex: 1 }, { _isShowMessage: false })
        classes.value = res?.result || []
    } catch {
        classes.value = []
    }
}

async function loadHot() {
    try {
        const res: any = await api.hot({ pageSize: 8, pageIndex: 1 }, { _isShowMessage: false })
        hotList.value = decodeRows(res?.result, ['title'])
    } catch {
        hotList.value = []
    }
}

async function loadLinks() {
    try {
        const res: any = await api.links({ pageSize: 10, pageIndex: 1 }, { _isShowMessage: false })
        linkList.value = res?.result || []
    } catch {
        linkList.value = []
    }
}

onMounted(() => {
    loadClasses()
    loadHot()
    loadLinks()
})
</script>

<style scoped>
.side-stack {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.side-card :deep(.el-card__header) {
    padding: 12px 16px;
}

.side-card :deep(.el-card__body) {
    padding: 12px 16px;
}

.side-title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
    font-weight: 600;
    color: var(--app-text);
}

.side-title .el-icon {
    color: var(--app-text-dim);
}

.side-empty {
    font-size: 13px;
    color: var(--app-text-dim);
    padding: 6px 0;
}

.chip-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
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

.hot-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.hot-item {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
}

.hot-rank {
    flex: none;
    min-width: 20px;
    justify-content: center;
    padding: 0 5px;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
}

.hot-title {
    color: var(--app-text);
    font-size: 13px;
    line-height: 1.5;
    text-decoration: none;
    display: -webkit-box;
    -webkit-line-clamp: 1;
    line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;
    transition: color 0.2s;
}

.hot-title:hover {
    color: var(--app-primary);
}

.link-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.link-item {
    padding: 3px 10px;
    border: 1px solid var(--app-border);
    border-radius: var(--app-radius);
    color: var(--app-text-dim);
    font-size: 12px;
    text-decoration: none;
    transition: all 0.2s;
}

.link-item:hover {
    border-color: var(--app-primary);
    color: var(--app-primary);
}

.side-more {
    display: inline-block;
    margin-top: 10px;
    font-size: 12px;
    color: var(--app-primary);
    text-decoration: underline;
}
</style>
