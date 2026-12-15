<template>
    <div class="message_list">
        <div class="scroll_area">
            <div
                ref="scrollRef"
                class="message_scroll"
                @scroll.passive="onScroll"
            >
                <div ref="contentRef" class="message_column">
                    <div
                        v-for="(message, index) in messages"
                        :key="message.id"
                        class="message_slot"
                        :data-message-id="message.id"
                        :style="{ animationDelay: `${Math.min(index * 40, 240)}ms` }"
                    >
                        <UserMessage
                            v-if="message.role === 'user'"
                            :session-id="session.id"
                            :message="message"
                            :is-first="index === 0"
                            :is-last="index === messages.length - 1"
                            :busy="streaming"
                        />
                        <AssistantMessage
                            v-else
                            :session-id="session.id"
                            :message="message"
                            :is-last="index === messages.length - 1"
                            :streaming="streaming && index === messages.length - 1"
                            :busy="streaming"
                        />
                    </div>
                </div>
            </div>

            <Transition name="scroll_bottom">
                <div v-if="!atBottom" class="scroll_bottom_wrap">
                    <IconAction
                        icon="chevron-down"
                        :label="t('scrollToBottom')"
                        size="lg"
                        :icon-size="20"
                        @click="jumpToBottom"
                    />
                </div>
            </Transition>
        </div>

        <nav v-if="navItems.length > 0" class="message_nav" :aria-label="t('messageNavTitle')">
            <div class="message_nav_title">{{ t('messageNavTitle') }}</div>
            <button
                v-for="item in navItems"
                :key="item.id"
                type="button"
                class="message_nav_item"
                :class="{ active: item.id === activeNavId }"
                @click="scrollToMessage(item.id)"
            >{{ item.text }}</button>
        </nav>

        <nav
            v-if="navItems.length > 0"
            class="message_nav_compact"
            :aria-label="t('messageNavTitle')"
        >
            <AppTooltip
                v-for="item in navItems"
                :key="item.id"
                :content="item.text"
                :delay="TOOLTIP_DELAY"
                placement="left"
                :disabled="navTooltipSuppressed"
            >
                <button
                    type="button"
                    class="message_nav_tick"
                    :class="{ active: item.id === activeNavId }"
                    :aria-label="item.text"
                    @pointerdown="onNavPointerDown"
                    @pointerover="onNavPointerOver"
                    @pointerup="onNavPointerUp"
                    @pointercancel="onNavPointerUp"
                    @pointerleave="onNavPointerUp"
                    @contextmenu="onNavContextMenu"
                    @click="selectNavItem(item.id)"
                >
                    <span class="message_nav_tick_bar" />
                </button>
            </AppTooltip>
        </nav>

        <slot />
    </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { AppTooltip } from 'wash-ui'
import UserMessage from './UserMessage.vue'
import AssistantMessage from './AssistantMessage.vue'
import IconAction from '../base/IconAction.vue'
import { useTranslate } from '../../i18n/index.js'
import { getMessageText } from '../../stores/chat.js'
import { truncate } from '../../utils/format.js'
import { TOOLTIP_DELAY } from '../../constants/tooltip.js'
import { useTooltipSuppress } from '../../composables/useTooltipSuppress.js'

const props = defineProps({
    session: {
        type: Object,
        required: true
    },
    streaming: Boolean
})

const t = useTranslate()
const scrollRef = ref(null)
const contentRef = ref(null)
const atBottom = ref(true)
const activeNavId = ref('')
const STICKY_THRESHOLD = 40

const messages = computed(() => props.session.messages)
const navItems = computed(() => messages.value
    .filter((message) => message.role === 'user')
    .map((message) => {
        const text = getMessageText(message).trim()
        return {
            id: message.id,
            text: truncate(text || t('attachmentLabel'), 32)
        }
    })
)

const scrollToBottom = (force = false) => {
    const el = scrollRef.value
    if (el && (force || atBottom.value)) {
        el.scrollTop = el.scrollHeight
    }
}

