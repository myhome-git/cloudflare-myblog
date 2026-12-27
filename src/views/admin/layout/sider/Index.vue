<template>
    <el-aside :width="collapsedComputed ? '64px' : '220px'" class="c-sider">
        <div class="logo">
            <el-icon v-if="logoIcon" class="logo-icon">
                <component :is="logoIcon" />
            </el-icon>
            <span v-if="!collapsedComputed" class="logo-text">
                {{ systemName }}
            </span>
        </div>
        <el-menu
            ref="menuRef"
            :key="menuKey"
            class="c-sider-menu"
            :default-active="activeKey"
            :default-openeds="openKeys"
            :collapse="collapsedComputed"
            :collapse-transition="false"
            unique-opened
            @select="handleSelect"
        >
            <MenuNode v-for="item in items" :key="item.key" :item="item" />
        </el-menu>
    </el-aside>
</template>
<script lang="ts" setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { resolveElementIcon } from '@/utils/elementIcons'
import useMenuItems from './useMenuItems'
import MenuNode from './MenuNode.vue'

const systemName = typeof process !== 'undefined'
    ? String(process.env.SYSTEM_NAME || 'MyBlog')
    : 'MyBlog'

const props = defineProps<{
    collapsed: boolean;
}>();

const collapsedComputed = computed(() => props.collapsed)

const router = useRouter()
const route = useRoute()

const { items, openKeys, activeKey } = useMenuItems(() => collapsedComputed.value)

// Logo 图标（后端 iconName 是 antd 名，映射层兜住）
const logoIcon = resolveElementIcon('BookOutlined')

/** 仅在折叠态变化时重挂菜单，避免路由切换时整个菜单销毁重建造成闪烁 */
const menuKey = computed(() => (collapsedComputed.value ? 'collapsed' : 'expanded'))

const menuRef = ref()

/** 收集所有可展开的子菜单 key（含用户手动展开、未记录在 openKeys 中的项） */
function collectSubMenuKeys(list: any[], out: string[] = []): string[] {
    list.forEach((item) => {
        if (item.children?.length) {
            out.push(item.key)
            collectSubMenuKeys(item.children, out)
        }
    })
    return out
}
const allSubMenuKeys = collectSubMenuKeys(items)

watch(openKeys, (keys) => {
    nextTick(() => {
        const menu = menuRef.value
        if (menu) {
            const next = new Set(keys)
            // 先关闭所有不在目标展开列表中的子菜单，避免手动展开的菜单残留
            allSubMenuKeys.forEach((key) => { if (!next.has(key)) { menu.close(key) } })
            keys.forEach((key) => menu.open(key))
        }
    })
}, { immediate: true, flush: 'post' })

watch(activeKey, (key) => {
    nextTick(() => menuRef.value?.updateActiveIndex(key))
}, { flush: 'post' })

function handleSelect(index: string) {
    if (!index || index === route.path) { return }
    router.push({ path: index })
}
</script>
<style scoped src="./sider.css"></style>
