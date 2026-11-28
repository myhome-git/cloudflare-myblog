import Form from './src/index.vue'
export { Form }
export function setupForm(app, name = 'c-form') {
    app.component(name, Form)
}
