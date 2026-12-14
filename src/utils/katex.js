let katex = null
let katexPromise = null

/**
 * 按需加载 KaTeX 与化学公式扩展
 * @returns {Promise<typeof import('katex').default>} KaTeX 实例
 */
export const ensureKatex = () => {
    katexPromise ??= Promise.all([
        import('katex'),
        import('katex/contrib/mhchem')
    ]).then(([module]) => {
        katex = module.default
        return katex
    })
    return katex || katexPromise
}
