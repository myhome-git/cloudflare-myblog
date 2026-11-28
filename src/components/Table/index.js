import Table from './src/index.vue'
export { Table }

import VxeUIAll from 'vxe-pc-ui'
import 'vxe-pc-ui/lib/style.css'
import VxeUITable from 'vxe-table'
import 'vxe-table/lib/style.css'
import zhCN from 'vxe-table/lib/locale/lang/zh-CN'

// 设置语言包
VxeUIAll.VxeUI.setLanguage('zh-CN')
VxeUIAll.VxeUI.setI18n('zh-CN', zhCN)
export function setupTable(app, name = 'c-table') {
    app.use(VxeUIAll)
    app.use(VxeUITable)
    app.component(name, Table)
}
