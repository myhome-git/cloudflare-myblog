// 权限管理 - 单例模式
// 用于全局设置和获取用户权限
import { reactive } from 'vue'
import { isValidValue } from '@/utils/utils'

// 模块级响应式状态（单例）
const permissionState = reactive({
    // 路由权限：{ route_id: { add: true, edit: true } }
    routePermissions: {},
    // 原始权限数据（与 routePermissions 同结构，保留原始拷贝）
    rawData: {}
})

/**
 * 设置路由权限
 * @param {Object} routePermissions - 路由权限对象，如 { ROUTE_ERP_BUMEN: { add: true, edit: true } }
 */
export function setPermission(routePermissions) {
    if (typeof routePermissions === 'object' && routePermissions !== null) {
        permissionState.routePermissions = routePermissions
        permissionState.rawData = routePermissions
    }
}

/**
 * 获取指定路由的权限对象
 * @param {string} routeId - 路由 ID，如 'ROUTE_ERP_BUMEN'
 * @returns {Object} 权限对象，如 { add: true, edit: true }
 */
export function getPermission(routeId) {
    if(!isValidValue(permissionState.routePermissions[routeId])){
        console.error('未找到路由权限')
        return {}
    }
    return permissionState.routePermissions[routeId]
}

/**
 * 检查指定路由是否有指定的操作权限
 * @param {string} routeId - 路由 ID
 * @param {string} action - 操作名，如 'add', 'edit', 'remove'
 * @returns {boolean} 是否有该操作权限
 */
export function hasPermission(routeId, action) {
    const permissions = permissionState.routePermissions[routeId] || {}
    return permissions[action] === true
}

/**
 * 检查路由是否有访问权限（存在任何权限即视为有访问权限）
 * @param {string} routeId - 路由 ID
 * @returns {boolean} 是否有该路由的访问权限
 */
export function checkPermission(routeId) {
    const permissions = permissionState.routePermissions[routeId] || {}
    return Object.keys(permissions).length > 0
}

/**
 * 获取所有权限数据
 * @returns {Object} 权限状态对象
 */
export function getAllPermissions() {
    return {
        routePermissions: { ...permissionState.routePermissions },
        rawData: { ...permissionState.rawData }
    }
}

/**
 * 清除所有权限
 */
export function clearPermission() {
    permissionState.routePermissions = {}
    permissionState.rawData = {}
}

// 同时支持默认导出（对象方式），如：usePermission.getPermission('xxx')
export default {
    setPermission,
    getPermission,
    hasPermission,
    checkPermission,
    getAllPermissions,
    clearPermission
}