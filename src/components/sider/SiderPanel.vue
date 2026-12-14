<template>
    <div class="sider" :class="{ mobile, selecting: selectMode }">
        <template v-if="selectMode">
            <div class="select_header">
                <div class="select_title">{{ t('selectedChatsCount', { count: selectedIds.length }) }}</div>
                <IconAction
                    icon="close"
                    :label="t('exitSelection')"
                    size="md"
                    :icon-size="18"
                    @click="exitSelect"
                />
            </div>
        </template>
        <div v-else class="sider_toolbar">
            <IconAction
                :icon-data="MULTI_SELECT_ICON"
                :label="t('selectChats')"
                size="lg"
                :icon-size="20"
                variant="primary"
                @click="enterSelect()"
            />
            <span class="toolbar_spacer" />
            <IconAction
                icon="plus"
                :label="t('newChat')"
                size="lg"
                :icon-size="20"
                variant="primary"
                @click="createChat"
            />
            <IconAction
                icon="panel-left"
                :label="mobile ? t('close') : t('collapseSiderbarButton')"
                size="lg"
                :icon-size="20"
                placement="bottom"
                variant="primary"
                @click="collapse"
            />
        </div>

        <div class="sider_list_wrap" :class="{ selecting: selectMode }">
            <div class="sider_list">
                <div v-if="pinnedSessions.length > 0" class="session_section pinned_section">
                    <div class="session_section_header">
                        <span>{{ t('pinnedChats') }}</span>
                    </div>
                    <TransitionGroup name="session_item" tag="div" class="session_items">
                        <SessionItem
                            v-for="session in pinnedSessions"
                            :key="session.id"
                            :session="session"
                            :active="!selectMode && session.id === Chat.state.activeId"
                            :select-mode="selectMode"
                            :selected="selectedIds.includes(session.id)"
                            @delete="askDelete"
                            @toggle-select="toggleSelected(session.id)"
                            @long-press="onLongPress"
                            @stats="statsSession = $event"
                        />
                    </TransitionGroup>
                </div>

                <TransitionGroup name="session_group" tag="div" class="session_groups">
                    <div v-for="group in groups" :key="group.key" class="session_section">
                        <div class="session_section_header">{{ group.label }}</div>
                        <TransitionGroup name="session_item" tag="div" class="session_items">
                            <SessionItem
                                v-for="session in group.sessions"
                                :key="session.id"
                                :session="session"
                                :active="!selectMode && session.id === Chat.state.activeId"
                                :select-mode="selectMode"
                                :selected="selectedIds.includes(session.id)"
                                @delete="askDelete"
                                @toggle-select="toggleSelected(session.id)"
                                @long-press="onLongPress"
                                @stats="statsSession = $event"
                            />
                        </TransitionGroup>
                    </div>
                </TransitionGroup>

                <div v-if="!hasResults" class="session_empty">
                    <AppIcon name="message" :size="20" />
                    <span>{{ t('noChats') }}</span>
                </div>
            </div>
        </div>

        <Transition name="selection_bar" mode="out-in">
            <div v-if="selectMode" class="selection_actions">
                <button
                    type="button"
                    class="selection_action"
                    :disabled="selectedIds.length === 0"
                    @click="togglePinSelected"
                >
                    <AppIcon name="star" :size="19" />
                    <span>{{ t(allPinned ? 'unpinSelectedChats' : 'pinSelectedChats') }}</span>
                </button>
                <span class="selection_divider" />
                <button
                    type="button"
                    class="selection_action danger"
                    :disabled="selectedIds.length === 0"
                    @click="deleteOpen = true"
                >
                    <AppIcon name="trash" :size="19" />
                    <span>{{ t('delete') }}</span>
                </button>
            </div>
            <div v-else class="sider_bottom">
                <button type="button" class="settings_entry" @click="openSettings">
                    <span class="settings_icon"><AppIcon name="settings" :size="18" /></span>
                    <span class="settings_label">{{ t('settings') }}</span>
                </button>
                <IconAction
                    :icon="theme === 'dark' ? 'sun' : 'moon'"
                    :label="t('settingsToggleTheme')"
                    size="lg"
                    :icon-size="20"
                    variant="primary"
                    @click="toggleTheme"
                />
            </div>
        </Transition>

        <AppDialog
            :open="deleting !== null"
            :title="t('deleteSessionModalContentTitle')"
            :width="isMobile ? undefined : 380"
            @update:open="onDeleteOpenChange"
            @close="closeDelete"
        >
            {{ t('deleteSessionWithFilesDescription') }}
            <template #footer>
                <AppButton variant="line" size="sm" :disabled="deletePending" @click="closeDelete">
                    {{ t('cancel') }}
                </AppButton>
                <AppButton variant="danger" size="sm" :disabled="deletePending" @click="confirmDelete">
                    {{ t('delete') }}
                </AppButton>
            </template>
        </AppDialog>

        <AppDialog
            :open="deleteOpen"
            :title="t('deleteSelectedChatsModalTitle')"
            :width="isMobile ? undefined : 400"
            @update:open="onDeleteOpenChange"
            @close="deleteOpen = false"
        >
            {{ t('deleteSelectedChatsDescription', { count: selectedIds.length }) }}
            <template #footer>
                <AppButton variant="line" size="sm" @click="deleteOpen = false">{{ t('cancel') }}</AppButton>
                <AppButton variant="danger" size="sm" @click="confirmDeleteSelected">
                    {{ t('delete') }}
                </AppButton>
            </template>
        </AppDialog>

        <AppDialog
            :open="statsSession !== null"
            :title="t('sessionStatsTitle')"
            :width="isMobile ? undefined : 420"
            @update:open="onStatsOpenChange"
            @close="statsSession = null"
        >
            <SessionStatsView :sessions="statsSession ? [statsSession] : []" />
            <template #footer>
                <AppButton variant="primary" size="sm" @click="statsSession = null">
                    {{ t('close') }}
                </AppButton>
            </template>
        </AppDialog>
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { AppButton, AppDialog, AppIcon, toast, useTheme } from 'wash-ui'
import IconAction from '../base/IconAction.vue'
import SessionItem from './SessionItem.vue'
import SessionStatsView from '../settings/SessionStatsView.vue'
import { MULTI_SELECT_ICON } from './multiSelectIcon.js'
import { useTranslate } from '../../i18n/index.js'
import { useChatStore } from '../../stores/chat.js'
import { useSettingsStore } from '../../stores/settings.js'
import { groupSessions } from '../../utils/sessionGroups.js'
import { useRouter } from 'vue-router'
import { useIsMobile } from '../../composables/useViewport.js'

