<template>
    <div class="md-code-block">
        <div class="md-code-block-banner">
            <AppTabs
                v-if="isMermaid"
                v-model="viewMode"
                class="code_switch"
                :items="tabs"
                variant="plain"
                size="sm"
                shape="rect"
                :aria-label="t('mermaidSwitchLabel')"
            />
            <span v-else class="code_name">{{ infostring }}</span>
            <div class="code_actions">
                <button
                    v-if="isHtml"
                    type="button"
                    class="code_button"
                    @click="runCode"
                >
                    <AppIcon name="play" :size="14" />
                    <span>{{ t('codeRun') }}</span>
                </button>
                <button type="button" class="code_button" @click="copy">
                    <AppIcon :name="copied ? 'check' : 'copy'" :size="14" />
                    <span>{{ t(copied ? 'copied' : 'copy') }}</span>
                </button>
                <button type="button" class="code_button" @click="downloadCode">
                    <AppIcon name="download" :size="14" />
                    <span>{{ t('codeDownload') }}</span>
                </button>
            </div>
        </div>
        <MermaidDiagram
            v-if="isMermaid && viewMode === 'diagram'"
            :code="code"
            :loading="loading"
        />
        <template v-else>
            <pre v-html="renderedHtml" />
        </template>
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { AppIcon, AppTabs, toast } from 'wash-ui'
import { useTranslate } from '../../i18n/index.js'
import { copyText } from '../../utils/clipboard.js'
import {
    getHighlightLang,
    isHighlightLoaded,
    loadHighlight,
    Prism
} from '../../utils/highlight.js'
import MermaidDiagram from './MermaidDiagram.vue'
import { useCodePreviewStore } from '../../stores/codePreview.js'

const props = defineProps({
    code: {
        type: String,
        required: true
    },
    infostring: {
        type: String,
        default: 'text'
    },
    loading: Boolean
})

const t = useTranslate()
const Code = useCodePreviewStore()

/** 代码块语言与下载文件类型 */
const DOWNLOAD_LANGUAGES = {
    html: { name: 'html', ext: 'html', mime: 'text/html' },
    xml: { name: 'xml', ext: 'xml', mime: 'application/xml' },
    svg: { name: 'svg', ext: 'svg', mime: 'image/svg+xml' },
    vue: { name: 'vue', ext: 'vue', mime: 'text/plain' },
    javascript: { name: 'javascript', ext: 'js', mime: 'text/javascript' },
    js: { name: 'javascript', ext: 'js', mime: 'text/javascript' },
    jsx: { name: 'jsx', ext: 'jsx', mime: 'text/javascript' },
    typescript: { name: 'typescript', ext: 'ts', mime: 'text/typescript' },
    ts: { name: 'typescript', ext: 'ts', mime: 'text/typescript' },
    tsx: { name: 'tsx', ext: 'tsx', mime: 'text/typescript' },
    css: { name: 'css', ext: 'css', mime: 'text/css' },
    scss: { name: 'scss', ext: 'scss', mime: 'text/x-scss' },
    less: { name: 'less', ext: 'less', mime: 'text/x-less' },
    json: { name: 'json', ext: 'json', mime: 'application/json' },
    python: { name: 'python', ext: 'py', mime: 'text/x-python' },
    py: { name: 'python', ext: 'py', mime: 'text/x-python' },
    java: { name: 'java', ext: 'java', mime: 'text/x-java' },
    c: { name: 'c', ext: 'c', mime: 'text/x-c' },
    cpp: { name: 'cpp', ext: 'cpp', mime: 'text/x-c++' },
    'c++': { name: 'cpp', ext: 'cpp', mime: 'text/x-c++' },
    cc: { name: 'cpp', ext: 'cpp', mime: 'text/x-c++' },
    csharp: { name: 'csharp', ext: 'cs', mime: 'text/plain' },
    cs: { name: 'csharp', ext: 'cs', mime: 'text/plain' },
    'c#': { name: 'csharp', ext: 'cs', mime: 'text/plain' },
    go: { name: 'go', ext: 'go', mime: 'text/x-go' },
    golang: { name: 'go', ext: 'go', mime: 'text/x-go' },
    rust: { name: 'rust', ext: 'rs', mime: 'text/x-rust' },
    rs: { name: 'rust', ext: 'rs', mime: 'text/x-rust' },
    ruby: { name: 'ruby', ext: 'rb', mime: 'text/x-ruby' },
    rb: { name: 'ruby', ext: 'rb', mime: 'text/x-ruby' },
    php: { name: 'php', ext: 'php', mime: 'text/x-php' },
    swift: { name: 'swift', ext: 'swift', mime: 'text/x-swift' },
    kotlin: { name: 'kotlin', ext: 'kt', mime: 'text/x-kotlin' },
    kt: { name: 'kotlin', ext: 'kt', mime: 'text/x-kotlin' },
    dart: { name: 'dart', ext: 'dart', mime: 'text/x-dart' },
    sql: { name: 'sql', ext: 'sql', mime: 'text/x-sql' },
    bash: { name: 'bash', ext: 'sh', mime: 'application/x-sh' },
    sh: { name: 'bash', ext: 'sh', mime: 'application/x-sh' },
    shell: { name: 'bash', ext: 'sh', mime: 'application/x-sh' },
    zsh: { name: 'bash', ext: 'sh', mime: 'application/x-sh' },
    powershell: { name: 'powershell', ext: 'ps1', mime: 'text/plain' },
    ps1: { name: 'powershell', ext: 'ps1', mime: 'text/plain' },
    yaml: { name: 'yaml', ext: 'yml', mime: 'text/yaml' },
    yml: { name: 'yaml', ext: 'yml', mime: 'text/yaml' },
    toml: { name: 'toml', ext: 'toml', mime: 'text/plain' },
    ini: { name: 'ini', ext: 'ini', mime: 'text/plain' },
    markdown: { name: 'markdown', ext: 'md', mime: 'text/markdown' },
    md: { name: 'markdown', ext: 'md', mime: 'text/markdown' },
    diff: { name: 'diff', ext: 'diff', mime: 'text/plain' },
    latex: { name: 'latex', ext: 'tex', mime: 'text/x-latex' },
    tex: { name: 'latex', ext: 'tex', mime: 'text/x-latex' },
    mermaid: { name: 'mermaid', ext: 'mmd', mime: 'text/plain' },
    docker: { name: 'dockerfile', ext: 'dockerfile', mime: 'text/plain' },
    dockerfile: { name: 'dockerfile', ext: 'dockerfile', mime: 'text/plain' },
    graphql: { name: 'graphql', ext: 'graphql', mime: 'application/graphql' },
    text: { name: 'text', ext: 'txt', mime: 'text/plain' },
    txt: { name: 'text', ext: 'txt', mime: 'text/plain' },
    plaintext: { name: 'text', ext: 'txt', mime: 'text/plain' }
}

