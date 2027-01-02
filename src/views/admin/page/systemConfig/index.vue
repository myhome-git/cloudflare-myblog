<template>
    <div class="system-config">
        <el-segmented
            v-model="activeKey"
            :options="segments"
            class="config-tabs"
            size="small"
            @change="onTabChange"
        />

        <div class="tab-panel">
            <!-- 子页各自是一次完整加载，用 KeepAlive 记住切走前的状态（列表页码、查询条件） -->
            <KeepAlive>
                <component :is="currentTab.component" />
            </KeepAlive>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PasswordPage from '../password/index.vue'
import BaseConfigPage from '../baseConfig/index.vue'
import StorageNodePage from '../storageNode/index.vue'
import FilesPage from '../files/index.vue'
import DatabasePage from '../database/index.vue'
import SystemInfoPage from '../systemInfo/index.vue'

/**
 * 子页清单
 *
 * 系统信息放在第一位：空间够不够是进来第一眼要看的；修改密码排第二（换密码是低频但着急的事），
 * 基础配置（tb_system 键值表）与云存储节点紧跟在修改密码右侧，其余两项是偶尔才动的维护。
 * 这些页面本身仍是独立文件、独立请求，这里只负责把它们挂进同一个分段控件，不做任何逻辑改写。
 */
const TABS = [
    { key: 'info', label: '系统信息', component: SystemInfoPage },
    { key: 'password', label: '修改密码', component: PasswordPage },
    { key: 'baseConfig', label: '基础配置', component: BaseConfigPage },
    { key: 'storageNode', label: '云存储节点', component: StorageNodePage },
    { key: 'files', label: '文件管理', component: FilesPage },
    { key: 'database', label: '数据管理', component: DatabasePage }
]

const TAB_MAP = TABS.reduce((map, tab) => {
    map[tab.key] = tab
    return map
}, {})

/** 分段控件选项：只用纯文字，避免模板插槽换行带来的空格抖动 */
const segments = TABS.map(tab => ({ label: tab.label, value: tab.key }))

const route = useRoute()
const router = useRouter()

/**
 * 当前 tab 存在 query 里（?tab=files）
 *
 * 用 query 而不是内部状态：刷新、浏览器前进后退、分享链接都能回到同一页；
 * 而外层标签页是按 path 记录的，query 变化不会多开一个标签。
 */
const LAST_TAB_KEY = 'admin-system-config-tab'

function isTabKey(key) {
    return TABS.some(tab => tab.key === key)
}

/** 记住上次停留的子页：从菜单或外层标签回来时不会退回第一个 tab */
function readLastKey() {
    try {
        return sessionStorage.getItem(LAST_TAB_KEY) || ''
    } catch {
        return ''
    }
}

function normalizeKey(value) {
    const key = Array.isArray(value) ? value[0] : value
    if (isTabKey(key)) {
        return key
    }
    const saved = readLastKey()
    return isTabKey(saved) ? saved : TABS[0].key
}

const activeKey = ref(normalizeKey(route.query.tab))

const currentTab = computed(() => TAB_MAP[activeKey.value] || TABS[0])

function onTabChange(key) {
    try {
        sessionStorage.setItem(LAST_TAB_KEY, key)
    } catch {
        // 隐私模式下写入会抛错，忽略即可，不影响切换
    }
    if (route.query.tab === key) {
        return
    }
    router.replace({ path: route.path, query: { ...route.query, tab: key } })
}

// 外部跳转（旧地址重定向、浏览器后退）也要同步高亮
watch(
    () => route.query.tab,
    (value) => {
        const key = normalizeKey(value)
        if (key !== activeKey.value) {
            activeKey.value = key
        }
    }
)
</script>

<style scoped>
.system-config {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 0 16px 12px;
    box-sizing: border-box;
}

/*
   轨道：铺满整行，选项按自身宽度紧贴排列（不拉伸等分）。
   选中项是白底药丸 + 1px 描边 + 微阴影，深色下才不会与页面同色。
   选择器带 .system-config 前缀，权重高过 element-plus 运行时注入的规则。
*/
.system-config .config-tabs {
    flex: 0 0 auto;
    align-self: stretch;
    width: 100%;
    margin-bottom: 12px;
    padding: 3px;
    border-radius: 8px;
    background: var(--app-hover, #f3f4f6);
    --el-segmented-bg-color: transparent;
    --el-segmented-item-selected-bg-color: var(--app-surface, #fff);
    --el-segmented-item-selected-color: var(--app-text, rgba(0, 0, 0, 0.88));
    --el-segmented-item-hover-bg-color: transparent;
    --el-border-radius-base: 6px;
}

.system-config .config-tabs :deep(.el-segmented__group) {
    justify-content: flex-start;
    gap: 2px;
}

.system-config .config-tabs :deep(.el-segmented__item) {
    /* 覆盖 Element 默认的 flex:1：选项按文字宽度紧贴排列，不把轨道等分 */
    flex: none;
    min-height: 24px;
    padding: 0 12px;
    font-size: 13px;
    line-height: 24px;
}

.system-config .config-tabs :deep(.el-segmented__item-selected) {
    border-radius: 6px;
    box-shadow: inset 0 0 0 1px var(--app-border, #e5e7eb), 0 1px 2px var(--app-shadow, rgba(0, 0, 0, 0.08));
}

.system-config .config-tabs :deep(.el-segmented__item.is-selected) {
    color: var(--app-primary, #0d9488);
}

/* 内容区：grid 类页面（c-grid）按 100% 高度铺满，多出来的部分在这里滚动 */
.tab-panel {
    flex: 1;
    min-height: 0;
    overflow: auto;
}
</style>
