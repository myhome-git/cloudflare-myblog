import { resolve } from 'path';
import { existsSync, mkdirSync, copyFileSync } from 'fs';

// 引入路由文件
import { indexConf } from '../src/router/index.config';

// 在构建完成后复制index.html到各个目录（产物目录取 Vite 解析后的 build.outDir：
// `npm run build` → dist/，`npm run release`（--outDir release）→ release/，不再写死）
let outDir = '';

function copyHtmlFiles(distDir: string) {
  // 确保产物目录存在
  if (!existsSync(distDir)) {
    console.error(`[multi-page] output directory does not exist: ${distDir}`);
    return;
  }

  // 源文件路径
  const sourcePath = resolve(distDir, 'index.html');
  if (!existsSync(sourcePath)) {
    console.error(`[multi-page] index.html does not exist in: ${distDir}`);
    return;
  }

  // 复制HTML文件的函数
  function copyFiles(list: any, parentPath: string = '') {
    list.forEach((element: any) => {
      // 跳过通配符路由和动态路由，不需要为它们生成HTML文件
      if (element.path && element.path.includes(':')) {
        return;
      }

      // 计算路由路径
      const routePath = `${parentPath}${element.path}`.replace(/\/+/g, '/');

      if (routePath !== '/') {
        // 为非根路径创建对应的目录
        const cleanPath = routePath.replace(/^\//, ''); // 移除开头的斜杠
        const dirPath = resolve(distDir, cleanPath);

        // 创建目录
        if (!existsSync(dirPath)) {
          mkdirSync(dirPath, { recursive: true });
        }

        // 复制HTML文件
        const htmlPath = resolve(dirPath, 'index.html');
        copyFileSync(sourcePath, htmlPath);
        // console.log(`[multi-page] Created file: ${htmlPath}`);
      }

      // 递归处理子路由
      if (element.children) {
        copyFiles(element.children, routePath === '/' ? '' : routePath);
      }
    });
  }

  // 为每个路由配置复制HTML文件
  copyFiles(indexConf, '');
}

// 创建一个Vite插件来在构建完成后复制HTML文件
const multiPagePlugin = {
  name: 'vite-plugin-multi-page',
  // 在配置解析完成后取最终产物目录（CLI --outDir 会覆盖配置，这里拿到的已是覆盖后的值）
  configResolved(config: any) {
    outDir = resolve(config.root, config.build.outDir);
  },
  closeBundle() {
    copyHtmlFiles(outDir);
  }
};

export { multiPagePlugin };
