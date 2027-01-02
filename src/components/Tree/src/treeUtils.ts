/**
 * c-tree 的纯数据工具
 *
 * 只处理「节点数组 → 树」的转换，与组件渲染无关。
 */

export interface TreeNode {
    id?: string | number
    p_id?: string | number
    name?: string
    title?: string
    children?: TreeNode[]
    disabled?: boolean
    [key: string]: unknown
}

/**
 * 扁平数据（id / p_id）组装为树
 *
 * 已经是嵌套结构的（任一节点带非空 children）原样返回，
 * 避免把后端返回的树再套一层。
 */
export function buildTree(list: TreeNode[], keyField: string): TreeNode[] {
    if (!Array.isArray(list) || list.length === 0) { return [] }
    const hasChildren = list.some((n) => Array.isArray(n.children) && n.children.length > 0)
    if (hasChildren) { return list }

    const keyOf = (n: TreeNode) => n[keyField] as string | number
    const map = new Map<string | number, TreeNode>()
    list.forEach((n) => { map.set(keyOf(n), { ...n, children: [] }) })

    const roots: TreeNode[] = []
    list.forEach((n) => {
        const self = map.get(keyOf(n))!
        const parentId = n.p_id
        const parent = parentId !== undefined && parentId !== null ? map.get(parentId) : undefined
        if (parent && parent !== self) {
            parent.children!.push(self)
        } else {
            roots.push(self)
        }
    })
    // 清理空 children，避免组件渲染多余展开箭头
    map.forEach((n) => { if (n.children && n.children.length === 0) { delete n.children } })
    return roots
}

/** 深度优先展开为节点列表（含所有层级） */
export function flatten(nodes: TreeNode[], out: TreeNode[] = []): TreeNode[] {
    nodes.forEach((n) => {
        out.push(n)
        if (n.children && n.children.length > 0) { flatten(n.children, out) }
    })
    return out
}

/** 按唯一键在节点列表里反查节点（找不到返回 undefined） */
export function findByKey(list: TreeNode[], keyField: string, key: unknown): TreeNode | undefined {
    return list.find((n) => n[keyField] === key)
}

/** 按唯一键从树中删除节点（递归，返回是否删到） */
export function removeByKey(list: TreeNode[], keyField: string, key: unknown): boolean {
    const idx = list.findIndex((n) => n[keyField] === key)
    if (idx > -1) {
        list.splice(idx, 1)
        return true
    }
    return list.some((n) => n.children && removeByKey(n.children, keyField, key))
}
