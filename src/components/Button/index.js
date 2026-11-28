import Form from './src/index.vue'
export { Form }
export function setupButton(app, name = 'c-button') {
    app.component(name, Form)
}
