/**
 * 构建期往 index.html 注入页面标题（主题预置脚本已内联在 index.html，不再注入外部脚本）。
 *
 * 用 Vite 官方的 transformIndexHtml 注入，index.html 里不再保留任何占位标签。
 */
export default function scriptHookPlugin(env = {}) {
    /**
     * 必须经由带 JSDoc 类型注解的变量返回，不能直接 return 对象字面量：
     * 直接 return 时注解不生效，injectTo 的字面量会被推断成 string，
     * 与 Vite 的 'pre' | 'post' | 'head' | 'head-prepend' | ... 联合类型不兼容，
     * vite.config.ts 里 defineConfig 就会报 TS2769。
     * @type {import('vite').Plugin}
     */
    const plugin = {
        name: 'script-hook',
        transformIndexHtml: {
            order: 'pre',
            handler: () => ([
                {
                    tag: 'title',
                    children: env.SYSTEM_NAME ?? '',
                    injectTo: 'head'
                }
            ])
        }
    }
    return plugin
}
