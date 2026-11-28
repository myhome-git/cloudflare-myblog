// Vite 插件：构建完成后把 index.html 里的占位标签替换成真正的 hook 脚本。
// 只搬了文件位置，逻辑与原来的 redefine-console-plugin.js 一致。
import fs from 'fs';
import path from 'path';

export default function scriptHookPlugin() {
  return {
    name: 'script-hook',
    transformIndexHtml(html) {
      // 只在生产环境（打包时）执行，开发环境不执行
      if (process.env.NODE_ENV === 'production') {
        // 定义要插入的脚本内容
        return html.replace(
          '<script name="insert-before"></script>',
          `<script src="/web.loader.hook.insert.before.js"></script>`
        ).replace(
          '<script name="insert-after"></script>',
          `<script src="/web.loader.hook.insert.after.js"></script>`
        );
      }
      // 开发环境直接返回原始html
      return html;
    }
  };
}
