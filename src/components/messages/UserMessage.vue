<template>
    <div ref="rootRef" class="user_message" :class="{ is_first: isFirst }">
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
            <div v-if="content" class="user_bubble_wrap">
                <div
                    class="user_bubble"
                    :class="{ collapsed: isLong && collapsed }"
                >{{ content }}</div>
            </div>
            <div
                ref="bottomRef"
                class="user_bottom"
                :class="{ is_sticky: isLong, pinned }"
            >
                <div class="user_actions" :class="{ always_show: isLast || isLong }">
                    <CopyButton v-if="content" :text="content" />
                    <IconAction
                        icon="edit"
                        :label="t('editMessage')"
                        :disabled="busy"
                        placement="bottom"
                        @click="startEdit"
                    />
                    <button
                        v-if="isLong"
                        type="button"
                        class="user_expand"
                        :aria-expanded="!collapsed"
                        @click="toggleCollapsed"
                    >
                        <span>{{ t(collapsed ? 'expandMessage' : 'collapseMessage') }}</span>
                        <AppIcon :name="collapsed ? 'chevron-down' : 'chevron-up'" :size="14" />
                    </button>
                </div>
                <BranchSwitcher :versions="versions" :disabled="busy" @select="selectVersion" />
            </div>
        </template>
    </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { AppButton, AppIcon } from 'wash-ui'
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
// 长消息默认折叠，避免一条消息占满整屏
const collapsed = ref(true)
const isLong = computed(() => {
    const text = content.value
    return text.length > 400 || text.split('\n').length > 8
})

// section 吸附检测：判断操作行是否被 sticky 吸附，用于切换按钮磨砂背景
const rootRef = ref(null)
const bottomRef = ref(null)
const pinned = ref(false)
let scrollerEl = null
let pinnedFrame = 0
let bottomGap = 0

/**
 * 根据操作行与滚动容器的位置更新吸附状态
 * @returns {void}
 */
const updatePinned = () => {
    const root = rootRef.value
    const bottom = bottomRef.value
    if (!isLong.value || !root || !bottom || !scrollerEl) {
        pinned.value = false
        return
    }
    const scrollerRect = scrollerEl.getBoundingClientRect()
    const bottomRect = bottom.getBoundingClientRect()
    const rootRect = root.getBoundingClientRect()
    const visible = bottomRect.bottom > scrollerRect.top && bottomRect.top < scrollerRect.bottom
    const naturalBottom = rootRect.bottom - bottomGap
    // - 行自然位置低于吸附线（距离滚动区底部 10px）且仍可见时，视为吸附悬浮
    pinned.value = visible && naturalBottom > scrollerRect.bottom - 10 + 0.5
}

const schedulePinned = () => {
    if (!isLong.value) {
        pinned.value = false
        return
    }
    cancelAnimationFrame(pinnedFrame)
    pinnedFrame = requestAnimationFrame(updatePinned)
}

onMounted(() => {
    scrollerEl = rootRef.value?.closest('.message_scroll') ?? null
    bottomGap = parseFloat(getComputedStyle(rootRef.value).paddingBottom) || 0
    scrollerEl?.addEventListener('scroll', schedulePinned, { passive: true })
    window.addEventListener('resize', schedulePinned)
    schedulePinned()
})

onBeforeUnmount(() => {
    cancelAnimationFrame(pinnedFrame)
    scrollerEl?.removeEventListener('scroll', schedulePinned)
    window.removeEventListener('resize', schedulePinned)
})

watch(content, () => {
    collapsed.value = true
    schedulePinned()
})

watch([isLong, editing], schedulePinned)

/**
 * 切换长消息折叠状态；收起时保持按钮在视口中的位置不变
 * @param {MouseEvent} event 点击事件
 */
const toggleCollapsed = async (event) => {
    const button = event.currentTarget
    const scroller = button.closest('.message_scroll')
    const before = button.getBoundingClientRect().top
    collapsed.value = !collapsed.value
    if (collapsed.value && scroller) {
        await nextTick()
        const after = button.getBoundingClientRect().top
        scroller.scrollTop += after - before
    }
    schedulePinned()
}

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

.user_bubble_wrap {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    max-width: calc(100% - 88px);
}

.user_bubble {
    max-width: 100%;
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

.user_bubble.collapsed {
    max-height: calc(24px * 6 * var(--chat-font-scale, 1) + 20px);
    overflow: hidden;
    -webkit-mask-image: linear-gradient(to bottom, #000 58%, transparent 100%);
    mask-image: linear-gradient(to bottom, #000 58%, transparent 100%);
}

.user_expand {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    height: 28px;
    padding: 0 8px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--dsw-alias-label-tertiary);
    font: inherit;
    font-size: 12px;
    line-height: 18px;
    white-space: nowrap;
    cursor: pointer;
    transition:
        color var(--wa_duration_fast) var(--wa_ease_out),
        background-color var(--wa_duration_fast) var(--wa_ease_out);
}

.user_expand:hover,
.user_expand:focus-visible {
    color: var(--dsw-alias-brand-text);
    background: var(--dsw-alias-interactive-bg-hover);
}

.user_expand:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
}

.user_bottom {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 28px;
    margin-top: 6px;
}

/* 长消息的操作行吸附在视口底部，消息本身滚出视口后随之离开 */
.user_bottom.is_sticky {
    position: sticky;
    bottom: 10px;
    z-index: 2;
}

/* 吸附悬浮时给按钮补磨砂底，避免与气泡文字叠在一起 */
.user_bottom.pinned .user_expand,
.user_bottom.pinned :deep(.icon_action_btn) {
    background-color: color-mix(in srgb, var(--dsw-alias-bg-base) 12%, transparent);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
}

.user_bottom.pinned .user_expand:hover,
.user_bottom.pinned .user_expand:focus-visible,
.user_bottom.pinned :deep(.icon_action_btn:hover:not(:disabled)),
.user_bottom.pinned :deep(.icon_action_btn:focus-visible) {
    background-color: color-mix(in srgb, var(--dsw-alias-bg-base) 12%, transparent);
    background-image: linear-gradient(
        var(--dsw-alias-interactive-bg-hover),
        var(--dsw-alias-interactive-bg-hover)
    );
}

.user_bottom.pinned .user_expand:active,
.user_bottom.pinned :deep(.icon_action_btn:active:not(:disabled)) {
    background-color: color-mix(in srgb, var(--dsw-alias-bg-base) 12%, transparent);
    background-image: linear-gradient(
        var(--dsw-alias-interactive-bg-active),
        var(--dsw-alias-interactive-bg-active)
    );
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
    .user_bubble_wrap {
        max-width: calc(100% - 68px);
    }
}

@media (hover: none) {
    .user_actions {
        opacity: 1;
    }
}
</style>
