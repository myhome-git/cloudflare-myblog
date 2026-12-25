<template>
    <el-card class="module-grid-card">
        <template #header>
            <div class="card-header">
                <span class="card-title">
                    <el-icon class="card-title-icon"><Grid /></el-icon>
                    功能模块
                </span>
                <span class="module-count">共 {{ total }} 个入口</span>
            </div>
        </template>

        <div v-loading="loading">
            <div v-if="groups.length > 0" class="group-list">
                <div v-for="section in groups" :key="section.group" class="group-section">
                    <div class="group-header">
                        <span class="group-name">{{ section.group }}</span>
                        <span class="group-line"></span>
                    </div>
                    <div class="module-grid">
                        <div
                            v-for="item in section.items"
                            :key="item.path"
                            class="module-item"
                            @click="handleOpen(item)"
                        >
                            <div class="module-top">
                                <div class="module-icon">
                                    <component :is="resolveIcon(item.icon)" v-if="item.icon" />
                                    <Grid v-else />
                                </div>
                                <div class="module-name" :title="item.name">
                                    {{ item.name }}
                                </div>
                            </div>
                            <div class="module-desc" :title="item.description">
                                {{ item.description }}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <el-empty v-else-if="!loading" description="暂无可访问的模块" :image-size="60" />
        </div>
    </el-card>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { Grid } from '@element-plus/icons-vue'
import { getIconComponent } from '../hooks/useModuleEntries'

const props = defineProps({
    groups: {
        type: Array,
        default: () => []
    },
    loading: {
        type: Boolean,
        default: false
    }
})

const router = useRouter()

const total = computed(() =>
    props.groups.reduce((sum, section) => sum + (section.items?.length || 0), 0)
)

function resolveIcon(name) {
    return getIconComponent(name)
}

function handleOpen(item) {
    if (item?.path) {
        router.push(item.path)
    }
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
    white-space: nowrap;
    flex-shrink: 0;
}

.card-title-icon {
    color: var(--app-primary, #1677ff);
    width: 22px;
    height: 22px;
    font-size: 22px;
    flex-shrink: 0;
}

.module-count {
    font-size: 12px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
}

.group-section + .group-section {
    margin-top: 20px;
}

.group-header {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
}

.group-name {
    font-size: 13px;
    font-weight: 500;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.65));
    flex-shrink: 0;
}

.group-line {
    flex: 1;
    height: 1px;
    background: var(--app-border, #f0f0f0);
}

.module-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 10px;
}

.module-item {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 8px;
    padding: 12px;
    border: 1px solid var(--app-border, #f0f0f0);
    border-radius: var(--app-radius);
    background: var(--app-surface, #fafafa);
    cursor: pointer;
    transition: all 0.25s;
    min-width: 0;
}

.module-item:hover {
    border-color: var(--app-primary, #1677ff);
    background: var(--app-active, #f0f7ff);
    transform: translateY(-2px);
    box-shadow: 0 4px 12px var(--app-shadow, rgba(22, 119, 255, 0.12));
}

.module-top {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
}

.module-icon {
    font-size: 14px;
    color: var(--app-primary, #1677ff);
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    flex-shrink: 0;
}

.module-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--app-text, rgba(0, 0, 0, 0.88));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
}

.module-desc {
    font-size: 12px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    line-height: 1.6;
    display: -webkit-box;
    -webkit-line-clamp: 1;
    line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;
    padding-top: 8px;
    border-top: 1px dashed var(--app-border, #f0f0f0);
}

@media (max-width: 576px) {
    .module-grid {
        grid-template-columns: 1fr;
    }

    .module-item {
        min-height: auto;
        padding: 12px;
    }
}
</style>
