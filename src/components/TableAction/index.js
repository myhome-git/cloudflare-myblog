import TableAction from './src/index.vue'
export { TableAction }
export function setupTableAction(app, name = 'c-table-action') {
    app.component(name, TableAction)
}