const jumpToBottom = () => {
    const el = scrollRef.value
    if (!el) {
        return
    }
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    atBottom.value = true
}

const updateActiveNav = () => {
    const el = scrollRef.value
    if (!el || navItems.value.length === 0) {
        return
    }
    if (el.scrollHeight - el.scrollTop - el.clientHeight < STICKY_THRESHOLD) {
        activeNavId.value = navItems.value[navItems.value.length - 1].id
        return
    }
    const top = el.getBoundingClientRect().top + 120
    let active = navItems.value[0].id
    for (const item of navItems.value) {
        const slot = el.querySelector(`[data-message-id="${CSS.escape(item.id)}"]`)
        if (slot && slot.getBoundingClientRect().top <= top) {
            active = item.id
        }
    }
    activeNavId.value = active
}

const {
    suppressed: navTooltipSuppressed,
    consumeClick: consumeNavClick,
    onPointerDown: onNavPointerDown,
    onPointerOver: onNavPointerOver,
    onPointerUp: onNavPointerUp,
    onContextMenu: onNavContextMenu
} = useTooltipSuppress()

const scrollToMessage = (id) => {
    const slot = scrollRef.value?.querySelector(`[data-message-id="${CSS.escape(id)}"]`)
    if (slot) {
        slot.scrollIntoView({ behavior: 'smooth', block: 'start' })
        activeNavId.value = id
    }
}

/** 长按只预览提示，普通点击后再滚动到对应消息 */
const selectNavItem = (id) => {
    if (consumeNavClick()) {
        return
    }
    scrollToMessage(id)
}

const onScroll = () => {
    const el = scrollRef.value
    if (!el) {
        return
    }
    atBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight < STICKY_THRESHOLD
    updateActiveNav()
}

let observer = null

onMounted(() => {
    nextTick(() => {
        scrollToBottom(true)
        updateActiveNav()
    })
    if (contentRef.value) {
        observer = new ResizeObserver(() => {
            scrollToBottom()
        })
        observer.observe(contentRef.value)
    }
    if (scrollRef.value) {
        if (observer) {
            observer.observe(scrollRef.value)
        }
    }
})

onBeforeUnmount(() => observer?.disconnect())

watch(
    () => messages.value.length,
    async () => {
        atBottom.value = true
        await nextTick()
        scrollToBottom(true)
        updateActiveNav()
    }
)

watch(
    () => props.session.id,
    async () => {
        atBottom.value = true
        await nextTick()
        scrollToBottom(true)
        updateActiveNav()
    }
)

defineExpose({ navItems, activeNavId, scrollToMessage })
</script>

<style scoped>
.message_list {
    position: relative;
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    grid-template-columns: minmax(0, 1fr);
    flex: 1;
    min-height: 0;
    overflow: hidden;
    container-type: inline-size;
}

.scroll_area {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
}

.message_scroll {
    flex: 1;
    min-width: 0;
    min-height: 0;
    overflow-y: auto;
    scrollbar-gutter: stable both-edges;
    overscroll-behavior-y: contain;
}

.message_column {
    width: calc(var(--message-list-max-width) - 2 * var(--message-list-padding-horizontal));
    max-width: calc(100% - 40px);
    margin: 0 auto;
    padding-bottom: 24px;
}

.message_slot {
    scroll-margin-top: 76px;
    animation: message_in 0.36s var(--wa_ease_out) both;
}

.scroll_bottom_wrap {
    position: absolute;
    right: 24px;
    bottom: 132px;
    z-index: 2;
}

.scroll_bottom_wrap :deep(.icon_action_btn) {
    border: 1px solid var(--dsw-alias-border-l2);
    color: var(--dsw-alias-label-secondary);
    background: var(--dsw-alias-bg-layer-2);
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.1);
}

