<template>
    <header class="front-header">
        <div class="header-inner">
            <a :href="navHref('/app/welcome')" class="brand">
                <span class="brand-mark">
                    <el-icon><Notebook /></el-icon>
                </span>
                <span class="brand-name">{{ systemName }}</span>
            </a>

            <nav class="nav">
                <a
                    v-for="item in navs"
                    :key="item.path"
                    :href="navHref(item.path)"
                    class="nav-item"
                    :class="{ 'is-active': isActive(item.path) }"
                >
                    <el-icon><component :is="item.icon" /></el-icon>
                    {{ item.label }}
                </a>
            </nav>

            <div class="header-actions">
                <el-input
                    v-model="keyword"
                    class="search-input"
                    placeholder="搜索文章标题"
                    clearable
                    :prefix-icon="Search"
                    @keyup.enter="onSearch"
                    @clear="onSearch"
                />
                <span class="action-divider" aria-hidden="true"></span>
                <div class="theme-setting">
                    <span class="theme-toggle" @click="toggle">
                        <el-icon>
                            <Sunny v-if="!isDark" />
                            <Moon v-else />
                        </el-icon>
                        <span class="theme-toggle-label">{{ isDark ? '深色模式' : '浅色模式' }}</span>
                    </span>
                    <el-dropdown trigger="click" placement="bottom-end" @command="onPickTheme">
                        <span class="theme-more" @click.stop>
                            <el-icon>
                                <More />
                            </el-icon>
                        </span>
                        <template #dropdown>
                            <el-dropdown-menu>
                                <el-dropdown-item command="light">
                                    <el-icon><Sunny /></el-icon>
                                    浅色模式
                                </el-dropdown-item>
                                <el-dropdown-item command="dark">
                                    <el-icon><Moon /></el-icon>
                                    深色模式
                                </el-dropdown-item>
                                <el-dropdown-item command="auto">
                                    <el-icon><Monitor /></el-icon>
                                    跟随系统
                                </el-dropdown-item>
                            </el-dropdown-menu>
                        </template>
                    </el-dropdown>
                </div>
                <el-tooltip content="进入后台" placement="bottom">
                    <el-button
                        text
                        class="admin-entry"
                        :icon="Monitor"
                        @click="goAdmin"
                    >
                        管理后台
                    </el-button>
                </el-tooltip>
            </div>
        </div>
    </header>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Notebook, Search, Moon, Sunny, Monitor, More, House, Document, Link as LinkIcon } from '@element-plus/icons-vue'
import useTheme from '@/hooks/useTheme'

const systemName = typeof process !== 'undefined'
    ? String(process.env.SYSTEM_NAME || 'MyBlog')
    : 'MyBlog'

const navs = [
    { path: '/app/welcome', label: '首页', icon: House },
    { path: '/app/blogs', label: '文章', icon: Document },
    { path: '/app/link', label: '友链', icon: LinkIcon }
]

const route = useRoute()
const router = useRouter()
const { isDark, toggle, setMode } = useTheme()

function onPickTheme(command: string) {
    setMode(command)
}

const keyword = ref('')

// 路由上的搜索词变化时回填输入框（浏览器前进后退、从别处跳转）
watch(() => route.query.searchText, (value) => {
    keyword.value = typeof value === 'string' ? value : ''
}, { immediate: true })

function isActive(path: string) {
    if (path === '/app/blogs') {
        return route.path === '/app/blogs' || route.path === '/app/blog'
    }
    return route.path === path
}

/** 顶栏导航用原生 a 标签整页跳转，避免 SPA 跳转保留上一页滚动位置 */
function navHref(path: string) {
    return router.resolve(path).href
}

function onSearch() {
    const text = keyword.value.trim()
    const query: Record<string, string> = { index: '1' }
    if (text) {
        query.searchText = text
    }
    router.push({ path: '/app/blogs', query })
}

function goAdmin() {
    location.href = '/admin'
}
</script>

<style scoped>
.front-header {
    flex: none;
    /* 层级高于目录等 fixed 浮层（目录 z-index: 20），避免被盖住 */
    position: relative;
    z-index: 30;
    background: var(--app-header);
    border-bottom: 1px solid var(--app-border);
}

.header-inner {
    display: flex;
    align-items: center;
    gap: 16px;
    max-width: 1200px;
    height: 56px;
    margin: 0 auto;
    padding: 0 16px;
}

.brand {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--app-text);
    text-decoration: none;
    flex-shrink: 0;
}

.brand-mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: var(--app-radius);
    background: var(--app-primary);
    color: #fff;
    font-size: 17px;
}

.brand-name {
    font-size: 17px;
    font-weight: 700;
    letter-spacing: 0.2px;
}

.nav {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-left: 8px;
}

.nav-item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 12px;
    border-radius: var(--app-radius);
    color: var(--app-text-dim);
    text-decoration: none;
    font-size: 14px;
    transition: all 0.2s;
}

.nav-item:hover {
    color: var(--app-text);
    background: var(--app-hover);
}

.nav-item.is-active {
    color: var(--app-primary);
    background: var(--app-active);
    font-weight: 600;
}

.header-actions {
    display: flex;
    align-items: center;
    gap: 2px;
    margin-left: auto;
}

.header-actions :deep(.el-button + .el-button) {
    margin-left: 0;
}

.search-input {
    width: 200px;
}

.action-divider {
    flex: none;
    width: 1px;
    height: 18px;
    margin: 0 14px;
    background: var(--app-border);
}

.theme-setting {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 0 12px;
    color: var(--app-text-dim);
    cursor: pointer;
    font-size: 14px;
}

.theme-setting:hover {
    color: var(--app-text);
}

.theme-toggle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 100%;
}

.theme-toggle-label {
    margin-right: 4px;
    white-space: nowrap;
}

.theme-more {
    display: inline-flex;
    align-items: center;
    padding: 0 4px;
    opacity: 0.65;
}

.theme-more:hover {
    opacity: 1;
}

/* 管理后台入口与导航、浅色模式等其它按钮同色（默认次要文字色，悬停变正文色） */
.admin-entry {
    --el-button-text-color: var(--app-text-dim);
    --el-button-hover-text-color: var(--app-text);
    --el-button-hover-bg-color: var(--app-hover);
    color: var(--app-text-dim);
}

.admin-entry:hover,
.admin-entry:focus {
    color: var(--app-text);
    background: var(--app-hover);
}

@media (max-width: 767px) {
    .header-inner {
        height: auto;
        min-height: 56px;
        flex-wrap: wrap;
        padding: 8px 12px;
        gap: 8px;
    }

    .brand {
        order: 0;
    }

    /* 操作区子项直接参与头部换行：第一行放主题与后台，第二行搜索框整行铺满 */
    .header-actions {
        display: contents;
    }

    .theme-setting {
        order: 1;
        margin-left: auto;
        padding: 0 4px;
        font-size: 13px;
        white-space: nowrap;
    }

    .admin-entry {
        order: 2;
        padding: 4px 6px;
        font-size: 13px;
        white-space: nowrap;
    }

    .action-divider {
        display: none;
    }

    .search-input {
        order: 3;
        flex: 1 1 100%;
        width: 100%;
    }

    .nav {
        order: 4;
        width: 100%;
        margin-left: 0;
        overflow-x: auto;
    }
}
</style>