/**
 * 按语言和当前时间生成下载文件信息
 * @returns {{ name: string, ext: string, mime: string, fileName: string }} 文件信息
 */
const getDownloadFileInfo = () => {
    const raw = props.infostring.trim().split(/\s+/)[0].toLowerCase() || 'text'
    const preset = DOWNLOAD_LANGUAGES[raw] ?? {
        name: raw.replace(/[^a-z0-9_-]/g, '') || 'code',
        ext: 'txt',
        mime: 'text/plain'
    }
    return {
        ...preset,
        fileName: `${preset.name}_${Date.now()}.${preset.ext}`
    }
}

const isMermaid = computed(() => props.infostring.toLowerCase() === 'mermaid')
const isHtml = computed(() => /^html?$/i.test(props.infostring.trim()))
const viewMode = ref('diagram')
const copied = ref(false)
const version = ref(0)
let copyTimer = null

const tabs = computed(() => [
    { value: 'diagram', label: t('mermaidDiagram') },
    { value: 'code', label: t('mermaidCode') }
])

const lang = computed(() => getHighlightLang(props.infostring))

const renderedHtml = computed(() => {
    version.value
    const name = lang.value !== null && isHighlightLoaded(lang.value) ? lang.value : 'plaintext'
    return Prism.highlight(props.code, Prism.languages[name], name)
})

watch(
    lang,
    async (value) => {
        if (value === null || isHighlightLoaded(value)) {
            return
        }
        await loadHighlight(value)
        version.value += 1
    },
    { immediate: true }
)

const copy = async () => {
    if (!(await copyText(props.code))) {
        toast.danger(t('copyFailed'))
        return
    }
    copied.value = true
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
        copied.value = false
    }, 1500)
}

const runCode = () => {
    Code.show({ code: props.code, language: props.infostring || 'html' })
}

const downloadCode = () => {
    const info = getDownloadFileInfo()
    const blob = new Blob([props.code], { type: `${info.mime};charset=utf-8` })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = info.fileName
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    toast.success(t('codeDownloaded', { name: info.fileName }))
}

onBeforeUnmount(() => clearTimeout(copyTimer))
</script>

<style scoped>
.code_name {
    display: inline-flex;
    align-items: center;
    height: 28px;
    margin-left: 8px;
    color: var(--dsw-alias-label-primary);
    font-family: var(--ds-font-family-code);
    font-size: 12px;
    line-height: 18px;
}

.code_switch {
    margin-left: 2px;
}

.code_actions {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-left: auto;
}

.code_button {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 28px;
    padding: 0 10px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: var(--dsw-alias-label-secondary);
    font: inherit;
    font-size: 13px;
    line-height: 20px;
    cursor: pointer;
    user-select: none;
    transition: color var(--wa_duration_fast) var(--wa_ease_out);

    &:hover {
        color: var(--dsw-alias-brand-text);
        background: transparent;
    }

    &:active {
        background-color: var(--dsw-alias-interactive-bg-active);
    }
}
</style>
