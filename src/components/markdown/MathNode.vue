<template>
    <span v-if="renderMode === 'katex' && !display" class="katex" v-html="html" />
    <span
        v-else-if="renderMode === 'katex'"
        class="katex-display ds-markdown-math"
    ><span class="katex" v-html="html" /></span>
    <p v-else-if="display" class="ds-markdown-paragraph">{{ value }}</p>
    <span v-else class="math_fallback">{{ value }}</span>
</template>

<script setup>
import { ref, watchEffect } from 'vue'
import { ensureKatex } from '../../utils/katex.js'

const props = defineProps({
    value: {
        type: String,
        required: true
    },
    display: Boolean
})

const Wrappers = {
    inline: ['<span class="katex">', '</span>'],
    display: ['<span class="katex-display"><span class="katex">', '</span></span>']
}

const katex = ref(null)
const html = ref(props.value)
const renderMode = ref('fallback')

const loaded = ensureKatex()
if (loaded instanceof Promise) {
    loaded.then((instance) => {
        katex.value = instance
    })
} else {
    katex.value = loaded
}

watchEffect(() => {
    if (!katex.value) {
        renderMode.value = 'fallback'
        html.value = props.value
        return
    }
    try {
        const [prefix, suffix] = Wrappers[props.display ? 'display' : 'inline']
        const rendered = katex.value.renderToString(props.value, {
            throwOnError: true,
            strict: false,
            displayMode: props.display
        })
        html.value = rendered.slice(prefix.length, -suffix.length)
        renderMode.value = 'katex'
    } catch {
        // 流式中公式可能还没写完，保留上一次的成功结果
        if (renderMode.value !== 'katex') {
            html.value = props.value
        }
    }
})
</script>
