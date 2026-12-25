<template>
    <el-breadcrumb class="page-breadcrumb" separator="/">
        <el-breadcrumb-item v-for="route in routes" :key="route.path">
            {{ route.breadcrumbName }}
        </el-breadcrumb-item>
    </el-breadcrumb>
</template>
<script lang="ts" setup>
import { useRouter } from 'vue-router'
import { ref, onMounted } from 'vue';

// 获取路由对象
const newRouter = useRouter();
const routesOptions = newRouter?.options?.routes;

let routes = ref([]);
// 添加导航守卫

newRouter.beforeEach((to, _from, next) => {
    routes.value = <any>formatRouterListToNav(to.path);
    next();
});

/**
 * 格式化为数组
 * @param path 
 */
function formatRouterListToNav(path: String) {
    let list = generateSubstrings(path);
    let newList = <any>[];
    list.forEach(element => {
        const node = findNodeById(routesOptions, element);
        if (node) {
            newList.unshift({
                // 修改：使用完整路径 element 作为 path，确保唯一性
                path: element,
                breadcrumbName: node.__name,
            });
        }
    });
    return newList;
}

/**
 * 对路径进行递归，例如：/1/2/3、/1/2、/1
 * @param str 
 */
const generateSubstrings = (str: String) => {
    const substrings: String[] = [];
    let currentString = str;
    while (currentString) {
        substrings.push(currentString);
        const lastIndex = currentString.lastIndexOf('/'); // 找到最后一个斜杠
        if (lastIndex === -1) {
            break; // 如果没有斜杠，停止循环
        }
        currentString = currentString.substring(0, lastIndex); // 截取到最后一个斜杠之前
    }
    return substrings;
};


/**
 * 递归查找节点
 * @param tree 
 * @param targetId 
 */
const findNodeById: any = (tree: any, targetId: String) => {
    for (const node of tree) {
        // 使用 __fullPath（绝对路径）匹配路由，因为子路由的 path 是相对路径（如 welcome）
        const nodePath = node.__fullPath || node.path
        if (nodePath === targetId) {
            return node;
        }
        if (node.children) {
            const found = findNodeById(node.children, targetId);
            if (found) {
                return found;
            }
        }
    }
    return null; // 如果没找到，返回 null
};

// 在组件挂载时也执行一次，确保页面刷新时也能获取当前路由信息
onMounted(() => {
    routes.value = <any>formatRouterListToNav(newRouter.currentRoute.value.path);
});
</script>
<style scoped>
.page-breadcrumb {
    font-size: 13px;
    white-space: nowrap;
}
</style>
