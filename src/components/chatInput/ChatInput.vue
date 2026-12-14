<template>
    <div
        class="chat_input"
        :class="sessionId === null ? 'home' : 'session'"
        @click="onWrapperClick"
    >
        <DraftAttachments
            :items="draft.attachments"
            @retry="retryAttachment"
            @remove="removeAttachment"
        />

        <div class="textarea_wrapper">
            <textarea
                ref="textareaRef"
                v-model="draft.text"
                class="chat_textarea"
                :placeholder="t('chatInputPlaceholderChat')"
                rows="2"
                :disabled="false"
                :autofocus="!isMobile"
                @keydown="onKeydown"
                @paste="onPaste"
            />
            <div class="mirror" aria-hidden="true">{{ `${draft.text}\n` }}</div>
        </div>

        <div class="function_row">
            <div class="right_actions">
                <IconAction
                    icon="paperclip"
                    :label="t('uploadFile')"
                    size="md"
                    :icon-size="17"
                    placement="top"
                    variant="primary"
                    @click="pickFile"
                />
                <input
                    ref="fileInputRef"
                    type="file"
                    multiple
                    hidden
                    :accept="ACCEPT"
                    @change="onFileChange"
                />

                <button
                    v-if="streaming && sessionId"
                    type="button"
                    class="send_button"
                    :aria-label="t('chatInputStopButtonTooltip')"
                    @click.stop="stop"
                >
                    <span class="stop_square" />
                </button>
                <button
                    v-else
                    type="button"
                    class="send_button"
                    :class="{ disabled: !canSend }"
                    :aria-label="t('send')"
                    :aria-disabled="!canSend"
                    @click.stop="send"
                >
                    <AppIcon name="send" :size="16" />
                </button>
            </div>
        </div>

        <DragMask v-if="dragging" />
    </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { AppIcon, toast } from 'wash-ui'
import IconAction from '../base/IconAction.vue'
import DraftAttachments from './DraftAttachments.vue'
import DragMask from './DragMask.vue'
import { useFileDrop } from './useFileDrop.js'
import { useTranslate } from '../../i18n/index.js'
import { useChatStore } from '../../stores/chat.js'
import { useIsMobile } from '../../composables/useViewport.js'
import { useDraftsStore } from '../../stores/drafts.js'
import { getExtension } from '../../utils/format.js'

const props = defineProps({
    sessionId: {
        type: String,
        default: null
    }
})

const t = useTranslate()
const Chat = useChatStore()
const Drafts = useDraftsStore()
const isMobile = useIsMobile()

const draftKey = props.sessionId ?? 'new'
const draft = Drafts.ensureDraft(draftKey)
const textareaRef = ref(null)
const fileInputRef = ref(null)

const MAX_SIZE_MB = 64
const MAX_COUNT = 50
const ACCEPT_EXTS = [
    'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'heic', 'tif', 'tiff',
    'pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'ppt', 'pptx',
    'txt', 'md', 'json', 'xml', 'yaml', 'yml', 'js', 'ts', 'vue', 'py', 'java', 'go', 'rs',
    'c', 'cpp', 'h', 'css', 'scss', 'html', 'sh', 'sql', 'zip'
]
const ACCEPT = ACCEPT_EXTS.map((ext) => `.${ext}`).join(',')
const IMAGE_EXTS = ['JPG', 'JPEG', 'PNG', 'GIF', 'WEBP', 'BMP', 'SVG', 'HEIC', 'TIF', 'TIFF']

const streaming = computed(() => (props.sessionId ? Chat.isStreaming(props.sessionId) : false))
const draftReady = computed(() => draft.attachments.every((item) => item.status === 'done'))
const canSend = computed(() =>
    !streaming.value
    && draftReady.value
    && (draft.text.trim() !== '' || draft.attachments.length > 0))

// section 附件

const toAttachment = (file) => {
    const ext = getExtension(file.name)
    const isImage = file.type.startsWith('image/') || IMAGE_EXTS.includes(ext)
    return {
        id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        size: file.size,
        isImage,
        mimeType: file.type,
        url: isImage ? URL.createObjectURL(file) : null,
        dataUrl: '',
        textContent: '',
        status: 'uploading',
        error: '',
        retryable: true
    }
}