const props = defineProps({
    mobile: Boolean
})

const t = useTranslate()
const Chat = useChatStore()
const Settings = useSettingsStore()
const router = useRouter()
const isMobile = useIsMobile()
const { theme } = useTheme()
const now = ref(Date.now())
const selectMode = ref(false)
const selectedIds = ref([])
const deleting = ref(null)
const deleteOpen = ref(false)
const deletePending = ref(false)
const statsSession = ref(null)
let refreshTimer = null

const pinnedSessions = computed(() =>
    Chat.state.sessions.filter((session) => session.pinned))

const groups = computed(() => groupSessions(
    Chat.state.sessions.filter((session) => !session.pinned),
    now.value,
    t
))

const hasResults = computed(() => pinnedSessions.value.length > 0 || groups.value.length > 0)
const allPinned = computed(() => {
    if (selectedIds.value.length === 0) {
        return false
    }
    return selectedIds.value.every((id) => {
        const session = Chat.state.sessions.find((item) => item.id === id)
        return Boolean(session?.pinned)
    })
})

const refresh = () => {
    clearTimeout(refreshTimer)
    now.value = Date.now()
    const midnight = new Date(now.value).setHours(24, 0, 0, 0)
    refreshTimer = setTimeout(refresh, midnight - now.value)
}

const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
        refresh()
    }
}

onMounted(() => {
    refresh()
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('focus', refresh)
})

onBeforeUnmount(() => {
    clearTimeout(refreshTimer)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    window.removeEventListener('focus', refresh)
})

const collapse = () => {
    if (props.mobile) {
        Chat.closeMobileSider()
        return
    }
    Settings.setSiderCollapsed(true)
}

const createChat = () => {
    exitSelect()
    Chat.newChat()
}

const openSettings = () => {
    Chat.closeMobileSider()
    router.push({ name: 'settings' })
}

