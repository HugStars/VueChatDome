import { findAndReplace } from 'mdast-util-find-and-replace'
import { fromMarkdown } from 'mdast-util-from-markdown'
import { gfmFromMarkdown } from 'mdast-util-gfm'
import { mathFromMarkdown } from 'mdast-util-math'
import { gfm } from 'micromark-extension-gfm'
import { math } from 'micromark-extension-llm-math'

const text = (value) => ({ type: 'text', value })

/**
 * 解析 Markdown 并把渲染器不单独处理的节点提前替换掉
 * @param {string} input Markdown 原文
 * @param {{ sources?: Array, disableLink?: boolean }} [options] 解析选项
 * @returns {object} mdast 根节点
 */
export function toMdAst(input, { sources, disableLink = false } = {}) {
    const ast = fromMarkdown(input, {
        extensions: [
            // codeIndented 导致有前导空格的列表无法正常渲染
            { ...gfm(), disable: { null: ['codeIndented'] } },
            math({ singleDollarTextMath: true })
        ],
        mdastExtensions: [gfmFromMarkdown(), mathFromMarkdown()]
    })

    if (sources) {
        const sourcesByIndex = new Map(sources.map((source) => [source.index, source]))
        findAndReplace(
            ast,
            [
                /\[citation:(\d+)\]/g,
                (_, index) => {
                    const source = sourcesByIndex.get(Number(index))
                    return source ? { type: 'citation', source } : ''
                }
            ],
            { ignore: ['linkReference'] }
        )
    }

    const raw = (node) => input.slice(node.position?.start.offset, node.position?.end.offset)

    // 先处理子节点，再按需把当前节点换成若干节点
    const simplify = (node) => {
        if ('children' in node) {
            node.children = node.children.flatMap(simplify)
        }
        switch (node.type) {
            case 'link':
                return disableLink ? node.children : [node]
            case 'inlineMath': {
                // llm-math 把 $$...$$ 解析成 inlineMath，这里按源码还原为块级公式
                const start = node.position?.start.offset
                const end = node.position?.end.offset
                if (typeof start === 'number' && typeof end === 'number'
                    && input.slice(start, end).startsWith('$$')) {
                    return [{ ...node, type: 'math' }]
                }
                return [node]
            }
            case 'paragraph':
                // 单独成段的块级公式提升到根节点，避免套在 p 里
                if (node.children.length === 1 && node.children[0].type === 'math') {
                    return [node.children[0]]
                }
                return [node]
            case 'delete': {
                const delimiter = raw(node).match(/^~+/)?.[0] ?? ''
                return [text(delimiter), ...node.children, text(delimiter)]
            }
            case 'footnoteReference':
            case 'imageReference':
            case 'linkReference':
                return [text(raw(node))]
            case 'footnoteDefinition':
            case 'definition':
                return [{ type: 'paragraph', children: [text(raw(node))] }]
            default:
                return [node]
        }
    }

    simplify(ast)
    return ast
}

/**
 * 只在 URL 有安全协议时返回可用地址
 * @param {string} url 原始地址
 * @returns {string | undefined} 安全地址
 */
export function sanitizeUrl(url) {
    let next = url
    if (next && !next.match(/^[a-zA-Z]+:\/\//) && !next.startsWith('mailto:')) {
        next = `https://${next}`
    }
    try {
        const parsed = new URL(next)
        return ['http:', 'https:', 'mailto:'].includes(parsed.protocol) ? parsed.toString() : undefined
    } catch {
        return undefined
    }
}
