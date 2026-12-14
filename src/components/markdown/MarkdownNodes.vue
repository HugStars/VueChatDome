<template>
    <template v-for="(node, index) in nodes" :key="index">
        <MarkdownText v-if="node.type === 'text'" :value="node.value" />

        <em v-else-if="node.type === 'emphasis'">
            <MarkdownNodes :nodes="node.children" :sources="sources" :loading="loading" />
        </em>

        <strong v-else-if="node.type === 'strong'">
            <MarkdownNodes :nodes="node.children" :sources="sources" :loading="loading" />
        </strong>

        <code v-else-if="node.type === 'inlineCode'">{{ node.value }}</code>

        <br v-else-if="node.type === 'break'" />

        <span v-else-if="node.type === 'html'">
            <br v-if="/^<br\s*\/?>$/i.test(node.value)" />
            <span v-else class="ds-markdown-html">{{ node.value }}</span>
        </span>

        <a
            v-else-if="node.type === 'link' && linkHref(node)"
            :href="linkHref(node)"
            :title="node.title || undefined"
            target="_blank"
            rel="noreferrer"
        >
            <MarkdownNodes :nodes="node.children" :sources="sources" :loading="loading" />
        </a>
        <MarkdownNodes
            v-else-if="node.type === 'link'"
            :nodes="node.children"
            :sources="sources"
            :loading="loading"
        />

        <a
            v-else-if="node.type === 'image'"
            :href="sanitizeUrl(node.url)"
            :title="node.title ?? ''"
            target="_blank"
            rel="noreferrer"
        >{{ sanitizeUrl(node.url) }}</a>

        <span v-else-if="node.type === 'inlineMath'" class="math_inline">
            <MathNode :value="node.value" />
        </span>

        <CitationMark v-else-if="node.type === 'citation'" :source="node.source" />

        <p v-else-if="node.type === 'paragraph'" class="ds-markdown-paragraph">
            <MarkdownNodes :nodes="node.children" :sources="sources" :loading="loading" />
        </p>

        <component
            :is="`h${node.depth}`"
            v-else-if="node.type === 'heading' && node.children.length > 0"
        >
            <MarkdownNodes :nodes="node.children" :sources="sources" :loading="loading" />
        </component>

        <blockquote v-else-if="node.type === 'blockquote'">
            <MarkdownNodes :nodes="node.children" :sources="sources" :loading="loading" />
        </blockquote>

        <component
            :is="node.ordered ? 'ol' : 'ul'"
            v-else-if="node.type === 'list'"
            :start="node.ordered ? node.start || undefined : undefined"
        >
            <li
                v-for="(child, childIndex) in node.children"
                :key="childIndex"
                :class="{ 'ds-markdown-task-list-item': typeof child.checked === 'boolean' }"
            >
                <span
                    v-if="typeof child.checked === 'boolean'"
                    class="ds-markdown-task-checkbox"
                >{{ child.checked ? '☑  ' : '□  ' }}</span>
                <MarkdownNodes :nodes="child.children" :sources="sources" :loading="loading" />
            </li>
        </component>

        <CodeBlock
            v-else-if="node.type === 'code'"
            :code="node.value"
            :infostring="node.lang || 'text'"
            :loading="loading"
        />

        <div v-else-if="node.type === 'table'" class="markdown-table-wrapper">
            <table>
                <thead v-if="node.children[0]">
                    <tr>
                        <th v-for="(cell, cellIndex) in node.children[0].children" :key="cellIndex">
                            <MarkdownNodes :nodes="cell.children" :sources="sources" :loading="loading" />
                        </th>
                    </tr>
                </thead>
                <tbody v-if="node.children[1]">
                    <tr v-for="(row, rowIndex) in node.children.slice(1)" :key="rowIndex">
                        <td v-for="(cell, cellIndex) in row.children" :key="cellIndex">
                            <MarkdownNodes :nodes="cell.children" :sources="sources" :loading="loading" />
                        </td>
                        <td
                            v-for="emptyIndex in Math.max(0, columnCount(node) - row.children.length)"
                            :key="`empty-${emptyIndex}`"
                        />
                    </tr>
                </tbody>
            </table>
        </div>

        <MathNode v-else-if="node.type === 'math'" :value="node.value" display />

        <hr v-else-if="node.type === 'thematicBreak'" />
    </template>
</template>

<script setup>
import CitationMark from './CitationMark.vue'
import CodeBlock from './CodeBlock.vue'
import MarkdownText from './MarkdownText.vue'
import MathNode from './MathNode.vue'
import { sanitizeUrl } from '../../utils/markdown.js'

defineOptions({ name: 'MarkdownNodes' })

defineProps({
    nodes: {
        type: Array,
        default: () => []
    },
    sources: {
        type: Array,
        default: undefined
    },
    loading: Boolean
})

const linkHref = (node) => {
    if (node.url.startsWith('#') || node.url.startsWith('mailto:')) {
        return undefined
    }
    return sanitizeUrl(node.url)
}

const columnCount = (node) => node.children[0]?.children.length ?? 0
</script>

<style scoped>
.math_inline {
    display: inline-flex;
    max-width: 100%;
    overflow-x: auto;
    vertical-align: middle;
}
</style>
