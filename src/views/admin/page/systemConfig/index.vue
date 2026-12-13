<template>
    <div class="system-config">
        <!--
            分段控件而不是下划线标签：下划线标签会带一条贯穿整屏的分割线，
            右边大片空白看着像「线没画完」；分段控件靠自身的轨道把这一区框住，
            与顶部那排浏览器式页签形态完全不同，层级一眼可分。

            不用 block：block 会把每一项 flex:1，四个标签被拉到等分（每格 250px），
            文字之间空出一大片灰底，看着像四块互不相干的区域。
            这里让轨道自己铺满整行（width:100%），选项按文字宽度紧贴排列。
        -->
        <a-segmented
            v-model:value="activeKey"
            :options="segments"
            class="config-tabs"
            size="small"
            @change="onTabChange"
        >
            <template #label="{ value }">
                <!-- 图标与文字写在同一行：模板换行会被压成一个空格，那个空格本身也占宽度 -->
                <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
                <span class="tab-label"><component :is="TAB_MAP[value].icon" /><span class="tab-text">{{ TAB_MAP[value].label }}</span></span>
            </template>
        </a-segmented>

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
    CloudUploadOutlined,
    KeyOutlined,
    DatabaseOutlined,
    InfoCircleOutlined
} from '@ant-design/icons-vue'
import PasswordPage from '../password/index.vue'
import FilesPage from '../files/index.vue'
import DatabasePage from '../database/index.vue'
import SystemInfoPage from '../systemInfo/index.vue'

/**
 * 子页清单
 *
 * 系统信息放在第一位：空间够不够是进来第一眼要看的；修改密码排第二（换密码是低频但着急的事），
 * 其余两项是偶尔才动的维护。这些页面本身仍是独立文件、独立请求，
 * 这里只负责把它们挂进同一个标签栏，不做任何逻辑改写。
 */
const TABS = [
    { key: 'info', label: '系统信息', icon: InfoCircleOutlined, component: SystemInfoPage },
    { key: 'password', label: '修改密码', icon: KeyOutlined, component: PasswordPage },
    { key: 'files', label: '文件管理', icon: CloudUploadOutlined, component: FilesPage },
    { key: 'database', label: '数据管理', icon: DatabaseOutlined, component: DatabasePage }
]

const TAB_MAP = TABS.reduce((map, tab) => {
    map[tab.key] = tab
    return map
}, {})

/**
 * 分段控件的选项只给 value
 *
 * 选项里一旦带了 label，组件就会用它替代 #label 插槽，图标也就没了；
 * title 只是鼠标悬停时的原生提示，不影响插槽。
 */
const segments = TABS.map(tab => ({ value: tab.key, title: tab.label }))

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
   轨道：铺满整行，但选项按自身宽度紧贴排列
   width:100% 让灰底横贯整行；选项不拉伸（antd 默认 item 就是内容宽度、
   彼此不留间距），四个标签于是挨在一起，而不是被均分撑开。
   选择器都带 .system-config 前缀，权重高过 antd 自带的 .ant-segmented 规则，
   否则被运行时注入的样式按加载顺序压过去（这类覆盖不能靠顺序）
*/
.system-config .config-tabs {
    flex: 0 0 auto;
    align-self: stretch;
    width: 100%;
    margin-bottom: 12px;
    padding: 3px;
    border-radius: 8px;
    background: var(--app-hover, #f3f4f6);
}

/* 轨道里只剩一行选项，左对齐；避免 antd 的 group 被撑成等分 */
.system-config .config-tabs :deep(.ant-segmented-group) {
    justify-content: flex-start;
}

/* 选中项与滑块（切换时滑动的那个）必须同款，否则动画一开始底色就跳一下 */
.system-config .config-tabs :deep(.ant-segmented-item-selected),
.system-config .config-tabs :deep(.ant-segmented-thumb) {
    border-radius: 6px;
    background: var(--app-surface, #fff);
    box-shadow: inset 0 0 0 1px var(--app-border, #e5e7eb), 0 1px 2px var(--app-shadow, rgba(0, 0, 0, 0.08));
}

.system-config .config-tabs :deep(.ant-segmented-item-label) {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 24px;
    padding: 0 10px;
    line-height: 24px;
    font-size: 13px;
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
    color: var(--app-text-dim, rgba(0, 0, 0, 0.45));
}

/* 选中项：图标点一下主色，文字保持常规色，不整块变蓝 */
.system-config .config-tabs :deep(.ant-segmented-item-selected .anticon) {
    color: var(--app-primary, #0d9488);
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
