/** 与 public/sw.js 保持一致的离线缓存名称前缀 */
const CACHE_PREFIX = 'vue-chat-dome-static'

/**
 * 提取资源 URL 的文件名，用于比较构建指纹
 * @param {string} url 资源地址
 * @returns {string} 文件名
 */
const assetName = (url) => {
    try {
        const pathname = new URL(url, window.location.href).pathname
        return pathname.slice(pathname.lastIndexOf('/') + 1)
    } catch {
        return url
    }
}

/**
 * 读取当前页面已加载的入口脚本文件名
 * @returns {string} 入口脚本文件名
 */
const currentEntry = () => {
    const scripts = [...document.querySelectorAll('script[src]')]
    const entry = scripts.find((script) => /index-[\w-]+\.js$/.test(script.src))
    return entry ? assetName(entry.src) : ''
}

/**
 * 从 HTML 中提取入口脚本文件名
 * @param {string} html 页面 HTML
 * @returns {string} 入口脚本文件名
 */
const entryFromHtml = (html) => {
    const match = html.match(/src="([^"]*index-[\w-]+\.js[^"]*)"/)
    return match ? assetName(match[1]) : ''
}

/**
 * 检查是否有新版本资源
 * - 生产环境在线时对比当前入口脚本与线上 index.html
 * - 离线、请求失败时回退为 offline
 * - 开发环境直接返回 dev
 * @returns {Promise<'dev' | 'offline' | 'latest' | 'update'>} 检查结果
 */
export const checkForUpdate = async () => {
    if (import.meta.env.DEV) {
        return 'dev'
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return 'offline'
    }
    try {
        const response = await fetch(`${import.meta.env.BASE_URL}index.html?ts=${Date.now()}`, {
            cache: 'no-store'
        })
        if (!response.ok) {
            return 'offline'
        }
        const latest = entryFromHtml(await response.text())
        const current = currentEntry()
        if (!latest || !current) {
            return 'latest'
        }
        return latest === current ? 'latest' : 'update'
    } catch {
        return 'offline'
    }
}

/**
 * 离线缓存是否已经写入
 * @returns {Promise<boolean>} 是否可离线打开
 */
export const isOfflineReady = async () => {
    if (!('caches' in window)) {
        return false
    }
    try {
        const keys = await caches.keys()
        return keys.some((key) => key.startsWith(CACHE_PREFIX))
    } catch {
        return false
    }
}
