<template>
    <div class="link-page">
        <div class="page-head">
            <h1 class="page-title">
                友情链接
            </h1>
            <p class="page-desc">
                感谢这些朋友的长期陪伴，点击卡片可直达对方站点。
            </p>
        </div>

        <div v-loading="loading" class="link-grid">
            <a
                v-for="item in links"
                :key="item.id"
                class="link-card"
                :href="item.link_url"
                :target="item.target || '_blank'"
                rel="noopener noreferrer"
            >
                <span class="link-avatar">
                    {{ (item.name || '?').slice(0, 1) }}
                </span>
                <span class="link-body">
                    <span class="link-name">{{ item.name }}</span>
                    <span class="link-url">{{ item.link_url }}</span>
                </span>
            </a>
        </div>

        <el-empty v-if="!loading && links.length === 0" description="暂无友情链接" />
    </div>
</template>

<script lang="ts" setup>
import { ref, onMounted } from 'vue'
import api from '../api'

const loading = ref(false)
const links = ref<any[]>([])

async function loadLinks() {
    loading.value = true
    try {
        const res: any = await api.links({ index: 1, size: 100 }, { _isShowMessage: false })
        links.value = res?.result || []
    } catch {
        links.value = []
    } finally {
        loading.value = false
    }
}

onMounted(loadLinks)
</script>

<style scoped>
.link-page {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.page-head {
    padding: 20px;
    border: 1px solid var(--app-border);
    border-radius: var(--app-radius);
    background: var(--app-surface);
}

.page-title {
    margin: 0 0 6px;
    font-size: 22px;
    color: var(--app-text);
}

.page-desc {
    margin: 0;
    font-size: 13px;
    color: var(--app-text-dim);
}

.link-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    min-height: 100px;
}

.link-card {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 16px;
    border: 1px solid var(--app-border);
    border-radius: var(--app-radius);
    background: var(--app-surface);
    text-decoration: none;
    transition: all 0.2s;
    min-width: 0;
}

.link-card:hover {
    border-color: var(--app-primary);
    box-shadow: 0 4px 14px var(--app-shadow);
    transform: translateY(-2px);
}

.link-avatar {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: var(--app-radius);
    background: var(--app-active);
    color: var(--app-primary);
    font-size: 17px;
    font-weight: 700;
}

.link-body {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.link-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--app-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.link-url {
    font-size: 12px;
    color: var(--app-text-dim);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

@media (max-width: 767px) {
    .link-grid {
        grid-template-columns: minmax(0, 1fr);
    }
}
</style>
