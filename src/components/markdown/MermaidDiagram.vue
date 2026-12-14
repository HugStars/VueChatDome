<template>
    <div v-if="state.svg" class="md_mermaid_diagram" v-html="state.svg" />
    <div v-else class="md_mermaid_status" role="status">{{ statusText }}</div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useTheme } from 'wash-ui'
import { useTranslate } from '../../i18n/index.js'
import { renderMermaid } from '../../utils/mermaid.js'

const props = defineProps({
    code: {
        type: String,
        required: true
    },
    loading: Boolean
})

const t = useTranslate()
const { theme } = useTheme()
const state = ref({ svg: '', failedCode: null })
let timer = null
let drawId = 0

const statusText = computed(() => {
    if (!props.loading && !props.code.trim()) {
        return t('mermaidEmpty')
    }
    if (!props.loading && state.value.failedCode === props.code) {
        return t('mermaidRenderFail')
    }
    return t('mermaidLoading')
})

const draw = async (code) => {
    const id = ++drawId
    try {
        const svg = await renderMermaid(code, theme.value === 'dark', () => id !== drawId)
        if (svg && id === drawId) {
            state.value = { svg, failedCode: null }
        }
    } catch {
        if (id === drawId && !props.loading) {
            state.value = { svg: '', failedCode: code }
        }
    }
}

watch(
    () => [props.code, props.loading, theme.value],
    () => {
        clearTimeout(timer)
        timer = setTimeout(() => {
            if (props.code.trim()) {
                draw(props.code)
            }
        }, props.loading ? 450 : 0)
    },
    { immediate: true }
)

onBeforeUnmount(() => {
    drawId += 1
    clearTimeout(timer)
})
</script>
