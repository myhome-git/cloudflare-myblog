<template>
    <a-card class="module-grid-card" :bordered="true">
        <template #title>
            <span class="card-title">
                <AppstoreOutlined class="card-title-icon" />
                功能模块
            </span>
        </template>
        <template #extra>
            <span class="module-count">共 {{ total }} 个入口</span>
        </template>

        <a-spin :spinning="loading">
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
                            <!-- 上块：图标 + 名称 -->
                            <div class="module-top">
                                <div class="module-icon">
                                    <component :is="resolveIcon(item.icon)" v-if="item.icon" />
                                    <AppstoreOutlined v-else />
                                </div>
                                <div class="module-name" :title="item.name">
                                    {{ item.name }}
                                </div>
                            </div>
                            <!-- 下块：文字描述 -->
                            <div class="module-desc" :title="item.description">
                                {{ item.description }}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <a-empty v-else-if="!loading" :image="false" description="暂无可访问的模块" />
        </a-spin>
    </a-card>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { AppstoreOutlined } from '@ant-design/icons-vue'
import { getIconComponent } from '../hooks/useModuleEntries'

const props = defineProps({
    // 分组后的入口列表：[{ group, items: [{ name, path, icon, description }] }]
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

/** 解析图标为组件（带缓存，图标名无效时回退默认图标） */
function resolveIcon(name) {
    return getIconComponent(name)
}

/** 跳转到目标模块 */
function handleOpen(item) {
    if (item?.path) {
        router.push(item.path)
    }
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

/* 卡片列宽自适应，但【不无限拉伸】：
   本工程的模块多为一组一个入口（child 那边一组常有十来个），
   若列宽写 1fr，单入口的组会被拉成一条通栏大卡，既不好看也不像卡片。
   这里给列宽一个上限 380px，并按行左对齐。 */
.module-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 380px));
    justify-content: start;
    gap: 12px;
}

/* 卡片：上下两块区域 */
.module-item {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 10px;
    padding: 16px;
    border: 1px solid var(--app-border, #f0f0f0);
    border-radius: 8px;
    background: var(--app-surface, #fafafa);
    cursor: pointer;
    transition: all 0.25s;
    min-height: 108px;
    min-width: 0;
}

.module-item:hover {
    border-color: var(--app-primary, #0d9488);
    background: var(--app-active, #f0f7ff);
    transform: translateY(-2px);
    box-shadow: 0 4px 12px var(--app-shadow, rgba(22, 119, 255, 0.12));
}

/* ---- 上块：图标 + 名称（左右排列） ---- */
.module-top {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
}

.module-icon {
    font-size: 20px;
    color: var(--app-primary, #0d9488);
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 8px;
    background: var(--app-active, #e6f4ff);
    flex-shrink: 0;
}

.module-name {
    font-size: 15px;
    font-weight: 600;
    color: var(--app-text, rgba(0, 0, 0, 0.88));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
}

/* ---- 下块：描述文字 ---- */
.module-desc {
    font-size: 12px;
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
    line-height: 1.6;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    padding-top: 10px;
    border-top: 1px dashed var(--app-border, #f0f0f0);
}

/* 小屏：单列铺满，避免卡片过窄 */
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
