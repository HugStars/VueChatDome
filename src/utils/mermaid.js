let mermaidPromise = null
let renderQueue = Promise.resolve()
let nextId = 0

const loadMermaid = () => {
    mermaidPromise ??= import('mermaid')
        .then((module) => module.default)
        .catch((error) => {
            mermaidPromise = null
            throw error
        })
    return mermaidPromise
}

/** 转义图片标签，对同一图中的全部标签生效 */
const sanitizeMermaid = (code) => code.replace(/<((?:img|image)\s+)/gi, '&lt;$1')

/**
 * 串行渲染 Mermaid 图表，避免全局配置互相覆盖
 * @param {string} code 图表源码
 * @param {boolean} dark 是否深色主题
 * @param {() => boolean} isCancelled 是否已取消
 * @returns {Promise<string | null>} SVG 字符串
 */
export const renderMermaid = (code, dark, isCancelled) => {
    const result = renderQueue.then(async () => {
        if (isCancelled() || !code.trim()) {
            return null
        }
        const mermaid = await loadMermaid()
        if (isCancelled()) {
            return null
        }
        mermaid.initialize({
            theme: dark ? 'dark' : 'default',
            securityLevel: 'strict',
            startOnLoad: false,
            suppressErrorRendering: true
        })
        const { svg } = await mermaid.render(`vue-chat-mermaid-${nextId++}`, sanitizeMermaid(code))
        return isCancelled() ? null : svg
    })

    renderQueue = result.then(
        () => {},
        () => {}
    )
    return result
}
