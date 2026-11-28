<template>
    <a-layout-sider
        v-model:collapsed="collapsedComputed"
        collapsible
        theme="light"
        width="260"
    >
        <div class="logo">
            <component :is="logoIcon" class="logo-icon" />
            <span v-if="!collapsedComputed" class="logo-text">
                {{ systemName }}
            </span>
        </div>
        <a-menu
            v-model:open-keys="openKeys" 
            v-model:selected-keys="selectedKeys" 
            mode="inline"
            :items="items"
            @click="handleClick"
        ></a-menu>
    </a-layout-sider>
</template>
<script lang="ts" setup>
import { reactive, ref, watch, computed, h, defineAsyncComponent } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import type { MenuProps, ItemType } from 'ant-design-vue';

const systemName = `${process.env.SYSTEM_NAME}`

// 图标组件缓存，按需动态加载，避免一次性导入所有图标
const iconComponentCache = new Map()
function getIconComponent(name) {
    if (!name) return null
    if (!iconComponentCache.has(name)) {
        iconComponentCache.set(name, defineAsyncComponent(() => import('@ant-design/icons-vue').then(m => m[name])))
    }
    return iconComponentCache.get(name)
}

// Logo 图标（动态加载）
const logoIcon = getIconComponent('BookOutlined')

const props = defineProps<{
    collapsed: boolean;
}>();

const emit = defineEmits<{
    'update:collapsed': [value: boolean];
}>();

const collapsedComputed = computed({
    get: () => props.collapsed,
    set: (value: boolean) => emit('update:collapsed', value),
});

const selectedKeys = ref<string[]>(['/']);
const openKeys = ref<string[]>(['/']);

// 获取路由对象
const router = useRouter();
const route = useRoute();
const routerList = ref(router?.options?.routes);

/**
 * 递归收集所有菜单项的 key（含子菜单），用于「最长前缀匹配」
 *
 * 为什么需要它：菜单 key 来自 element.__fullPath（由 baseRouterBuild 拼接），
 * 而 route.path 是 vue-router 解析出的真实路径，两者在**多层嵌套**下会不一致。
 * 实测：
 *     当前路由    /admin/notice/index
 *     菜单项 key  /admin/notice
 * 精确匹配失败 → 侧边栏没有选中项。
 *
 * @param {Array} list 菜单项数组
 * @param {Set<string>} out 收集结果
 */
function collectMenuKeys(list: any[], out: Set<string> = new Set()): Set<string> {
    if (!Array.isArray(list)) { return out }
    for (const item of list) {
        if (item && item.key) { out.add(String(item.key)) }
        if (item && item.children) { collectMenuKeys(item.children, out) }
    }
    return out
}

/**
 * 根据当前路由路径，计算应选中的菜单 key 和应展开的父级菜单 keys
 *
 * 选中规则：先精确匹配；匹配不到就用【最长前缀匹配】逐级回退。
 * 例：/admin/notice/index → 菜单里没有这个 key，
 *     但存在 /admin/notice → 选中它（这就是用户期望的"公告管理"高亮）。
 *
 * @param path 当前路由路径（如 /admin/notice/index）
 * @returns 选中的 key 和需要展开的父级 keys
 */
function calcMenuKeysByPath(path: string) {
    const keys = collectMenuKeys(items);

    // 1) 精确匹配优先
    let selectedKey = path;

    // 2) 找不到就逐级回退，取「存在于菜单中的最长前缀」
    if (!keys.has(path) && keys.size > 0) {
        const segments = path.split('/').filter(Boolean);
        for (let i = segments.length - 1; i > 0; i--) {
            const candidate = '/' + segments.slice(0, i).join('/');
            if (keys.has(candidate)) { selectedKey = candidate; break; }
        }
    }

    const selected = [selectedKey];

    // 3) 展开项：按【选中后的 key】逐级收集，保证父级子菜单都是打开的
    //    （若按原始 path 收集，回退后可能出现"选中了子项但父菜单没展开"）
    const parents: string[] = [];
    const selectedSegments = selectedKey.split('/').filter(Boolean);
    let acc = '';
    for (let i = 0; i < selectedSegments.length - 1; i++) {
        acc += '/' + selectedSegments[i];
        parents.push(acc);
    }
    return { selected, parents };
}

