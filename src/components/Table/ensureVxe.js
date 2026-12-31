/**
 * vxe 表格内核按需加载。
 *
 * 改造前 vxe-pc-ui / vxe-table 及其两份 style.css 都在 Table/index.js 顶层静态引入，
 * 导致 chunk-vxe（约 1MB）与配套 CSS 进入首屏预载。改为首次渲染表格时才动态加载，
 * 组件注册与语言包设置都在组件挂载前完成，行为与静态引入一致。
 */
let vxeReady = null
let vxeModules = null
// 多应用（主应用、上传遮罩等独立 createApp）分别注册一次，避免重复 use
const registeredApps = new WeakSet()

export function ensureVxe(app) {
    if (!vxeReady) {
        vxeReady = (async() => {
            const [pcUi, table, locale] = await Promise.all([
                import('vxe-pc-ui'),
                import('vxe-table'),
                import('vxe-table/lib/locale/lang/zh-CN'),
                import('vxe-pc-ui/lib/style.css'),
                import('vxe-table/lib/style.css')
            ])
            const VxeUIAll = pcUi.default ?? pcUi
            const VxeUITable = table.default ?? table
            const zhCN = locale.default ?? locale

            // 语言包必须在组件渲染前设置，否则内置文案会回退英文
            VxeUIAll.VxeUI.setLanguage('zh-CN')
            VxeUIAll.VxeUI.setI18n('zh-CN', zhCN)
            vxeModules = { VxeUIAll, VxeUITable }
        })()
        // chunk 加载失败时允许下次渲染重试，避免一次网络抖动把表格永久卡死
        vxeReady.catch(() => {
            vxeReady = null
        })
    }
    return vxeReady.then(() => {
        if (!app || !vxeModules || registeredApps.has(app)) {
            return
        }
        registeredApps.add(app)
        app.use(vxeModules.VxeUIAll)
        app.use(vxeModules.VxeUITable)
    })
}
