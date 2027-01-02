import type { App } from 'vue'
import { setupGrid } from './Grid'
import { setupForm } from './Form'
import { setupTable } from './Table'
import { setupTableAction } from './TableAction'
import { dynamicApp } from '@/hooks/useModal'
import { setupTree } from './Tree'
import { setupButton } from './Button'
import { setupCardShell } from './CardShell'
import setupMarkdownEditor from './MarkdownEditor'

// import './style.scss'
export function setupComponents(app: App) {
    setupForm(app)
    setupGrid(app)
    setupTable(app)
    setupTableAction(app)
    setupTree(app)
    setupButton(app)
    setupCardShell(app)
    setupMarkdownEditor(app)
    // 注册动态模态框组件
    app.component('DynamicApp', dynamicApp)
}

export default setupComponents
