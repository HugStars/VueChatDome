<template>
    <aside class="code_preview_panel" :aria-label="t('codePreviewTitle')">
        <header class="preview_head">
            <div class="preview_title">
                <span>{{ t('codePreviewTitle') }}</span>
                <span class="preview_lang">{{ Code.state.language }}</span>
            </div>
            <IconAction
                icon="close"
                :label="t('codePreviewClose')"
                size="md"
                :icon-size="18"
                @click="Code.close()"
            />
        </header>
        <iframe
            class="preview_frame"
            :srcdoc="srcdoc"
            sandbox="allow-scripts allow-forms allow-modals"
            :title="t('codePreviewTitle')"
        />
    </aside>
</template>

<script setup>
import { computed } from 'vue'
import IconAction from '../base/IconAction.vue'
import { useTranslate } from '../../i18n/index.js'
import { useCodePreviewStore } from '../../stores/codePreview.js'

const t = useTranslate()
const Code = useCodePreviewStore()

/**
 * 转义 HTML 特殊字符
 * @param {string} text 原文本
 * @returns {string} 转义结果
 */
const escapeHtml = (text) => String(text ?? '').replace(/[&<>"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;'
}[char]))

// HTML 直接渲染；其他文本（JS、JSON、Markdown 等）以等宽纯文本展示
const srcdoc = computed(() => {
    if (/^html?$/i.test(Code.state.language)) {
        return Code.state.code
    }
    return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
body {
    margin: 0;
    padding: 16px;
    font: 13px/1.7 ui-monospace, Consolas, 'Courier New', monospace;
    color: #1f2329;
    background: #fff;
    white-space: pre-wrap;
    word-break: break-word;
}
pre { margin: 0; font: inherit; }
</style>
</head>
<body><pre>${escapeHtml(Code.state.code)}</pre></body>
</html>`
})
</script>

<style scoped>
.code_preview_panel {
    display: flex;
    flex: none;
    flex-direction: column;
    width: 50%;
    min-width: 0;
    overflow: hidden;
    border-left: 1px solid var(--dsw-alias-border-l1);
    background: var(--dsw-alias-bg-base);
}

.preview_head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-shrink: 0;
    box-sizing: border-box;
    height: 52px;
    padding: 0 10px 0 18px;
    border-bottom: 1px solid var(--dsw-alias-border-l1);
}

.preview_title {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
    font-size: 14px;
    line-height: 22px;
    font-weight: 600;
    color: var(--dsw-alias-label-primary);
}

.preview_lang {
    overflow: hidden;
    font-family: var(--ds-font-family-code);
    font-size: 11px;
    font-weight: 400;
    line-height: 16px;
    color: var(--dsw-alias-label-tertiary);
    text-transform: uppercase;
    white-space: nowrap;
    text-overflow: ellipsis;
}

.preview_frame {
    flex: 1;
    width: 100%;
    min-height: 0;
    border: 0;
    background: #fff;
}

@media not all and (min-width: 768px) {
    .code_preview_panel {
        position: fixed;
        inset: 0;
        z-index: 6;
        flex: none;
        width: auto;
        border-left: none;
    }

    .preview_head {
        height: calc(52px + env(safe-area-inset-top));
        padding: env(safe-area-inset-top) 10px 0 18px;
    }
}
</style>
