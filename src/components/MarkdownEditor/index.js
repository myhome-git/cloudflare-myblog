const Markdown = defineAsyncComponent(() => import('./src/Index.vue'))
const MarkdownPreview = defineAsyncComponent(() => import('./src/Preview.vue'))
export { Markdown, MarkdownPreview }
export default function(app) {
    // eslint-disable-next-line vue/component-definition-name-casing
    app.component('c-markdown', Markdown)
    // eslint-disable-next-line vue/component-definition-name-casing
    app.component('c-markdown-preview', MarkdownPreview)
}
