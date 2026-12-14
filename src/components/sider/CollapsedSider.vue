<template>
    <div class="collapsed_sider">
        <div class="collapsed_group">
            <IconAction
                icon="panel-left"
                :label="t('expandSiderbarButton')"
                size="lg"
                :icon-size="20"
                variant="primary"
                @click="Settings.setSiderCollapsed(false)"
            />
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
import IconAction from '../base/IconAction.vue'
import { useTranslate } from '../../i18n/index.js'
import { useChatStore } from '../../stores/chat.js'
import { useSettingsStore } from '../../stores/settings.js'

const t = useTranslate()
const Chat = useChatStore()
const Settings = useSettingsStore()
</script>

<style scoped>
.collapsed_sider {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 16px;
    margin: 12px 0 0 16px;
    animation: vcd_pop_in 0.24s var(--wa_ease_spring);
}

.collapsed_group {
    display: flex;
    align-items: center;
    gap: 2px;
    height: 40px;
    padding: 0 2px;
    box-sizing: border-box;
    border-radius: 100px;
    border: 1px solid var(--dsw-alias-border-l2);
    background: var(--dsw-alias-bg-layer-3);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
}
</style>