const TEXT_EXTS = [
    'TXT', 'MD', 'JSON', 'XML', 'YAML', 'YML', 'JS', 'TS', 'VUE', 'PY', 'JAVA', 'GO', 'RS',
    'C', 'CPP', 'H', 'CSS', 'SCSS', 'HTML', 'SH', 'SQL', 'CSV'
]
const MAX_TEXT_CHARS = 20_000

/**
 * 读取图片的 base64 data URL
 * @param {File} file 图片文件
 * @returns {Promise<string>} data URL
 */
const readImageData = (file) => new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
    reader.onerror = () => resolve('')
    reader.readAsDataURL(file)
})

/**
 * 读取文本文件内容，便于随消息发送给模型
 * @param {File} file 文本文件
 * @returns {Promise<string>} 文本内容
 */
const readTextData = async (file) => {
    try {
        const text = await file.text()
        return text.slice(0, MAX_TEXT_CHARS)
    } catch {
        return ''
    }
}

const simulateUpload = async (item, file) => {
    item.status = 'uploading'
    if (file && item.isImage) {
        item.dataUrl = await readImageData(file)
    } else if (file && TEXT_EXTS.includes(getExtension(file.name).toUpperCase())) {
        item.textContent = await readTextData(file)
    }
    setTimeout(() => {
        item.status = 'done'
    }, 700 + Math.random() * 600)
}

const addFiles = (files) => {
    if (!files.length) {
        return
    }
    const accepted = files.filter((file) => ACCEPT_EXTS.includes(getExtension(file.name).toLowerCase()))
    if (accepted.length !== files.length) {
        toast.danger(t('uploadUnsupportedFormat'))
        return
    }
    const oversized = accepted.find((file) => file.size > MAX_SIZE_MB * 1024 * 1024)
    if (oversized) {
        toast.danger(t('uploadMaxMBSize', { size: MAX_SIZE_MB }))
        return
    }
    if (draft.attachments.length + accepted.length > MAX_COUNT) {
        toast.danger(t('uploadMaxFiles', { count: MAX_COUNT }))
        return
    }
    for (const file of accepted) {
        draft.attachments.push(toAttachment(file))
        // 取回响应式代理，后续状态更新才能触发界面
        simulateUpload(draft.attachments[draft.attachments.length - 1], file)
    }
}

const retryAttachment = (id) => {
    const item = draft.attachments.find((entry) => entry.id === id)
    if (item) {
        simulateUpload(item)
    }
}
const removeAttachment = (id) => {
    const index = draft.attachments.findIndex((entry) => entry.id === id)
    if (index < 0) {
        return
    }
    const [item] = draft.attachments.splice(index, 1)
    if (item.url?.startsWith('blob:')) {
        URL.revokeObjectURL(item.url)
    }
}

const pickFile = () => {
    fileInputRef.value?.click()
}

const onFileChange = (event) => {
    addFiles(Array.from(event.target.files ?? []))
    event.target.value = ''
}

const onPaste = (event) => {
    const files = Array.from(event.clipboardData.files)
    if (files.length > 0) {
        event.preventDefault()
        addFiles(files)
    }
}

const dragging = useFileDrop(addFiles)

// section 发送与停止

const send = () => {
    if (!canSend.value) {
        return
    }
    const files = draft.attachments.map((item) => ({
        id: item.id,
        name: item.name,
        size: item.size,
        isImage: item.isImage,
        mimeType: item.mimeType,
        serverId: item.id,
        dataUrl: item.dataUrl ?? '',
        textContent: item.textContent ?? '',
        url: item.url,
        link: item.url
            ? { href: item.url, target: '_blank', rel: 'noreferrer' }
            : null
    }))
    if (!Chat.sendMessage(draft.text, files)) {
        return
    }
    draft.text = ''
    draft.attachments = []
    if (!isMobile.value) {
        nextTick(() => {
            textareaRef.value?.focus({ preventScroll: true })
        })
    } else {
        textareaRef.value?.blur()
    }
}

