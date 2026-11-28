import Grid from './src/index.vue'
export { Grid }
export function setupGrid(app, name = 'c-grid') {
    app.component(name, Grid)
}