// 注意：监听路由的 watch 放在【items 构造之后】（见文件下方）——
// calcMenuKeysByPath 需要读 items 的 key 做最长前缀匹配。

function getItem(
    label: any,
    key: string,
    icon?: any,
    children?: ItemType[],
    type?: 'group',
): ItemType {
    return {
        key,
        icon,
        children,
        label,
        type,
    } as ItemType;
}

const tempTest = (list: any) => {
    const newlist: any = [];
    // 深拷贝一份数据，避免修改原始路由对象
    const clonedList = JSON.parse(JSON.stringify(list));
    clonedList.forEach((element: any) => {
        // 过滤掉 display===false 的菜单项
        if (element.display === false) {
            return;
        }

        let it = null, iconResult = null;
        const iconComp = getIconComponent(element.icon)
        iconResult = iconComp ? () => h(iconComp) : null

        // 先递归处理子菜单（会过滤掉 display===false 的项）
        let childList: any = [];
        if (element.children) {
            childList = tempTest(element.children);
        }

        // 判断子节点是否全部不可见：
        // 父节点有 children 但所有子节点都 display===false（递归过滤后 childList 为空），
        // 此时父节点应降级为普通菜单项，而不是渲染成空的子菜单
        const hasVisibleChildren = childList.length > 0;

        // __fullPath 是完整绝对路径（如 /admin/welcome），直接作为菜单 key，
        // 确保 router.push({ path: key }) 正确跳转
        const menuKey = element.__fullPath || element.path
        if (hasVisibleChildren) {
            // 存在可见子节点 → 渲染为可展开的子菜单
            it = getItem(element.__name, menuKey, iconResult, childList);
        } else {
            // 无可见子节点（原本无 children，或 children 全部不可见）→ 渲染为普通菜单项
            it = getItem(element.__name, menuKey, iconResult, undefined, undefined);
        }
        newlist.push(it);
    });
    return newlist;
}

// 只保留路径/admin
const newRouterList: any = [];
routerList.value.map((item: any) => {
    if (item.path === "/admin") {
        if (item.children) {
            item.children.map((it: any) => {
                newRouterList.push(it);
            });
        } else {
            newRouterList.push(item);
        }
    }
});
const items: ItemType[] = reactive(tempTest(newRouterList));

/**
 * 监听路由变化，自动选中并展开对应菜单
 *
 * 必须放在 items 构造【之后】：calcMenuKeysByPath 要读 items 的 key
 * 做最长前缀匹配，且这里用 immediate 立即执行一次（首屏就要选中）。
 *
 * ## 折叠状态下不自动展开（修复 F5 自动弹出子菜单）
 *
 * antd 的 `inline` 模式在 collapsed 时会渲染**弹出式子菜单**：
 * 只要 openKeys 里有值，折叠后这些父级就会以浮层形式自动弹出来。
 * 而之前的实现无条件按路由把父级塞进 openKeys，
 * 于是「收起侧边栏 + F5」就会看到子菜单自己弹开。
 *
 * 现在：折叠时 openKeys 一律清空，只有用户手动点击才展开；
 * 侧边栏展开状态下仍保留「自动展开到当前路由」的便利。
 */
function syncMenuByRoute(path: string) {
    const { selected, parents } = calcMenuKeysByPath(path);
    selectedKeys.value = selected;

    if (props.collapsed) {
        // 折叠：不保留任何展开项，避免弹出式菜单自动出现
        openKeys.value = [];
        return;
    }

    // 展开：保留根路径，并合并当前路由的父级
    const mergedOpenKeys = new Set<string>(['/']);
    parents.forEach(p => mergedOpenKeys.add(p));
    openKeys.value = Array.from(mergedOpenKeys);
}

watch(
    () => route.path,
    (newPath) => syncMenuByRoute(newPath),
    { immediate: true }
);

/**
 * 折叠状态变化时重新同步
 *
 * 从「展开」切到「折叠」要清空 openKeys（否则弹出层会留着上一次的展开项）；
 * 从「折叠」切回「展开」要重新按路由补回父级，否则侧边栏是空的。
 */
