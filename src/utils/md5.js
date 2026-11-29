/**
 * MD5 增量计算（纯 JavaScript，无依赖）
 *
 * 为什么自带实现：浏览器 WebCrypto 不支持 MD5，而文件去重的对象键要用
 * 与后端 toMd5 完全一致的摘要值；引入 spark-md5 只为这一个函数不值当。
 * 本文件与接口仓库 src/utils/crypto.js 的 MD5 部分同源，算法一致。
 *
 * 用法：
 *   const h = createMd5()
 *   h.update(chunk1)   // 可反复调用，逐片喂入，内存占用固定
 *   h.hex()            // 32 位小写十六进制
 */

// 每轮左移位数
const S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
]

// 常量表 K[i] = floor(2^32 * abs(sin(i + 1)))
const K = new Uint32Array(64)
for (let i = 0; i < 64; i++) {
    K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296)
}

/**
 * 对单个 64 字节分组执行 MD5 压缩函数
 * @param {Uint32Array} state 当前状态 [a, b, c, d]
 * @param {DataView} dv 指向 64 字节数据的视图
 * @param {number} offset 分组起始偏移
 */
function md5Block(state, dv, offset) {
    const M = new Uint32Array(16)
    for (let i = 0; i < 16; i++) {
        M[i] = dv.getUint32(offset + i * 4, true)
    }

    let A = state[0]
    let B = state[1]
    let C = state[2]
    let D = state[3]

    for (let i = 0; i < 64; i++) {
        let F, g
        if (i < 16) {
            F = (B & C) | (~B & D)
            g = i
        } else if (i < 32) {
            F = (D & B) | (~D & C)
            g = (5 * i + 1) % 16
        } else if (i < 48) {
            F = B ^ C ^ D
            g = (3 * i + 5) % 16
        } else {
            F = C ^ (B | ~D)
            g = (7 * i) % 16
        }

        F = (F + A + K[i] + M[g]) >>> 0
        A = D
        D = C
        C = B
        B = (B + ((F << S[i]) | (F >>> (32 - S[i])))) >>> 0
    }

    state[0] = (state[0] + A) >>> 0
    state[1] = (state[1] + B) >>> 0
    state[2] = (state[2] + C) >>> 0
    state[3] = (state[3] + D) >>> 0
}

/**
 * MD5 增量计算器
 *
 * 内部维护一个 64 字节的待处理缓冲区，凑满一组就压缩一次，
 * 因此无论文件多大，内存占用都是固定的。
 */
class Md5Hasher {
    constructor() {
        // 初始向量
        this.state = new Uint32Array([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476])
        // 未满 64 字节的遗留数据
        this.buffer = new Uint8Array(64)
        this.bufferLength = 0
        // 已处理的字节数（用于末尾的长度附加）
        this.totalLength = 0
        this.finished = false
    }

    /**
     * 喂入一段数据
     * @param {Uint8Array|ArrayBuffer} data
     * @returns {Md5Hasher} this，便于链式调用
     */
    update(data) {
        if (this.finished) {
            throw new Error('MD5 计算已完成，不能再 update')
        }
        const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
        this.totalLength += bytes.length

        let offset = 0

        // 先填满遗留缓冲区
        if (this.bufferLength > 0) {
            const need = 64 - this.bufferLength
            const take = Math.min(need, bytes.length)
            this.buffer.set(bytes.subarray(0, take), this.bufferLength)
            this.bufferLength += take
            offset += take

            if (this.bufferLength === 64) {
                md5Block(this.state, new DataView(this.buffer.buffer), 0)
                this.bufferLength = 0
            }
        }

        // 批量处理完整的 64 字节块
        if (offset + 64 <= bytes.length) {
            const blockCount = Math.floor((bytes.length - offset) / 64)
            const chunk = bytes.subarray(offset, offset + blockCount * 64)
            const dv = new DataView(chunk.buffer, chunk.byteOffset, chunk.byteLength)
            for (let i = 0; i < blockCount; i++) {
                md5Block(this.state, dv, i * 64)
            }
            offset += blockCount * 64
        }

        // 剩余不足 64 字节的留到下次
        if (offset < bytes.length) {
            this.buffer.set(bytes.subarray(offset), 0)
            this.bufferLength = bytes.length - offset
        }

        return this
    }

    /**
     * 结束计算并返回摘要
     * @returns {string} 32 位小写十六进制字符串
     */
    hex() {
        if (!this.finished) {
            this.finalize()
            this.finished = true
        }
        return this.hexValue
    }

    /**
     * 执行末尾填充并输出
     */
    finalize() {
        const totalBytes = this.totalLength
        const remain = this.bufferLength

        // 填充：补 0x80，再补 0 至长度 ≡ 56 (mod 64)，最后附 64 位小端消息长度
        const padLen = (((remain + 1 + 8) + 63) & ~63) >>> 0
        const padBytes = new Uint8Array(padLen)
        padBytes.set(this.buffer.subarray(0, remain), 0)
        padBytes[remain] = 0x80

        const dv = new DataView(padBytes.buffer)
        const bitLenLo = (totalBytes << 3) >>> 0
        const bitLenHi = Math.floor(totalBytes / 536870912) // totalBytes * 8 / 2^32
        dv.setUint32(padLen - 8, bitLenLo, true)
        dv.setUint32(padLen - 4, bitLenHi, true)

        for (let offset = 0; offset < padLen; offset += 64) {
            md5Block(this.state, dv, offset)
        }

        const out = new Uint8Array(16)
        const odv = new DataView(out.buffer)
        odv.setUint32(0, this.state[0], true)
        odv.setUint32(4, this.state[1], true)
        odv.setUint32(8, this.state[2], true)
        odv.setUint32(12, this.state[3], true)

        let hex = ''
        for (let i = 0; i < 16; i++) {
            hex += out[i].toString(16).padStart(2, '0')
        }
        this.hexValue = hex
        // 释放缓冲区
        this.buffer = new Uint8Array(0)
    }
}

/**
 * 创建一个 MD5 增量计算器
 * @returns {Md5Hasher}
 */
export function createMd5() {
    return new Md5Hasher()
}

/**
 * 计算字符串的 MD5
 * @param {string} [content]
 * @returns {string} 32 位小写十六进制字符串
 */
export function md5(content = '') {
    const hasher = new Md5Hasher()
    hasher.update(new TextEncoder().encode(content))
    return hasher.hex()
}

/**
 * 分片读取 File 并计算 MD5
 *
 * 逐片读取（默认 4MB），避免整个文件进内存；onProgress 回调用于进度条。
 * @param {File|Blob} file
 * @param {object} [options]
 * @param {number} [options.chunkSize] 每次读取字节数
 * @param {Function} [options.onProgress] (percent:number) => void，0~100
 * @returns {Promise<string>} 32 位小写十六进制字符串
 */
export async function md5OfFile(file, { chunkSize = 4 * 1024 * 1024, onProgress } = {}) {
    const hasher = new Md5Hasher()
    let offset = 0

    while (offset < file.size) {
        const end = Math.min(offset + chunkSize, file.size)
        const buffer = await file.slice(offset, end).arrayBuffer()
        hasher.update(new Uint8Array(buffer))
        offset = end
        if (typeof onProgress === 'function') {
            onProgress(Math.floor((offset / file.size) * 100))
        }
    }

    return hasher.hex()
}

export default {
    createMd5,
    md5,
    md5OfFile
}