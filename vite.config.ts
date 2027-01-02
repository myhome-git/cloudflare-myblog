import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
// @ts-ignore
import scriptHook from './vite.plugins/scriptHook.js'
import { multiPagePlugin } from './vite.plugins/multipage.js'
import { envReplacePlugin } from './vite.plugins/envReplace.js'
import autoImportPlugin from './vite.plugins/autoImport.js'
import buildVersionPlugin, { computeBuildVersion } from './vite.plugins/buildVersion.js'
import rollupOptions from './vite.plugins/build/rollupOptions.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
    // 加载环境变量
    const env = loadEnv(mode, process.cwd(), '')

    const versionEnv = {
        API_PATH: env.API_PATH || '',
        SYSTEM_NAME: env.SYSTEM_NAME || ''
    }
    // 构建版本号：源码输入内容哈希，注入 __APP_VERSION__ 并生成 dist/version（JSON）
    const buildVersion = computeBuildVersion(versionEnv)

    return {
        plugins: [
            vue(),
            vueJsx(),
            // vueDevTools(),  // 临时禁用，排查 LINE 浏览器卡死问题
            scriptHook(env),
            multiPagePlugin,
            envReplacePlugin(env),
            autoImportPlugin(),
            buildVersionPlugin(versionEnv, buildVersion)
        ],
        // 不使用 define 注入 process.env.*，改用自定义插件 envReplacePlugin 来避免影响 node_modules
        define: {},
        resolve: {
            alias: {
                '@': fileURLToPath(new URL('./src', import.meta.url))
            },
        },
        server: {
            allowedHosts: true,
            proxy: {
                '/api': {
                    // 本地联调时用 PROXY_TARGET 指向 wrangler dev（如 http://127.0.0.1:8787）
                    target: env.PROXY_TARGET,
                    changeOrigin: true,
                    rewrite: (path) => path.replace(/^\/api/, '/api')
                }
            }
        },
        publicDir: 'public', //编译时将public一起编译
        build: {
            rollupOptions: rollupOptions,
            // 产物目录：`npm run build` 走 Vite 默认 dist/（不入库，.gitignore 已忽略 /dist）。
            // release/ 是**手动维护**的发布目录：产物手动贴入后提交，任何脚本都不再生成它；
            // dev、CI、hook 也不会自动构建（见 AGENTS.md §5 红线）
            emptyOutDir: true,
            // 移除生产环境中的 console 语句
            terserOptions: {
                compress: {
                    drop_console: ['log', 'info', 'debug', 'trace'],
                    drop_debugger: true,
                    pure_funcs: ['console.log', 'console.info', 'console.debug', 'console.trace']
                },
                mangle: true,
                format: {
                    comments: false
                }
            },
            minify: 'terser'
        },
    }
})