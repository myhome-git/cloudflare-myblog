import { defineAsyncComponent, defineComponent, h } from 'vue'
import { ensureVxe } from './ensureVxe'

// 表格加载占位：撑住容器高度，避免异步组件到位前后高度塌陷
const tableLoading = defineComponent({
    name: 'CTableLoading',
    render() {
        return h(
            'div',
            {
                style: {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '100%',
                    height: '100%',
                    minHeight: '160px',
                    fontSize: '14px',
                    color: 'var(--app-text-dim, rgba(0, 0, 0, 0.45))',
                    background: 'var(--app-surface, #fff)'
                }
            },
            '表格加载中…'
        )
    }
})

// setupTable 注入的应用实例：async loader 在模板渲染时才执行，此时必然已赋值
let app = null

/**
 * 表格组件按需加载：vxe 内核（约 1MB JS + 两份样式）先就绪，
 * 再加载组件本体，保证渲染时 vxe-grid 等全局组件已注册。
 */
const Table = defineAsyncComponent({
    loader: async() => {
        await ensureVxe(app)
        return (await import('./src/index.vue')).default
    },
    loadingComponent: tableLoading,
    delay: 200
})

export { Table }

export function setupTable(targetApp, name = 'c-table') {
    app = targetApp
    targetApp.component(name, Table)
}
