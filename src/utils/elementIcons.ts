import { defineAsyncComponent, markRaw, type Component } from 'vue'

/**
 * antd 图标名 → Element Plus 图标名
 *
 * 背景：后端菜单的 iconName 目前是 antd 命名（如 HomeOutlined），
 * 侧边栏与首页按名动态取图标。迁移到 Element Plus 后先在前端兜住这层映射。
 *
 * 约定：
 *   - 命中映射 → 取 @element-plus/icons-vue 中对应组件
 *   - 未命中   → 直接按原名尝试（后端若已改成 Element 名也能用）
 *   - 取不到   → 由 `mod.Menu` 兜底，不报错、不空白
 */
const ANT_TO_ELEMENT: Record<string, string> = {
    ApartmentOutlined: 'OfficeBuilding',
    AppstoreOutlined: 'Grid',
    BellOutlined: 'Bell',
    BookOutlined: 'Notebook',
    BulbFilled: 'Sunny',
    BulbOutlined: 'Moon',
    CloseOutlined: 'Close',
    CloudUploadOutlined: 'UploadFilled',
    DatabaseOutlined: 'Coin',
    DeleteOutlined: 'Delete',
    DesktopOutlined: 'Monitor',
    DownloadOutlined: 'Download',
    DownOutlined: 'ArrowDown',
    EditOutlined: 'Edit',
    EyeOutlined: 'View',
    FileOutlined: 'Document',
    FileTextOutlined: 'Document',
    InfoCircleOutlined: 'InfoFilled',
    FullscreenExitOutlined: 'FullScreen',
    FullscreenOutlined: 'FullScreen',
    HomeOutlined: 'House',
    KeyOutlined: 'Key',
    LayoutOutlined: 'Grid',
    LinkOutlined: 'Link',
    LoginOutlined: 'List',
    LogoutOutlined: 'SwitchButton',
    MenuFoldOutlined: 'Fold',
    MenuUnfoldOutlined: 'Expand',
    MoreOutlined: 'More',
    NotificationOutlined: 'Bell',
    PauseCircleOutlined: 'VideoPause',
    PlayCircleOutlined: 'VideoPlay',
    PlusOutlined: 'Plus',
    ProfileOutlined: 'Tickets',
    RadarChartOutlined: 'Aim',
    ReloadOutlined: 'Refresh',
    RollbackOutlined: 'RefreshLeft',
    SearchOutlined: 'Search',
    SettingOutlined: 'Setting',
    UploadOutlined: 'Upload',
    UserOutlined: 'User'
}

/** 按名字缓存异步组件，避免同一图标重复 import */
const cache = new Map<string, Component>()

/** 按 antd 名（或 Element 名）解析出异步图标组件；无法解析返回 null */
export function resolveElementIcon(name?: string | null): Component | null {
    if (!name) { return null }
    const elementName = ANT_TO_ELEMENT[name] || name
    const cached = cache.get(elementName)
    if (cached) { return cached }
    /**
     * markRaw 是必需的：调用方用 reactive() 装菜单数据，深层代理会把组件对象
     * 一起包成 Proxy，触发 Vue 告警「Component was made a reactive object」。
     */
    const icon = markRaw(defineAsyncComponent(() =>
        import('@element-plus/icons-vue').then((mod) => {
            const icons = mod as unknown as Record<string, Component>
            return icons[elementName] || mod.Menu
        })
    ))
    cache.set(elementName, icon)
    return icon
}
