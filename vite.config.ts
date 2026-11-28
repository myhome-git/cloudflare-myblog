import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
// @ts-ignore
import redefineConsole from './redefine-console-plugin.js'
import { multiPagePlugin } from './vite.config.multipage.js'
import { envReplacePlugin } from './vite-plugin-env-replace.js'
import AutoImport from "unplugin-auto-import/vite"

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // 加载环境变量；API_PATH / SYSTEM_NAME 给默认值，避免缺 .env.* 时替换落空
  const env = {
    API_PATH: '/api',
    SYSTEM_NAME: 'MyBlog',
    ...loadEnv(mode, process.cwd(), '')
  }

  return {
    plugins: [
      vue(),
      vueJsx(),
      // vueDevTools(),  // 临时禁用，排查 LINE 浏览器卡死问题
      redefineConsole(),
      multiPagePlugin,
      envReplacePlugin(env),
      AutoImport({
        imports: ["vue", "vue-router"],
        dts: "./src/auto-imports.d.ts",
        eslintrc: {
          enabled: true,
          filepath: './.eslintrc-auto-import.json',
          globalsPropValue: true
        }
      })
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
          // 本地联调时用 PROXY_TARGET 指向 wrangler dev（如 http://127.0.0.1:8787），
          // 不配置则回退线上接口
          target: process.env.PROXY_TARGET,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, '/api')
        }
      }
    },
    publicDir: 'public', //编译时将public一起编译
    build: {
      // 产物目录：`npm run build` 走 Vite 默认 dist/（不入库，.gitignore 已忽略 /dist）；
      // 发版用 `npm run release`（vite build --outDir release）产出入库的 release/。
      // 两者都只由手动命令生成，dev、CI、hook 都不会自动构建（见 AGENTS.md §5 红线）
      emptyOutDir: true,
      rollupOptions: {
        output: {
          manualChunks: function(id) {
            // Vite 动态 import 预加载 helper 并入已在首屏的 chunk-vue（避免落入 chunk-md 等按需 chunk 导致被全局 preload）
            if (id.includes('preload-helper')) return 'chunk-vue'
            if (!id.includes('node_modules')) return

            // 统一路径分隔符，兼容 Windows 反斜杠与 Linux 斜杠
            const uid = id.split('\\').join('/')
            const inNode = (p) => uid.includes('node_modules/' + p + '/')

            // Vue 全家桶（vue / vue-router / pinia / @vueuse）
            if (inNode('vue') || inNode('@vue') || inNode('vue-router') || inNode('pinia') || inNode('@vueuse')) return 'chunk-vue'
            // @ant-design/icons-vue 不参与手动分组：静态显式导入的图标随使用方打包，sider/icon 页等动态全量导入自动形成懒加载 chunk
            if (inNode('@ant-design/icons-vue')) return
            // Ant Design Vue（其余 @ant-design/* 如 cssinjs、icons-svg 仍随 antd）
            if (inNode('ant-design-vue') || inNode('@ant-design')) return 'chunk-antd'
            // vxe 表格系列（vxe-table / vxe-pc-ui / @vxe-ui/core / xe-utils / dom-zindex，自包含依赖簇）
            if (inNode('@vxe-ui') || inNode('vxe-table') || inNode('vxe-pc-ui') || inNode('xe-utils') || inNode('dom-zindex')) return 'chunk-vxe'
            // markdown 编辑器（仅 md-editor-v3 及其内核,不含 @babel/runtime 共享 helpers）
            if (inNode('md-editor-v3') || inNode('@codemirror') || inNode('@lezer')) return 'chunk-md'
            // 图表（echarts / zrender 必须整簇同 chunk）
            if (inNode('echarts') || inNode('zrender')) return 'chunk-echarts'
            // 其余零散依赖（axios / lodash / uuid 等）
            return 'chunk-vendor'
          }
        }
      },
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