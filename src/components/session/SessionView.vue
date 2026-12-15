<template>
    <div class="session_view">
        <MobileHeader
            v-if="isMobile"
            :title="title"
            :nav-items="messageListRef?.navItems ?? []"
            :active-nav-id="messageListRef?.activeNavId ?? ''"
            @navigate="scrollToMessage"
        />
        <div v-else class="session_header">
            <div class="session_title" :class="{ with_collapsed_sider: siderCollapsed }">
                {{ title }}
            </div>
        </div>

        <MessageList
            ref="messageListRef"
            :key="session.id"
            :session="session"
            :streaming="streaming"
        >
            <div class="input_container">
                <ChatInput :key="session.id" :session-id="session.id" />
            </div>
        </MessageList>
    </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import MessageList from '../messages/MessageList.vue'
import ChatInput from '../chatInput/ChatInput.vue'
import MobileHeader from './MobileHeader.vue'
import { useTranslate } from '../../i18n/index.js'
import { useIsMobile } from '../../composables/useViewport.js'

const props = defineProps({
    session: {
        type: Object,
        required: true
    },
    streaming: Boolean,
    siderCollapsed: Boolean
})

const t = useTranslate()
const isMobile = useIsMobile()
const title = computed(() => props.session.title || t('untitledChat'))
const messageListRef = ref(null)

/**
 * 移动端顶部对话导航点击后滚动到对应消息
 * @param {string} id 消息 ID
 */
const scrollToMessage = (id) => {
    messageListRef.value?.scrollToMessage(id)
}
</script>

<style scoped>
.session_view {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
}

.session_header {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    height: 60px;
    padding: 12px 18px 0;
    box-sizing: border-box;
    background: var(--dsw-alias-bg-base);
}

.session_title {
    max-width: 480px;
    padding: 8px 12px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font: var(--dsw-font-s-strong-14);
    color: var(--dsw-alias-label-primary);
    animation: title_in 0.3s var(--wa_ease_out);
}

.with_collapsed_sider {
    margin-left: 113px;
}

.input_container {
    display: flex;
    flex-direction: column;
    align-items: center;
    flex-shrink: 0;
    box-sizing: border-box;
    width: calc(var(--message-list-max-width) - 64px);
    max-width: calc(100% - 32px);
    margin: 0 auto;
    padding-bottom: 14px;
    background: linear-gradient(
        to bottom,
        transparent 0%,
        transparent 14px,
        var(--dsw-alias-bg-base) 14px,
        var(--dsw-alias-bg-base) 100%
    );
}

@keyframes title_in {
    from {
        opacity: 0;
        transform: translateY(4px);
    }
}

@media not all and (min-width: 768px) {
    .input_container {
        width: 100%;
        max-width: none;
        padding: 0 16px calc(16px + env(safe-area-inset-bottom));
        background: var(--dsw-alias-bg-base);
    }
}
</style>
