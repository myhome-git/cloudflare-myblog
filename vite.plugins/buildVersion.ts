import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative, resolve } from 'node:path'
import type { Plugin } from 'vite'

const TEXT_EXTENSIONS = new Set([
    '.js', '.ts', '.vue', '.json', '.html', '.css', '.less', '.md', '.txt', '.svg', '.yml', '.yaml'
])

function collectFiles(target: string, files: string[] = []) {
    if (!existsSync(target)) { return files }
    const stat = statSync(target)
    if (stat.isFile()) {
        files.push(target)
        return files
    }
    const entries = readdirSync(target, { withFileTypes: true })
        .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    entries.forEach((entry) => {
        if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') {
            return
        }
        collectFiles(join(target, entry.name), files)
    })
    return files
}

function readContent(file: string) {
    const buffer = readFileSync(file)
    if (!TEXT_EXTENSIONS.has(extname(file).toLowerCase())) {
        return buffer
    }
    // 文本统一换行，避免 Windows/Linux 换行差异导致同一源码哈希不同
    return buffer.toString('utf8').replace(/\r\n/g, '\n')
}

export function computeBuildVersion(env: Record<string, string> = {}) {
    const root = process.cwd()
    const targets = ['src', 'index.html', 'public', 'vite.config.ts', 'vite.plugins', 'package.json']
    const files: string[] = []
    targets.forEach((target) => collectFiles(resolve(root, target), files))

    const hash = createHash('sha256')
    files.forEach((file) => {
        const relativePath = relative(root, file).replace(/\\/g, '/')
        hash.update(relativePath)
        hash.update('\0')
        hash.update(readContent(file))
        hash.update('\0')
    })
    Object.keys(env).sort().forEach((key) => {
        hash.update(`${key}=${env[key] ?? ''}\0`)
    })
    return hash.digest('hex').slice(0, 12)
}

function buildVersionHtml(version: string) {
    return [
        '<!doctype html>',
        '<html lang="zh-CN">',
        '<head>',
        '<meta charset="utf-8">',
        `<meta name="build-version" content="${version}">`,
        '<title>Build Version</title>',
        '</head>',
        `<body>${version}</body>`,
        '</html>',
        ''
    ].join('\n')
}

/** 构建期计算输入内容哈希，注入 __APP_VERSION__ 并生成 dist/version.html */
export default function buildVersionPlugin(
    env: Record<string, string> = {},
    version: string = computeBuildVersion(env)
): Plugin {
    const plugin: Plugin = {
        name: 'build-version',
        config() {
            return {
                define: {
                    __APP_VERSION__: JSON.stringify(version)
                }
            }
        },
        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                const pathname = (req.url || '').split('?')[0]
                if (pathname !== '/version.html') {
                    next()
                    return
                }
                res.statusCode = 200
                res.setHeader('Content-Type', 'text/html; charset=utf-8')
                res.setHeader('Cache-Control', 'no-cache, no-transform')
                res.end(buildVersionHtml(version))
            })
        },
        generateBundle() {
            this.emitFile({
                type: 'asset',
                fileName: 'version.html',
                source: buildVersionHtml(version)
            })
        }
    }
    return plugin
}
