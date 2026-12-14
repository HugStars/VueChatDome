<template>
    <div class="user_message" :class="{ is_first: isFirst }">
        <div
            v-if="files.length > 0"
            class="user_files"
            :class="{ with_documents: hasDocument }"
        >
            <MessageFile v-for="file in files" :key="file.id" :file="file" />
        </div>

        <div v-if="editing" class="user_editor">
            <textarea
                ref="textareaRef"
                v-model="draft"
                class="user_edit_textarea"
                :aria-label="t('editMessage')"
                rows="1"
                :disabled="busy"
                @keydown="onEditorKeydown"
            />
            <div class="user_editor_actions">
                <AppButton variant="line" size="sm" @click="cancelEdit">{{ t('cancel') }}</AppButton>
                <AppButton variant="primary" size="sm" :disabled="!canSend" @click="sendEdit">{{ t('send') }}</AppButton>
            </div>
        </div>

        <template v-else>
            <div v-if="content" class="user_bubble">{{ content }}</div>
            <div class="user_bottom">
                <div class="user_actions" :class="{ always_show: isLast }">
                    <CopyButton v-if="content" :text="content" />
                    <IconAction
                        icon="edit"
                        :label="t('editMessage')"
                        :disabled="busy"
                        placement="bottom"
                        @click="startEdit"
                    />
                </div>
                <BranchSwitcher :versions="versions" :disabled="busy" @select="selectVersion" />
            </div>
        </template>
    </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { AppButton } from 'wash-ui'
import BranchSwitcher from './BranchSwitcher.vue'
import CopyButton from '../base/CopyButton.vue'
import IconAction from '../base/IconAction.vue'
import MessageFile from './MessageFile.vue'
import { useTranslate } from '../../i18n/index.js'
import { useChatStore, getMessageFiles, getMessageText, getMessageVersions } from '../../stores/chat.js'
import { useIsMobile } from '../../composables/useViewport.js'

const props = defineProps({
    sessionId: {
        type: String,
        required: true
    },
    message: {
        type: Object,
        required: true
    },
    isFirst: Boolean,
    isLast: Boolean,
    busy: Boolean
})

const t = useTranslate()
const Chat = useChatStore()
const isMobile = useIsMobile()

const editing = ref(false)
const draft = ref('')
const textareaRef = ref(null)

const content = computed(() => getMessageText(props.message))
const files = computed(() => getMessageFiles(props.message))
const versions = computed(() => getMessageVersions(props.message))
const hasDocument = computed(() => files.value.some((file) => !file.isImage))
const canSend = computed(() => !props.busy && (draft.value.trim() !== '' || files.value.length > 0))

const resize = () => {
    const textarea = textareaRef.value
    if (textarea) {
        textarea.style.height = 'auto'
        textarea.style.height = `${Math.min(textarea.scrollHeight, 202)}px`
    }
}

watch([editing, draft], () => {
    if (editing.value) {
        nextTick(resize)
    }
})

const startEdit = () => {
    draft.value = content.value
    editing.value = true
    nextTick(() => {
        textareaRef.value?.focus()
        resize()
    })
}

const cancelEdit = () => {
    editing.value = false
}

const sendEdit = () => {
    if (!canSend.value) {
        return
    }
    if (Chat.editMessage(props.sessionId, props.message.id, draft.value.trim())) {
        editing.value = false
    }
}

const onEditorKeydown = (event) => {
    if (event.isComposing) {
        return
    }
    if (event.key === 'Escape') {
        cancelEdit()
    } else if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !isMobile.value) {
        event.preventDefault()
        sendEdit()
    }
}

const selectVersion = (versionId) => {
    Chat.selectMessageVersion(props.sessionId, props.message.id, versionId)
}
</script>

<style scoped>
.user_message {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    padding-bottom: 16px;

    &.is_first {
        padding-top: 34px;
    }

    &:hover .user_actions {
        opacity: 1;
    }
}

.user_files {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: flex-end;
    gap: 10px;
    max-width: 100%;
    margin-bottom: 8px;
}

.user_files.with_documents {
    --message-file-image-size: 64px;
}

.user_bubble {
    max-width: calc(100% - 88px);
    box-sizing: border-box;
    padding: 10px 16px;
    border-radius: 22px;
    font-size: calc(16px * var(--chat-font-scale, 1));
    line-height: calc(24px * var(--chat-font-scale, 1));
    color: var(--dsw-alias-label-primary);
    background-color: var(--dsw-specific-bubble);
    white-space: pre-wrap;
    word-break: break-word;
    animation: bubble_in 0.28s var(--wa_ease_spring);
}

.user_bottom {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 28px;
    margin-top: 6px;
}

.user_actions {
    display: flex;
    align-items: center;
    gap: 10px;
    opacity: 0;
    transition: opacity var(--ds-transition-duration) var(--ds-ease-in-out);

    &:focus-within {
        opacity: 1;
    }
}

.always_show {
    opacity: 1;
}

.user_editor {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid var(--dsw-alias-brand-primary);
    border-radius: 22px;
    background-color: var(--dsw-alias-bg-base);
    overflow: hidden;
    animation: vcd_fade_in 0.2s var(--wa_ease_out);
}

.user_edit_textarea {
    display: block;
    width: 100%;
    box-sizing: border-box;
    min-height: 44px;
    max-height: 202px;
    padding: 10px 16px;
    border: none;
    outline: none;
    resize: none;
    font: inherit;
    font-size: 16px;
    line-height: 24px;
    color: var(--dsw-alias-label-primary);
    background: transparent;
}

.user_editor_actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin: 6px 10px 10px;
}

@keyframes bubble_in {
    from {
        opacity: 0;
        transform: translateY(6px) scale(0.98);
    }
}

@media not all and (min-width: 440px) {
    .user_bubble {
        max-width: calc(100% - 68px);
    }
}

@media (hover: none) {
    .user_actions {
        opacity: 1;
    }
}
</style>
