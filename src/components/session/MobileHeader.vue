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
        <IconAction
            icon="plus"
            :label="t('newChat')"
            size="lg"
            :icon-size="20"
            variant="primary"
            @click="Chat.newChat()"
        />
    </div>
</template>

<script setup>
import IconAction from '../base/IconAction.vue'
import { useTranslate } from '../../i18n/index.js'
import { useChatStore } from '../../stores/chat.js'

defineProps({
    title: {
        type: String,
        default: undefined
    }
})

const t = useTranslate()
const Chat = useChatStore()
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
</style>
