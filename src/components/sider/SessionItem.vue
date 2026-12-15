<template>
    <div
        v-if="!editing"
        class="session_item"
        :class="{ active, selecting: selectMode, selected }"
        @click="onClick"
        @contextmenu.prevent.stop="onContextMenu"
        @pointerdown="onPointerDown"
        @pointerup="cancelLongPress"
        @pointerleave="cancelLongPress"
        @pointercancel="cancelLongPress"
        @pointermove="onPointerMove"
    >
        <span
            v-if="selectMode"
            class="session_check"
            :class="{ on: selected }"
            :aria-checked="selected"
            role="checkbox"
            tabindex="0"
            @click.stop="emit('toggle-select')"
            @keydown.enter.stop="emit('toggle-select')"
            @keydown.space.prevent.stop="emit('toggle-select')"
        >
            <AppIcon v-if="selected" name="check" :size="13" />
        </span>
        <div class="session_title">{{ displayTitle }}</div>
        <div v-if="!selectMode" class="session_action" @click.stop>
            <IconAction
                icon="trend"
                :label="t('sessionStats')"
                size="sm"
                :icon-size="15"
                @click.stop="emit('stats', session)"
            />
            <AppPopover
                v-model:open="menuOpen"
                placement="bottom-left"
                :width="184"
                :gap="4"
                :padding="6"
                role="menu"
                :aria-label="t('more')"
            >
                <template #trigger="{ triggerProps }">
                    <IconAction
                        v-bind="triggerProps"
                        icon="more"
                        :label="t('more')"
                        size="sm"
                        :icon-size="16"
                        :tooltip-disabled="menuOpen"
                        @click.stop
                    />
                </template>
                <div class="menu_list">
                    <button type="button" class="menu_option" @click="togglePin">
                        <AppIcon name="star" :size="16" />
                        <span>{{ t(session.pinned ? 'unpinChat' : 'pinChat') }}</span>
                    </button>
                    <button type="button" class="menu_option" @click="startRename">
                        <AppIcon name="edit" :size="16" />
                        <span>{{ t('sessionItemMenuRenameOption') }}</span>
                    </button>
                    <button type="button" class="menu_option" @click="requestSelect">
                        <AppIcon :icon="MULTI_SELECT_ICON" :size="16" :morph="false" />
                        <span>{{ t('selectChats') }}</span>
                    </button>
                    <button type="button" class="menu_option danger" @click="requestDelete">
                        <AppIcon name="trash" :size="16" />
                        <span>{{ t('delete') }}</span>
                    </button>
                </div>
            </AppPopover>
        </div>
    </div>

    <input
        v-else
        ref="inputRef"
        v-model="draft"
        class="session_rename_input"
        :aria-label="t('sessionItemMenuRenameOption')"
        @focus="selectAll"
        @blur="finishRename"
        @keydown="onKeydown"
    />
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { AppIcon, AppPopover } from 'wash-ui'
import IconAction from '../base/IconAction.vue'
import { useTranslate } from '../../i18n/index.js'
import { useChatStore } from '../../stores/chat.js'
import { MULTI_SELECT_ICON } from './multiSelectIcon.js'

const props = defineProps({
    session: {
        type: Object,
        required: true
    },
    active: Boolean,
    selectMode: Boolean,
    selected: Boolean
})

const emit = defineEmits(['delete', 'toggle-select', 'long-press', 'stats'])

const t = useTranslate()
const Chat = useChatStore()
const editing = ref(false)
const menuOpen = ref(false)
const draft = ref('')
const inputRef = ref(null)
const displayTitle = computed(() => props.session.title || t('untitledChat'))

let pressTimer = null
let startPoint = null
let longPressed = false

const clearPressTimer = () => {
    clearTimeout(pressTimer)
    pressTimer = null
    startPoint = null
}

const onPointerDown = (event) => {
    if (props.selectMode || event.button !== 0 || event.target.closest('button')) {
        return
    }
    startPoint = { x: event.clientX, y: event.clientY }
    clearTimeout(pressTimer)
    pressTimer = setTimeout(() => {
        pressTimer = null
        longPressed = true
        emit('long-press', props.session)
    }, 520)
}

const onPointerMove = (event) => {
    if (!pressTimer || !startPoint) {
        return
    }
    if (Math.abs(event.clientX - startPoint.x) > 6 || Math.abs(event.clientY - startPoint.y) > 6) {
        clearPressTimer()
    }
}

const cancelLongPress = () => {
    clearPressTimer()
}

const onClick = () => {
    if (longPressed) {
        longPressed = false
        return
    }
    if (props.selectMode) {
        emit('toggle-select')
        return
    }
    Chat.selectSession(props.session.id)
}

const onContextMenu = () => {
    if (props.selectMode || editing.value) {
        return
    }
    menuOpen.value = true
}

const togglePin = () => {
    menuOpen.value = false
    Chat.setSessionsPinned([props.session.id], !props.session.pinned)
}

