<template>
    <div class="mobile_header">
        <IconAction
            icon="panel-left"
            :label="t('expandSiderbarButton')"
            size="lg"
            :icon-size="20"
            variant="primary"
            @click="Chat.openMobileSider()"
        />
        <template v-if="title !== undefined">
            <div class="mobile_title">{{ title }}</div>
        </template>
        <span v-else class="mobile_spacer" />
        <div class="mobile_actions">
            <AppPopover
                v-if="navItems.length > 0"
                v-model:open="navOpen"
                placement="bottom-right"
                :width="260"
                :gap="4"
                :padding="6"
                role="menu"
                :aria-label="t('messageNavTitle')"
            >
                <template #trigger="{ triggerProps }">
                    <IconAction
                        v-bind="triggerProps"
                        icon="todo"
                        :label="t('messageNavTitle')"
                        size="lg"
                        :icon-size="20"
                        variant="primary"
                        :tooltip-disabled="navOpen"
                    />
                </template>
                <div class="nav_popover">
                    <div class="nav_title">{{ t('messageNavTitle') }}</div>
                    <div class="nav_list">
                        <button
                            v-for="item in navItems"
                            :key="item.id"
                            type="button"
                            class="nav_item"
                            :class="{ active: item.id === activeNavId }"
                            @click="goTo(item.id)"
                        >{{ item.text }}</button>
                    </div>
                </div>
            </AppPopover>
            <IconAction
                icon="plus"
                :label="t('newChat')"
                size="lg"
                :icon-size="20"
                variant="primary"
                @click="Chat.newChat()"
            />
        </div>
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { AppPopover } from 'wash-ui'
import IconAction from '../base/IconAction.vue'
import { useTranslate } from '../../i18n/index.js'
import { useChatStore } from '../../stores/chat.js'

defineProps({
    title: {
        type: String,
        default: undefined
    },
    navItems: {
        type: Array,
        default: () => []
    },
    activeNavId: {
        type: String,
        default: ''
    }
})

const emit = defineEmits(['navigate'])

const t = useTranslate()
const Chat = useChatStore()
const navOpen = ref(false)

/**
 * 关闭导航弹框并通知消息列表滚动到目标消息
 * @param {string} id 消息 ID
 */
const goTo = (id) => {
    navOpen.value = false
    emit('navigate', id)
}
</script>

<style scoped>
.mobile_header {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    box-sizing: border-box;
    height: calc(60px + env(safe-area-inset-top));
    padding: calc(12px + env(safe-area-inset-top)) 10px 4px;
}

.mobile_title {
    flex: 1;
    min-width: 0;
    margin: 0 12px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font: var(--dsw-font-s-strong-14);
    color: var(--dsw-alias-label-primary);
    animation: vcd_fade_in 0.24s var(--wa_ease_out);
}

.mobile_spacer {
    flex: 1;
}

.mobile_actions {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: 4px;
}

.nav_popover {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.nav_title {
    padding: 4px 8px 2px;
    font-size: 11px;
    line-height: 16px;
    color: var(--dsw-alias-label-caption);
    user-select: none;
}

.nav_list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    max-height: min(50vh, 360px);
    overflow-y: auto;
    scrollbar-width: none;
}

.nav_list::-webkit-scrollbar {
    display: none;
}

.nav_item {
    display: block;
    width: 100%;
    padding: 7px 8px;
    border: none;
    border-radius: 8px;
    background: transparent;
    font: inherit;
    font-size: 13px;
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

.nav_item:hover {
    color: var(--dsw-alias-label-primary);
    background: var(--dsw-alias-interactive-bg-hover);
}

.nav_item.active {
    color: var(--dsw-alias-brand-text);
    background: var(--dsw-alias-button-ghost-active-fill);
}
</style>
