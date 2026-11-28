import AutoImport from 'unplugin-auto-import/vite'

// 自动导入 vue / vue-router 的 API，并生成类型声明
// 注意：dts / filepath 相对 Vite 项目根目录解析，与本源文件位置无关
export default function autoImportPlugin() {
    return AutoImport({
        imports: ['vue', 'vue-router'],
        dts: './src/auto-imports.d.ts',
        eslintrc: {
            enabled: true,
            filepath: './.eslintrc-auto-import.json',
            globalsPropValue: true
        }
    })
}