const startRename = () => {
    menuOpen.value = false
    draft.value = displayTitle.value
    editing.value = true
    const focus = () => {
        inputRef.value?.focus()
        inputRef.value?.select()
    }
    nextTick(focus)
    setTimeout(focus, 280)
}

const selectAll = (event) => {
    event.target.select()
}

const finishRename = () => {
    if (!editing.value) {
        return
    }
    editing.value = false
    const title = draft.value.trim()
    if (title && title !== displayTitle.value) {
        Chat.renameSession(props.session.id, title)
    }
}

const onKeydown = (event) => {
    if (event.isComposing) {
        return
    }
    if (event.key === 'Enter') {
        finishRename()
    } else if (event.key === 'Escape') {
        editing.value = false
    }
}

const requestDelete = () => {
    menuOpen.value = false
    emit('delete', props.session)
}

const requestSelect = () => {
    menuOpen.value = false
    emit('long-press', props.session)
}

onBeforeUnmount(clearPressTimer)
</script>

<style scoped>
.session_item {
    position: relative;
    display: flex;
    align-items: center;
    box-sizing: border-box;
    height: 40px;
    padding: 9px 6px 9px 10px;
    border-radius: 12px;
    font-size: 14px;
    line-height: 22px;
    color: var(--dsw-alias-label-primary);
    cursor: pointer;
    user-select: none;
    transition:
        background-color var(--wa_duration_fast) var(--wa_ease_out),
        padding var(--wa_duration_base) var(--wa_ease_out);

    &.active {
        background-color: color-mix(in srgb, var(--dsw-static-blue-500) 10%, transparent);
        color: var(--dsw-alias-brand-text);
    }

    &.selecting {
        padding-left: 8px;
    }

    &.selected {
        background-color: var(--dsw-alias-button-ghost-active-fill);
    }

    @media (hover: hover) {
        &:not(.active):not(.selecting):hover {
            background-color: var(--dsw-specific-sidebar-nav-item-hover);
        }

        &:hover,
        &.active {
            .session_action {
                display: flex;
            }
        }
    }
}

.session_check {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    box-sizing: border-box;
    width: 22px;
    height: 22px;
    margin-right: 10px;
    border: 1.5px solid var(--dsw-alias-border-l3);
    border-radius: 50%;
    color: var(--dsw-static-neutral-bluish-00);
    background: transparent;
    cursor: pointer;
    outline: none;
    transition:
        background-color var(--wa_duration_fast) var(--wa_ease_out),
        border-color var(--wa_duration_fast) var(--wa_ease_out),
        transform var(--wa_duration_base) var(--wa_ease_spring);

    &:active {
        transform: scale(0.88);
    }

    &:focus-visible {
        box-shadow: 0 0 0 2px var(--dsw-alias-brand-primary);
    }

    &.on {
        border-color: var(--dsw-alias-brand-primary);
        background: var(--dsw-alias-brand-primary);
        animation: check_pop 0.22s var(--wa_ease_spring);
    }
}

@keyframes check_pop {
    from {
        transform: scale(0.75);
    }
}

.session_title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    line-height: 18px;
}

.session_action {
    display: none;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
    margin-left: 4px;
}

.session_rename_input {
    box-sizing: border-box;
    width: 100%;
    height: 40px;
    padding: 0 10px;
    border-radius: 12px;
    border: 1px solid var(--dsw-alias-brand-primary);
    background-color: var(--dsw-specific-input-major);
    color: var(--dsw-alias-label-primary);
    font: inherit;
    font-size: 14px;
    outline: none;
    box-shadow: 0 0 0 3px rgba(57, 100, 254, 0.12);
    animation: vcd_fade_in 0.16s var(--wa_ease_out);
}

.menu_list {
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.menu_option {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 8px 10px;
    border: none;
    border-radius: 9px;
    background: transparent;
    color: var(--dsw-alias-label-primary);
    font: inherit;
    font-size: 13px;
    text-align: left;
    cursor: pointer;
    transition: background-color var(--wa_duration_fast) var(--wa_ease_out);

    &:hover {
        background-color: var(--dsw-alias-interactive-bg-hover);
    }
}

.menu_option.danger {
    color: var(--dsw-alias-state-error-primary);

    &:hover {
        background-color: var(--dsw-alias-interactive-bg-hover-danger);
    }
}

@media (hover: none) {
    .session_action {
        display: flex;
    }
}

@media not all and (min-width: 768px) {
    .session_item {
        height: 44px;
        padding: 11px 6px 11px 12px;
        border-radius: 16px;
        font-size: 16px;

        &.selecting {
            padding-left: 10px;
        }
    }

    .session_action {
        display: flex;
    }

    .session_check {
        width: 24px;
        height: 24px;
        margin-right: 12px;
    }

    .session_title {
        line-height: 22px;
    }

    .session_rename_input {
        height: 44px;
        padding: 0 12px;
        border-radius: 16px;
        font-size: 16px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .session_item,
    .session_check {
        transition: none;
        animation: none;
    }
}
</style>
