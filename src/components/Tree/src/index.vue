<template>
    <div class="c-tree" @dblclick="handleDblClick">
        <el-tree
            ref="treeRef"
            :data="treeData"
            :props="treeProps"
            :node-key="keyField"
            :show-checkbox="isCheckable"
            :check-on-click-node="onlyCheckbox ? false : undefined"
            :check-on-click-leaf="onlyCheckbox ? false : undefined"
            :check-strictly="!checkLinked"
            :expand-on-click-node="false"
            highlight-current
            :default-expanded-keys="expandedKeys"
            :default-checked-keys="checkedKeys"
            :draggable="dragEnabled"
            @node-click="handleSelect"
            @check="handleCheck"
            @node-expand="handleExpand"
            @node-collapse="handleCollapse"
            @node-drop="handleDrop"
        >
            <template #default="{ data }">
                <span class="c-tree-node-text">
                    <slot name="title" :node="data">
                        {{ data[titleField] }}
                    </slot>
                </span>
            </template>
        </el-tree>
    </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { v4 as uuidv4 } from 'uuid'
import { buildTree, flatten, findByKey, removeByKey, type TreeNode } from './treeUtils'

const props = defineProps({
    // 兼容旧接口：容器 id（新实现不再依赖，保留以免调用方报错）
    uuid: {
        type: String,
        default: () => uuidv4()
    },
    // 选择模式：read（普通）| checkbox（复选）| radio（单选）
    type: {
        type: String,
        default: 'read'
    },
    // 兼容旧接口：zTree 配置对象
    treeSetting: {
        type: Object,
        default: () => ({})
    },
    // 扁平或树形节点数据（扁平数据按 id/p_id 自动组装）
    treeNodes: {
        type: Array as () => TreeNode[],
        default: () => []
    },
    // 字段映射
    fieldNames: {
        type: Object,
        default: () => ({ title: 'name', key: 'id', children: 'children' })
    },
    // 初始化回调，向父组件暴露实例方法
    init: {
        type: Function,
        default: () => ({})
    },
    // 渲染完成回调
    onRenderCompleted: {
        type: Function,
        default: () => ({})
    },
    // 是否显示连接线（Element 无对应属性，保留以免调用方报错）
    showLine: {
        type: Boolean,
        default: true
    },
    // 节点占满整行（Element 默认即占满整行，保留兼容）
    blockNode: {
        type: Boolean,
        default: false
    },
    // 是否父子联动勾选
    checkLinked: {
        type: Boolean,
        default: true
    },
    // 特殊模式：仅手动点击 checkbox 才算选中，单击节点不触发勾选
    onlyCheckbox: {
        type: Boolean,
        default: false
    }
})

const emit = defineEmits(['expand', 'click', 'check', 'destroy', 'drop'])

const treeRef = ref<any>(null)
const expandedKeys = ref<any[]>([])
const selectedKeys = ref<any[]>([])
const checkedKeys = ref<any[]>([])

// 仅 checkbox 类型显示勾选框；radio / read 默认不显示 checkbox
const isCheckable = computed(() => props.type === 'checkbox')
// 兼容旧树配置：edit.enable 为 true 时开启拖拽排序
const dragEnabled = computed(() => !!(props.treeSetting as any)?.edit?.enable)
const keyField = computed(() => props.fieldNames.key as string)
const titleField = computed(() => props.fieldNames.title as string)

/** 字段映射 → el-tree 的 props */
const treeProps = computed(() => ({
    label: titleField.value,
    children: (props.fieldNames.children as string) || 'children',
    disabled: 'disabled'
}))

const treeData = ref<TreeNode[]>(buildTree(props.treeNodes, keyField.value))

/**
 * 扁平节点列表（兼容原 zTree 节点结构）
 *
 * 业务页（角色授权等）依赖 zTree 节点上的 is_parent / checked / children 字段，
 * 这里按当前勾选态补齐，避免迁移后这些判断失效。
 */
