<template>
    <div class="system-config">
        <a-tabs
            v-model:active-key="activeKey"
            class="config-tabs"
            size="small"
            @change="onTabChange"
        >
            <a-tab-pane v-for="tab in TABS" :key="tab.key">
                <template #tab>
                    <!-- 图标与文字写在同一行：模板换行会被压成一个空格，那个空格本身也占宽度 -->
                    <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
                    <span class="tab-label"><component :is="tab.icon" /><span class="tab-text">{{ tab.label }}</span></span>
                </template>
            </a-tab-pane>
        </a-tabs>

        <div class="tab-panel">
            <!-- 五个子页各自是一次完整加载，用 KeepAlive 记住切走前的状态（列表页码、查询条件） -->
            <KeepAlive>
                <component :is="currentTab.component" />
            </KeepAlive>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
    ControlOutlined,
    CloudUploadOutlined,
    UserOutlined,
    DatabaseOutlined,
    InfoCircleOutlined
} from '@ant-design/icons-vue'
import BasicPage from '../system/index.vue'
import FilesPage from '../files/index.vue'
import UserPage from '../user/index.vue'
import DatabasePage from '../database/index.vue'
import SystemInfoPage from '../systemInfo/index.vue'

/**
 * 子页清单
 *
 * 系统信息放在第一位：空间够不够是进来第一眼要看的；账户管理（改密码、加账号）排第二，
 * 其余三项是偶尔才动的配置。这些页面本身仍是独立文件、独立请求，
 * 这里只负责把它们挂进同一个标签栏，不做任何逻辑改写。
 */
const TABS = [
    { key: 'info', label: '系统信息', icon: InfoCircleOutlined, component: SystemInfoPage },
    { key: 'user', label: '账户管理', icon: UserOutlined, component: UserPage },
    { key: 'basic', label: '基础配置', icon: ControlOutlined, component: BasicPage },
    { key: 'files', label: '文件管理', icon: CloudUploadOutlined, component: FilesPage },
    { key: 'database', label: '数据管理', icon: DatabaseOutlined, component: DatabasePage }
]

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

const currentTab = computed(() => TABS.find(tab => tab.key === activeKey.value) || TABS[0])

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

.config-tabs {
    flex: 0 0 auto;
}

/* 页内标签比外层页签低一档：字 13px、图标 13px、上下 6px 内边距，
   视觉上明确是「页面里的小分类」，不跟顶部的浏览器式页签抢层级。
   选择器带上 .ant-tabs-nav 提高权重，否则压不过 antd 的 .ant-tabs-small 规则 */
.config-tabs :deep(.ant-tabs-nav .ant-tabs-tab) {
    padding: 6px 0;
    font-size: 13px;
    line-height: 20px;
}

.config-tabs :deep(.ant-tabs-nav .ant-tabs-tab + .ant-tabs-tab) {
    margin-left: 20px;
}

/* 标签栏与内容贴合，省掉 antd 默认的 16px 下间距 */
.config-tabs :deep(.ant-tabs-nav) {
    margin-bottom: 8px;
}

/* 分割线用主题变量，深色下不会留一条浅色亮线 */
.config-tabs :deep(.ant-tabs-nav::before) {
    border-bottom-color: var(--app-border, #e5e7eb);
}

.config-tabs :deep(.ant-tabs-ink-bar) {
    height: 2px;
}

/* 图标与文字贴紧：文字单独包一层，避免模板换行留下一个空格（那会让间距凭空多 4px） */
.tab-label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
}

.tab-label :deep(.anticon) {
    margin: 0;
    font-size: 13px;
}

.tab-text {
    line-height: 1;
    white-space: nowrap;
}

/* 内容区：grid 类页面（c-grid）按 100% 高度铺满，多出来的部分在这里滚动 */
.tab-panel {
    flex: 1;
    min-height: 0;
    overflow: auto;
}
</style>