.scroll_bottom_wrap :deep(.icon_action_btn:hover:not(:disabled)) {
    color: var(--dsw-alias-brand-text);
}

.scroll_bottom-enter-active,
.scroll_bottom-leave-active {
    transition:
        opacity 0.18s var(--wa_ease_out),
        transform 0.18s var(--wa_ease_out);
}

.scroll_bottom-enter-from,
.scroll_bottom-leave-to {
    opacity: 0;
    transform: translateY(6px);
}

.message_nav {
    display: none;
    position: absolute;
    top: 32px;
    right: 16px;
    bottom: 160px;
    width: 150px;
    overflow-y: auto;
    padding-left: 12px;
    border-left: 1px solid var(--dsw-alias-border-l1);
    scrollbar-width: none;
}

.message_nav::-webkit-scrollbar {
    display: none;
}

.message_nav_title {
    margin-bottom: 6px;
    padding-left: 8px;
    font-size: 11px;
    line-height: 16px;
    color: var(--dsw-alias-label-caption);
    user-select: none;
}

.message_nav_item {
    display: block;
    width: 100%;
    padding: 6px 8px;
    border: none;
    border-radius: 8px;
    background: transparent;
    font: inherit;
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
    transition:
        color var(--wa_duration_fast) var(--wa_ease_out),
        background-color var(--wa_duration_fast) var(--wa_ease_out);
}

.message_nav_item:hover {
    color: var(--dsw-alias-label-primary);
    background: var(--dsw-alias-interactive-bg-hover);
}

.message_nav_item.active {
    color: var(--dsw-alias-brand-text);
    background: var(--dsw-alias-button-ghost-active-fill);
}

.message_nav_compact {
    display: none;
    position: absolute;
    top: 50%;
    right: 16px;
    z-index: 1;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    max-height: 50vh;
    padding: 6px 0;
    overflow-y: auto;
    transform: translateY(-50%);
    scrollbar-width: none;
}

.message_nav_compact::-webkit-scrollbar {
    display: none;
}

.message_nav_tick {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 24px;
    height: 12px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    cursor: pointer;
}

.message_nav_tick_bar {
    display: block;
    width: 12px;
    height: 2px;
    border-radius: 999px;
    background: var(--dsw-alias-label-caption);
    opacity: 0.55;
    transition:
        width var(--wa_duration_fast) var(--wa_ease_out),
        height var(--wa_duration_fast) var(--wa_ease_out),
        background-color var(--wa_duration_fast) var(--wa_ease_out),
        opacity var(--wa_duration_fast) var(--wa_ease_out);
}

.message_nav_tick:hover .message_nav_tick_bar {
    width: 18px;
    background: var(--dsw-alias-label-secondary);
    opacity: 1;
}

.message_nav_tick.active .message_nav_tick_bar {
    width: 20px;
    height: 3px;
    background: var(--dsw-alias-brand-primary);
    opacity: 1;
}

.message_nav_tick:focus-visible {
    outline: 2px solid var(--dsw-alias-brand-primary);
    outline-offset: 1px;
}

/* 正文两侧留白足够时才展示导航，避免挤压或遮挡正文 */
@container (min-width: 840px) {
    .message_nav_compact {
        display: flex;
    }
}

@container (min-width: 1100px) {
    .message_nav_compact {
        display: none;
    }

    .message_nav {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }
}

@keyframes message_in {
    from {
        opacity: 0;
        transform: translateY(10px);
    }
}

@media not all and (min-width: 768px) {
    /* 相对消息滚动区定位，避免与吸附在滚动区底部的操作行重叠 */
    .scroll_area {
        position: relative;
    }

    .message_column {
        max-width: calc(100% - 32px);
        padding-bottom: 12px;
    }

    .scroll_bottom_wrap {
        right: 16px;
        bottom: 48px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .message_slot {
        animation: none;
    }

    .scroll_bottom-enter-active,
    .scroll_bottom-leave-active {
        transition: none;
    }
}
</style>