const getNodesList = () => flatten(treeData.value).map((node) => ({
    ...node,
    is_parent: Array.isArray(node.children) && node.children.length > 0,
    checked: checkedKeys.value.includes(node[keyField.value])
}))

/** 勾选节点：优先取 el-tree 实例结果，取不到时按本地 keys 兜底 */
const collectCheckedNodes = (): TreeNode[] => {
    const fromTree = treeRef.value?.getCheckedNodes?.()
    if (Array.isArray(fromTree)) { return fromTree }
    const all = getNodesList()
    return checkedKeys.value
        .map((k) => findByKey(all, keyField.value, k))
        .filter(Boolean) as TreeNode[]
}

// -------- 事件 --------
const handleCheck = (data: any, info: any) => {
    checkedKeys.value = Array.isArray(info?.checkedKeys) ? [...info.checkedKeys] : []
    emit('check', data, collectCheckedNodes())
}

/**
 * 单击节点：选中并同步给业务层
 *
 * 仅做选中与 click 事件派发，不触发展开/收起（展开由展开图标控制），
 * 在 onlyCheckbox 模式下也不会勾选 checkbox（由 el-tree 的 check-on-click-* 配置控制）。
 */
const handleSelect = (data: any, _node: any, _comp: any, evt: MouseEvent) => {
    selectedKeys.value = [data?.[keyField.value]]
    treeRef.value?.setCurrentKey?.(data?.[keyField.value])
    emit('click', evt, data)
}

/**
 * 双击节点整行（文字及右侧空白区域）：展开 / 收起子节点
 *
 * 通过事件委托挂在树容器上，按 data-key 找到节点后直接调用
 * el-tree 节点实例的 expand / collapse 切换状态。
 */
const handleDblClick = (evt: MouseEvent) => {
    const target = evt?.target as HTMLElement | null
    if (!target) { return }
    // 展开图标、复选框、标题插槽内的可交互元素保留原生双击行为
    if (target.closest('.el-tree-node__expand-icon, .el-checkbox, input, textarea, button, a, .el-button')) { return }
    const content = target.closest('.el-tree-node__content') as HTMLElement | null
    if (!content) { return }
    const rawKey = content.closest('.el-tree-node')?.getAttribute('data-key')
    if (!rawKey) { return }
    const data = getNodesList().find((n) => String(n[keyField.value]) === rawKey)
    if (!data) { return }
    const node = treeRef.value?.getNode?.(data[keyField.value])
    if (!node || node.isLeaf) { return }
    if (node.expanded) {
        node.collapse()
    } else {
        node.expand()
    }
}

const handleExpand = (data: any, _node: any, _comp: any, evt: MouseEvent) => {
    const key = data?.[keyField.value]
    if (!expandedKeys.value.includes(key)) {
        expandedKeys.value = [...expandedKeys.value, key]
    }
    emit('expand', evt, data)
}

const handleCollapse = (data: any) => {
    const key = data?.[keyField.value]
    expandedKeys.value = expandedKeys.value.filter((k) => k !== key)
}

/**
 * 拖拽排序（兼容原 zTree onDrop）
 *
 * 旧回调收到拖拽节点数组（带新 p_id / sort），由业务页调接口保存顺序。
 * 这里把 el-tree 的 node-drop 参数换算成同样的结构。
 */
const handleDrop = (draggingNode: any, dropNode: any, dropType: 'before' | 'after' | 'inner') => {
    const dragged = draggingNode?.data
    if (!dragged) { return }
    const parentKey = dropType === 'inner' ? dropNode.data?.[keyField.value] : dropNode.data?.p_id
    const siblings = draggingNode.parent?.childNodes
        ? draggingNode.parent.childNodes.map((n: any) => n.data)
        : treeData.value
    const sort = siblings.findIndex((n: any) => n?.[keyField.value] === dragged[keyField.value])
    const moved = { ...dragged, p_id: parentKey, sort: sort < 0 ? 0 : sort }
    emit('drop', [moved], dropNode?.data)
}

