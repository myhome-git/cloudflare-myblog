/** @type {import('rollup').RollupOptions} */
export default {
    output: {
        manualChunks: function (id) {
            // Vite 动态 import 预加载 helper 并入已在首屏的 chunk-vue（避免落入 chunk-md 等按需 chunk 导致被全局 preload）
            if (id.includes('preload-helper')) return 'chunk-vue'
            if (!id.includes('node_modules')) return

            // 统一路径分隔符，兼容 Windows 反斜杠与 Linux 斜杠
            const uid = id.split('\\').join('/')
            const inNode = (p) => uid.includes('node_modules/' + p + '/')

            // Vue 全家桶（vue / vue-router / pinia / @vueuse）
            if (inNode('vue') || inNode('@vue') || inNode('vue-router') || inNode('pinia') || inNode('@vueuse')) return 'chunk-vue'
            // @ant-design/icons-vue 不参与手动分组：静态显式导入的图标随使用方打包，动态全量导入自动形成懒加载 chunk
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
}
