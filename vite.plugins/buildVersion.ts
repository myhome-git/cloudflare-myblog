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

/** 时间戳格式化为北京时间（UTC+8）YYYY-MM-DD HH:mm:ss，不随构建机时区变化 */
function formatBeijingTime(timestamp: number) {
    const date = new Date((timestamp + 8 * 3600) * 1000)
    const pad = (value: number) => String(value).padStart(2, '0')
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`
}

/** 版本文件内容：JSON，build_timestamp 为 Unix 秒，build_time 为北京时间字符串 */
function buildVersionJson(version: string, buildTimestamp: number) {
    return `${JSON.stringify({ version, build_timestamp: buildTimestamp, build_time: formatBeijingTime(buildTimestamp) })}\n`
}

/** 构建期计算输入内容哈希，注入 __APP_VERSION__ 并生成 dist/version（无后缀，避免 Pages Pretty URLs 重定向） */
export default function buildVersionPlugin(
    env: Record<string, string> = {},
    version: string = computeBuildVersion(env)
): Plugin {
    const content = buildVersionJson(version, Math.floor(Date.now() / 1000))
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
                if (pathname !== '/version') {
                    next()
                    return
                }
                res.statusCode = 200
                res.setHeader('Content-Type', 'application/json; charset=utf-8')
                res.setHeader('Cache-Control', 'no-cache, no-transform')
                res.end(content)
            })
        },
        generateBundle() {
            this.emitFile({
                type: 'asset',
                fileName: 'version',
                source: content
            })
        }
    }
    return plugin
}