watch(
    () => props.collapsed,
    () => syncMenuByRoute(route.path)
);

const handleClick: MenuProps['onClick'] = e => {
    // 找出被点击的菜单项
    const findItem = (list: any[], key: string): any => {
        for (const item of list) {
            if (item.key === key) return item
            if (item.children) {
                const found = findItem(item.children, key)
                if (found) return found
            }
        }
        return null
    }
    const clickedItem = findItem(items, String(e.key))
    // 仅当菜单项无子节点时才导航（父级菜单只展开/折叠，不跳转）
    if (clickedItem && !clickedItem.children) {
        // @ts-ignore
        router.push({ path: e.key })
    }
};
</script>
<style scoped>
.ant-menu{
    height:calc(100% - 17px);
    overflow: auto;
}
.ant-menu-light{
  background: transparent;
}
.ant-layout-sider {
    /* 侧栏底色跟随主题。
       原先没有设置，显示的是 antd 的默认浅色底（且不随主题变化），
       深色模式下整块侧栏仍是浅色。 */
    background-color: var(--app-sidebar);
    border-right-width: 1px;
    border-right-style: solid;
    border-right-color: rgba(var(--appwin--border-color-rgb), var(--appwin--border-color-opacity));
}
:deep(.ant-layout-sider-trigger){
    display: none;
}
.ant-menu-light.ant-menu-root.ant-menu-inline,
.ant-menu-light.ant-menu-root.ant-menu-vertical {
    border-inline-end: none !important;
}

/* 确保子菜单没有右边框 */
.ant-menu-sub {
    border-right: none !important;
    border-inline-end: none !important;
}

/* logo 区：与侧栏同色（中性底），用一条细线分隔，而不是色块。
   原先用 --appwin--bg-color-rgb 作底，该变量在兼容层里映射为主色，
   于是整块变成绿色、且与近黑的文字对比不协调。
   主色改为只出现在【功能性位置】（选中项、按钮、链接等）。 */
.logo {
    position: relative;
    padding: 20px 26px;
    display: flex;
    align-items: center;
    font-size: 20px;
    background-color: var(--app-sidebar);
    color: var(--app-text);
    /* 下边框改用 ::after 伪元素绘制（见下），
       元素本身不占边框，尺寸计算不受影响 */
}

/* logo 区底部分隔线
   用伪元素而非 border-bottom：不参与盒模型，避免改变内边距与高度，
   也便于日后做渐隐等效果（如 border-image / 渐变线）。 */
.logo::after {
    content: '';
    position: absolute;
    left: 0;
    bottom: 0;
    width: 100%;
    height: 1px;
    background-color: var(--app-border);
    pointer-events: none;
}

.logo-icon {
    font-size: 20px;
    /* 图标用主色点缀，保留一点品牌识别度（文字保持中性） */
    color: var(--app-primary);
}

.logo-text {
    margin-left: 12px;
    font-weight: 600;
    white-space: nowrap;
    transition: opacity 0.3s;
    height: 20px;
    line-height: 20px;
    /* 文字与图标同用主色，形成品牌识别；
       底仍是中性的 --app-sidebar，不铺色块。
       旧 text-shadow 已移除（那是为浅紫底设计的硬阴影）。 */
    color: var(--app-primary);
}

a {
    text-decoration: none;
    color: inherit;
}

a:hover {
    color: inherit;
    transition: none;
}
/* 菜单悬停：极淡青底，文字【不变色】。
   这样 hover 只起到"可点击"的提示作用，不会与选中态抢视觉。 */
:deep(.ant-menu-light .ant-menu-item:hover){
    background-color: var(--app-hover-tint);
    color: var(--app-text);
}
/* 菜单选中：浅青底 + 主色文字。
   与 hover 的区别在于【文字也变成主色】，一眼能看出"当前在哪一页"。 */
:deep(.ant-menu-light .ant-menu-item-selected){
    background-color: var(--app-active);
    color: var(--app-primary);
}
/* 选中项里的图标与文字同色 */
:deep(.ant-menu-light .ant-menu-item-selected .anticon){
    color: var(--app-primary);
}
</style>