// -------- 供父组件调用的实例方法 --------
const getTreeObj = () => ({
    getNodes: () => treeData.value,
    getCheckedNodes: () => collectCheckedNodes(),
    getSelectedNodes: () => {
        const current = treeRef.value?.getCurrentNode?.()
        if (current) { return [current] }
        const all = getNodesList()
        return selectedKeys.value
            .map((k) => findByKey(all, keyField.value, k))
            .filter(Boolean)
    },
    selectNode: (node: TreeNode) => {
        const key = node[keyField.value]
        selectedKeys.value = [key]
        treeRef.value?.setCurrentKey?.(key)
    },
    checkNode: (node: TreeNode, checked = true) => {
        const key = node[keyField.value]
        treeRef.value?.setChecked?.(key, checked, false)
        const set = new Set(checkedKeys.value)
        if (checked) { set.add(key) } else { set.delete(key) }
        checkedKeys.value = [...set]
    },
    /** 兼容 zTree：全选 / 清空所有勾选（业务页 reload 前会调用 checkAllNodes(false)） */
    checkAllNodes: (checked: boolean) => {
        const ids = checked ? getNodesList().map((n) => n[keyField.value]) : []
        setCheckedKeys(ids)
    },
    /** 展开指定 key 的节点：展开范围完全由调用方决定 */
    expandKeys: (keys: any[]) => setExpandedKeys(keys),
    updateNode: () => { /* 数据驱动，重设 treeData 即可 */ },
    addNodes: (parent: TreeNode | null, nodes: TreeNode[]) => {
        const target = parent?.children ?? treeData.value
        target.push(...nodes)
    },
    removeNode: (node: TreeNode) => {
        removeByKey(treeData.value, keyField.value, node[keyField.value])
    }
})

const setCheckedKeys = (ids: any[]) => {
    checkedKeys.value = [...ids]
    nextTick(() => {
        treeRef.value?.setCheckedKeys?.(checkedKeys.value)
        emit('check', null, collectCheckedNodes())
    })
}

/** 展开指定 key 的节点（通用能力，组件自身不内置默认展开规则） */
const setExpandedKeys = (keys: any[] = []) => {
    expandedKeys.value = [...keys]
    nextTick(() => {
        keys.forEach((key) => {
            treeRef.value?.getNode?.(key)?.expand?.()
        })
    })
}

// -------- 数据同步 --------
watch(() => props.treeNodes, (val) => {
    treeData.value = buildTree(val, keyField.value)
    nextTick(() => {
        // 数据重建后 default-* 不会重新生效，用实例方法补一次
        if (checkedKeys.value.length > 0) {
            treeRef.value?.setCheckedKeys?.(checkedKeys.value)
        }
    })
    props.onRenderCompleted()
}, { deep: true })

onMounted(() => {
    props.init({ getZTreeObj: getTreeObj, getNodesList, checkNodes: setCheckedKeys, expandKeys: setExpandedKeys })
    props.onRenderCompleted()
})

// 卸载时通知父组件，保持旧行为
onUnmounted(() => {
    emit('destroy')
})

defineExpose({
    getTreeObj,
    getNodesList,
    getCheckedNodes: collectCheckedNodes,
    checkNodes: setCheckedKeys,
    setCheckedKeys,
    treeData
})
</script>

<style scoped>
.c-tree {
    width: 100%;
    overflow: auto;
    /* 避免快速点击/双击展开节点时选中节点文字 */
    user-select: none;
    -webkit-user-select: none;
}

/* 选中节点高亮：背景沿用 Element Plus 主色浅底，文字统一使用选中态文字色 */
.c-tree :deep(.el-tree-node.is-current > .el-tree-node__content) {
    background-color: var(--el-color-primary-light-9, #ecf5ff);
    color: var(--app-selected-text, rgb(24, 144, 255));
}

.c-tree :deep(.el-tree-node.is-current > .el-tree-node__content .el-tree-node__label) {
    color: var(--app-selected-text, rgb(24, 144, 255));
}
</style>