const toggleTheme = () => {
    Settings.setThemePreference(theme.value === 'dark' ? 'light' : 'dark')
}

const enterSelect = (session) => {
    selectMode.value = true
    if (session && !selectedIds.value.includes(session.id)) {
        selectedIds.value.push(session.id)
    }
}

const exitSelect = () => {
    selectMode.value = false
    selectedIds.value = []
}

const toggleSelected = (id) => {
    const index = selectedIds.value.indexOf(id)
    if (index >= 0) {
        selectedIds.value.splice(index, 1)
    } else {
        selectedIds.value.push(id)
    }
}

const onLongPress = (session) => {
    if (!selectMode.value) {
        enterSelect(session)
        return
    }
    toggleSelected(session.id)
}

const togglePinSelected = () => {
    if (selectedIds.value.length === 0) {
        return
    }
    const pin = !allPinned.value
    const count = Chat.setSessionsPinned(selectedIds.value, pin)
    if (count > 0) {
        toast.success(t(pin ? 'chatsPinned' : 'chatsUnpinned', { count }))
    }
    exitSelect()
}

const askDelete = (session) => {
    deleting.value = session
}

const closeDelete = () => {
    if (!deletePending.value) {
        deleting.value = null
        deleteOpen.value = false
    }
}

const onDeleteOpenChange = (value) => {
    if (!value) {
        closeDelete()
    }
}

const onStatsOpenChange = (value) => {
    if (!value) {
        statsSession.value = null
    }
}

const confirmDelete = async () => {
    if (!deleting.value) {
        return
    }
    deletePending.value = true
    const success = Chat.removeSession(deleting.value.id)
    deletePending.value = false
    if (success) {
        deleting.value = null
    } else {
        toast.danger(t('sessionDeleteFailed'))
    }
}

const confirmDeleteSelected = () => {
    if (selectedIds.value.length === 0) {
        return
    }
    const count = Chat.removeSessions(selectedIds.value)
    deleteOpen.value = false
    if (count > 0) {
        toast.success(t('chatsDeleted', { count }))
        exitSelect()
    } else {
        toast.danger(t('sessionDeleteFailed'))
    }
}
</script>

<style scoped>
.sider {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    box-sizing: border-box;
    width: 261px;
    height: 100%;
    padding: 6px 12px 0;
    border-right: 1px solid var(--dsw-alias-border-l1);
    background-color: var(--dsw-specific-sidebar-fill);
    animation: vcd_fade_in 0.24s var(--wa_ease_out);
}

.sider_toolbar {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
    box-sizing: border-box;
    height: 48px;
    padding: 4px 0 6px;
}

.toolbar_spacer {
    flex: 1;
}

.select_header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-shrink: 0;
    box-sizing: border-box;
    height: 48px;
    padding: 4px 0 6px 4px;
}

.select_title {
    min-width: 0;
    overflow: hidden;
    font-size: 15px;
    line-height: 22px;
    font-weight: 600;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: var(--dsw-alias-label-primary);
    animation: select_in 0.22s var(--wa_ease_out);
}

.sider_list_wrap {
    position: relative;
    flex: 1;
    min-height: 0;
    margin-top: 2px;
}

.sider_list {
    height: 100%;
    margin: 0 -2px;
    padding: 0 2px 8px;
    overflow-y: auto;
}

.session_section {
    position: relative;
    margin-top: 16px;
    padding-top: 4px;

    &:first-child {
        margin-top: 0;
    }
}

.pinned_section {
    margin-top: 0;
    padding-top: 0;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--dsw-alias-border-l2-darkmode-thin);
}

.session_section_header {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 2px;
    padding: 2px 10px;
    font-size: 12px;
    line-height: 18px;
    font-weight: 500;
    color: var(--dsw-alias-label-tertiary);
    background-color: var(--dsw-specific-sidebar-fill);
    user-select: none;
}

.session_items {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.session_empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 48px 16px;
    font-size: 13px;
    line-height: 20px;
    color: var(--dsw-alias-label-tertiary);
    text-align: center;
    animation: vcd_fade_in 0.2s var(--wa_ease_out);
}

.sider_bottom {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
    height: 64px;
}

