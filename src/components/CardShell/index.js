import CardShell from './src/index.vue'
export { CardShell }
export function setupCardShell(app, name = 'c-card-shell') {
    app.component(name, CardShell)
}
