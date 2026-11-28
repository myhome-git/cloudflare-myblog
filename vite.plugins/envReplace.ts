/**
 * 自定义 Vite 插件：只在应用代码中替换 process.env.*，不影响 node_modules
 * 避免使用 Vite 的 define 配置全局替换导致 esbuild 处理 node_modules 时出错
 */
export function envReplacePlugin(env: Record<string, string>) {
  return {
    name: 'env-replace',
    transform(code: string, id: string) {
      // 跳过 node_modules
      if (id.includes('node_modules')) return

      // 替换 process.env.NODE_ENV
      let result = code.replace(/process\.env\.NODE_ENV/g, JSON.stringify(process.env.NODE_ENV || 'development'))

      // 替换其他非 VITE_ 前缀的环境变量
      for (const [key, value] of Object.entries(env)) {
        if (!key.startsWith('VITE_')) {
          result = result.replace(new RegExp(`process\\.env\\.${key}`, 'g'), JSON.stringify(value))
        }
      }

      return result
    }
  }
}