.settings_entry {
    display: flex;
    flex: 1;
    min-width: 0;
    align-items: center;
    box-sizing: border-box;
    width: 100%;
    margin-block: auto;
    padding: 6px 2px 6px 6px;
    border: none;
    border-radius: 12px;
    background: none;
    font: inherit;
    text-align: left;
    cursor: pointer;
    user-select: none;
    outline: none;
    transition: background-color var(--wa_duration_fast) var(--wa_ease_out);

    &:hover {
        background-color: var(--dsw-specific-sidebar-nav-item-hover);
    }

    &:focus-visible {
        box-shadow: inset 0 0 0 2px var(--dsw-alias-button-primary-fill);
    }
}

.settings_icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    color: var(--dsw-alias-label-primary);
}

.settings_label {
    min-width: 0;
    margin-left: 4px;
    overflow: hidden;
    font-size: 14px;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: var(--dsw-alias-label-primary);
}

.selection_actions {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    height: 44px;
    margin: 10px -4px;
    padding: 0 8px;
    border-top: 1px solid var(--dsw-alias-border-l2-darkmode-thin);
    background: var(--dsw-specific-sidebar-fill);
}

.selection_action {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    gap: 7px;
    height: 36px;
    padding: 0 8px;
    border: none;
    border-radius: 12px;
    background: transparent;
    color: var(--dsw-alias-label-primary);
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color var(--wa_duration_fast) var(--wa_ease_out);

    &:hover:not(:disabled) {
        background: var(--dsw-alias-interactive-bg-hover);
    }

    &:disabled {
        opacity: 0.38;
        cursor: not-allowed;
    }
}

.selection_action.danger {
    color: var(--dsw-alias-state-error-primary);
}

.selection_divider {
    width: 1px;
    height: 22px;
    background: var(--dsw-alias-border-l2);
}

.sider.mobile {
    width: min(360px, calc(100vw - 40px));
    max-width: calc(100vw - 40px);
    padding: 0 12px;

    .sider_toolbar {
        height: calc(56px + env(safe-area-inset-top));
        padding: calc(10px + env(safe-area-inset-top)) 0 6px;
    }

    .session_section_header {
        padding: 4px 10px 3px;
        font-size: 14px;
        line-height: 22px;
    }

    .sider_bottom {
        height: auto;
        padding: 12px 0 calc(20px + env(safe-area-inset-bottom));
    }

    .settings_entry {
        padding: 9px 10px;
    }

    .settings_icon {
        width: auto;
        height: auto;
    }

    .settings_label {
        margin-left: 10px;
        font-size: 16px;
        line-height: 22px;
    }

    .select_header {
        height: calc(56px + env(safe-area-inset-top));
        padding: calc(10px + env(safe-area-inset-top)) 0 6px 4px;
    }

    .selection_actions {
        height: 44px;
        margin: 8px 0 calc(4px + env(safe-area-inset-bottom));
        padding: 0;
        background: transparent;
        border-top-color: var(--dsw-alias-border-l2);
    }
}

.sider.selecting .sider_list_wrap {
    margin-top: 2px;
}

.session_group-enter-active,
.session_group-leave-active {
    transition: opacity 0.2s var(--wa_ease_out);
}

.session_group-enter-from,
.session_group-leave-to {
    opacity: 0;
}

.session_item-enter-active,
.session_item-leave-active,
.session_item-move {
    transition:
        opacity 0.22s var(--wa_ease_out),
        transform 0.22s var(--wa_ease_out);
}

.session_item-enter-from {
    opacity: 0;
    transform: translateX(-8px);
}

.session_item-leave-to {
    opacity: 0;
    transform: translateX(-8px);
}

.selection_bar-enter-active,
.selection_bar-leave-active {
    transition:
        opacity 0.2s var(--wa_ease_out),
        transform 0.24s var(--wa_ease_spring);
}

.selection_bar-enter-from,
.selection_bar-leave-to {
    opacity: 0;
    transform: translateY(12px);
}

@keyframes select_in {
    from {
        opacity: 0;
        transform: translateX(-8px);
    }
}

@media (prefers-reduced-motion: reduce) {
    .sider,
    .select_title,
    .selection_bar-enter-active,
    .selection_bar-leave-active,
    .session_item-enter-active,
    .session_item-leave-active,
    .session_item-move {
        animation: none;
        transition: none;
    }
}
</style>
