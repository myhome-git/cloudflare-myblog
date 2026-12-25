<template>
    <el-sub-menu v-if="hasChildren" :index="item.key">
        <template #title>
            <el-icon v-if="item.icon">
                <component :is="item.icon" />
            </el-icon>
            <span>{{ item.label }}</span>
        </template>
        <MenuNode v-for="child in item.children" :key="child.key" :item="child" />
    </el-sub-menu>
    <el-menu-item v-else :index="item.key">
        <el-icon v-if="item.icon">
            <component :is="item.icon" />
        </el-icon>
        <template #title>
            {{ item.label }}
        </template>
    </el-menu-item>
</template>

<script setup lang="ts">
import { computed } from 'vue'

/**
 * 递归菜单节点
 *
 * Element Plus 的 el-menu 需要 el-sub-menu / el-menu-item 组件树，
 * 这里用自引用组件承接任意层级，避免把层级写死在模板里。
 */
const props = defineProps<{ item: any }>()

const hasChildren = computed(() => (
    Array.isArray(props.item?.children) && props.item.children.length > 0
))
</script>