const stop = () => {
    if (props.sessionId) {
        Chat.stopReply(props.sessionId)
    }
}

const onKeydown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault()
        send()
    }
}

const onWrapperClick = (event) => {
    if (event.target === event.currentTarget) {
        textareaRef.value?.focus({ preventScroll: true })
    }
}

// section 桌面端进入会话后自动聚焦输入框

onMounted(() => {
    if (!isMobile.value) {
        nextTick(() => textareaRef.value?.focus({ preventScroll: true }))
    }
})
</script>

<style scoped>
.chat_input {
    --line-height: calc(24px * var(--chat-font-scale, 1));
    --input-padding-top: 12px;
    position: relative;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    width: 100%;
    cursor: text;
    font-size: calc(16px * var(--chat-font-scale, 1));
    line-height: var(--line-height);
    border-radius: 24px;
    border: 1px solid var(--dsw-alias-border-l2-darkmode-thin);
    background: var(--dsw-specific-input-major);
    overflow: hidden;
    transition:
        border-color 0.2s var(--wa_ease_out),
        box-shadow 0.2s var(--wa_ease_out);
}

.chat_input:focus-within {
    border-color: var(--dsw-static-blue-300);
}

.session {
    box-shadow:
        0 4px 10px rgba(0, 0, 0, 0.02),
        0 2px 4px rgba(0, 0, 0, 0.04);
}

.home {
    box-shadow:
        0 4px 12px 0 rgba(0, 0, 0, 0.02),
        0 2px 2px 0 rgba(72, 104, 178, 0.01),
        0 30px 60px 0 rgba(72, 104, 178, 0.03);
}

:global(body[data-ds-dark-theme]) .home {
    box-shadow: none;
}

.textarea_wrapper {
    position: relative;
    width: 100%;
}

.chat_textarea,
.mirror {
    display: block;
    box-sizing: border-box;
    width: 100%;
    min-height: calc(var(--line-height) * 2 + var(--input-padding-top));
    margin: 0;
    padding: var(--input-padding-top) 12px 0 16px;
    border: none;
    font: inherit;
    line-height: inherit;
    font-variant-ligatures: no-contextual;
    word-break: break-word;
    white-space: pre-wrap;
    overflow: auto;
}

.chat_textarea {
    position: absolute;
    height: 100%;
    resize: none;
    outline: none;
    overscroll-behavior: contain;
    background-color: transparent;
    color: var(--dsw-alias-label-primary);
    caret-color: var(--dsw-alias-brand-text);

    &::placeholder {
        color: var(--dsw-alias-label-caption);
        user-select: none;
    }
}

.mirror {
    visibility: hidden;
    pointer-events: none;
    max-height: 336px;
}

.function_row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 4px;
    padding: 12px;
}

.right_actions {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 4px;
    margin-left: auto;
}

.send_button :deep(svg) {
    transform: translateY(1px);
}

.send_button {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 34px;
    height: 34px;
    margin-left: 6px;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: var(--dsw-alias-button-primary-fill);
    color: var(--dsw-static-neutral-bluish-00);
    cursor: pointer;
    transition:
        background 0.2s ease,
        transform var(--wa_duration_base) var(--wa_ease_spring);

    &:not(.disabled):hover {
        background: var(--dsw-alias-button-primary-hover);
    }

    &:active {
        transform: scale(0.92);
    }

    &.disabled {
        opacity: 0.4;
        cursor: not-allowed;
    }
}

.stop_square {
    width: 10px;
    height: 10px;
    border-radius: 2px;
    background: currentColor;
}

@media not all and (min-width: 440px) {
    .chat_textarea,
    .mirror {
        min-height: calc(var(--line-height) * 1.25 + var(--input-padding-top));
    }
}

@media not all and (min-width: 768px) {
    .chat_input {
        flex-shrink: 0;
        max-height: calc(var(--app-viewport-height, 100dvh) - 120px);
    }

    .textarea_wrapper {
        min-height: 0;
    }

    .right_actions {
        gap: 2px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .send_button {
        transition: none;
    }
}
</style>
