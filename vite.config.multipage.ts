import { resolve, dirname } from 'path';
import { existsSync, mkdirSync, copyFileSync } from 'fs';
import { fileURLToPath } from 'url';

// 获取当前文件的目录路径
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 引入路由文件
import { indexConf } from './src/router/index.config';

// 在构建完成后复制index.html到各个目录（产物目录与 vite.config.ts 的 build.outDir 保持一致：release）
function copyHtmlFiles() {
  // 确保 release 目录存在
  const distDir = resolve(__dirname, 'release');
  if (!existsSync(distDir)) {
    console.error('[multi-page] release directory does not exist');
    return;
  }

  // 源文件路径
  const sourcePath = resolve(distDir, 'index.html');
  if (!existsSync(sourcePath)) {
    console.error('[multi-page] release index.html file does not exist');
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
  closeBundle() {
    copyHtmlFiles();
  }
};

export { multiPagePlugin };
