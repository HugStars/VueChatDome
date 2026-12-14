<template>
    <div v-if="ast" class="ds-markdown" :class="className">
        <MarkdownNodes :nodes="ast.children" :sources="sources" :loading="loading" />
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import MarkdownNodes from './MarkdownNodes.vue'
import { toMdAst } from '../../utils/markdown.js'

const props = defineProps({
    content: {
        type: String,
        default: ''
    },
    loading: Boolean,
    sources: {
        type: Array,
        default: undefined
    },
    disableLink: Boolean,
    className: {
        type: String,
        default: ''
    }
})

const rendered = ref(props.content)
let timer = null

watch(
    () => props.content,
    (value) => {
        if (!props.loading) {
            clearTimeout(timer)
            timer = null
            rendered.value = value
            return
        }
        if (timer) {
            return
        }
        // 流式阶段每 60ms 最多解析一次，避免每个字符都重建 AST
        timer = setTimeout(() => {
            timer = null
            rendered.value = props.content
        }, 60)
    },
    { immediate: true }
)

watch(
    () => props.loading,
    (value) => {
        if (!value) {
            clearTimeout(timer)
            timer = null
            rendered.value = props.content
        }
    }
)

const ast = computed(() => (rendered.value
    ? toMdAst(rendered.value, { sources: props.sources, disableLink: props.disableLink })
    : null))

onBeforeUnmount(() => clearTimeout(timer))
</script>
