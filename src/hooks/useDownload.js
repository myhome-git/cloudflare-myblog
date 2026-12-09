import axios from 'axios'

export async function handleDownLoad(url, type){
    if(type === 'get-a'){
        await handleExport(url)
    }else if(type === 'get-blob'){
        await handleExport(url)
    }else{
        await handleDownloadFile(url)
    }
    return Promise.resolve()
}

/**
 * 适合大文件下载，直连下载
 * @param {*} url
 */
function handleDownloadFile(url){
    const a = document.createElement('a')
    a.style.display = 'none'
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
}

/**
 * 下载文件流转成blob数据再下载
 * @param {*} url
 */
async function handleExport(url){
    try {
        const response = await axios({
            url,
            method: 'GET',
            responseType: 'blob' // 设置响应类型为 blob
        })
        await handleDownloadBlob(response)
    } catch (error) {
        console.error('下载文件时出错:', error)
    }
}

/**
 * 从 Content-Disposition 解析下载文件名
 *
 * 后端同时下发两种形式：
 *   attachment; filename="xxx.sql"; filename*=UTF-8''%E4%B8%AD%E6%96%87.sql
 * 优先取 RFC 5987 的 filename*（支持中文），没有再退回 filename="..."。
 *
 * @param {string} disposition 响应头
 * @returns {string} 文件名
 */
export function parseFilename(disposition) {
    if (!disposition) {
        return 'download'
    }

    const extended = disposition.match(/filename\*\s*=\s*([^;]+)/i)
    if (extended) {
        const raw = extended[1].trim().replace(/^["']|["']$/g, '')
        // 形如 UTF-8''%E4%B8%AD.sql，去掉 charset'' 前缀
        const index = raw.indexOf('\'\'')
        const encoded = index >= 0 ? raw.slice(index + 2) : raw
        try {
            return decodeURIComponent(encoded)
        } catch {
            return encoded
        }
    }

    const normal = disposition.match(/filename\s*=\s*(?:"([^"]*)"|([^;]+))/i)
    if (normal) {
        return String(normal[1] ?? normal[2] ?? 'download').trim()
    }

    return 'download'
}

export async function handleDownloadBlob(response){
    try{
        // 优先用服务端给的 MIME，取不到再退回二进制流
        const mimeType = response.headers['content-type']
        const blob = new Blob([response.data], { type: mimeType || 'application/octet-stream' })
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = parseFilename(response.headers['content-disposition'])
        link.style.display = 'none'
        document.body.appendChild(link)
        link.click()
        // 释放链接
        URL.revokeObjectURL(link.href)
        document.body.removeChild(link)
    }catch(error){
        console.error('下载文件时出错:', error)
    }
}

export default { handleDownLoad, handleDownloadBlob }