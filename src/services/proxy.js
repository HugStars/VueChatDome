/** 设置页预览用的示例目标地址 */
export const PROXY_SAMPLE_TARGET = 'https://api.deepseek.com/v1/chat/completions'

/**
 * 按代理配置拼接目标地址
 * 支持查询参数、路径段、模板占位符三种方式：
 * - query：https://proxy.example/proxy?proxyUrl=<encoded>
 * - path：https://proxy.example/proxy/<encoded>
 * - template：https://proxy.example/proxy?proxyUrl={url} 或 .../{url}
 * @param {string} targetUrl 原始目标地址
 * @param {{ enabled?: boolean, base?: string, mode?: string, param?: string, encode?: boolean }} proxy 代理配置
 * @returns {string} 拼接后的地址；未启用或配置不完整时返回原地址
 */
export const buildProxyUrl = (targetUrl, proxy) => {
    if (!targetUrl) {
        return targetUrl
    }
    if (!proxy?.enabled || !proxy.base?.trim()) {
        return targetUrl
    }

    const target = String(targetUrl)
    const base = proxy.base.trim()
    const encoded = encodeURIComponent(target)
    const param = proxy.param?.trim() || 'proxyUrl'

    if (proxy.mode === 'template') {
        if (base.includes('{url}') || base.includes('{raw}')) {
            return base
                .replaceAll('{url}', encoded)
                .replaceAll('{raw}', target)
        }
        // 模板没有占位符时按查询参数兜底
    }

    if (proxy.mode === 'path') {
        const value = proxy.encode === false ? target : encoded
        return `${base.replace(/\/+$/, '')}/${value}`
    }

    // 地址已经以 ?key= 或 &key= 结尾时直接追加密文，避免重复参数名
    if (/[?&][^=&#]+=$/.test(base)) {
        return base + encoded
    }
    if (/[?&]$/.test(base)) {
        return `${base}${param}=${encoded}`
    }
    const separator = base.includes('?') ? '&' : '?'
    return `${base}${separator}${param}=${encoded}`
}
