import Tree from './src/index.vue'
export { Tree }
export function setupTree(app, name = 'c-tree') {
    app.component(name, Tree)
}
