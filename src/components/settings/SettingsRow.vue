<template>
    <button type="button" class="settings_row" @click="$emit('click', $event)">
        <span class="settings_row_icon"><AppIcon :name="icon" :size="20" /></span>
        <span class="settings_row_label">{{ label }}</span>
        <span v-if="value" class="settings_row_value">{{ value }}</span>
        <span v-if="chevron" class="settings_row_arrow">
            <AppIcon name="chevron" :size="16" />
        </span>
    </button>
</template>

<script setup>
import { AppIcon } from 'wash-ui'

defineProps({
    icon: {
        type: String,
        required: true
    },
    label: {
        type: String,
        required: true
    },
    value: {
        type: String,
        default: ''
    },
    /** 是否显示右侧箭头；弹框类入口传 false */
    chevron: {
        type: Boolean,
        default: true
    }
})

defineEmits(['click'])
</script>

<style scoped>
.settings_row {
    display: flex;
    align-items: center;
    gap: 12px;
    box-sizing: border-box;
    width: 100%;
    min-height: 56px;
    padding: 8px 14px;
    border: none;
    background: transparent;
    color: var(--dsw-alias-label-primary);
    font: inherit;
    font-size: 15px;
    line-height: 22px;
    text-align: left;
    cursor: pointer;
    transition: background-color var(--wa_duration_fast) var(--wa_ease_out);

    &:hover {
        background-color: var(--dsw-alias-interactive-bg-hover);
    }

    &:active {
        background-color: var(--dsw-alias-interactive-bg-active);
    }

    &:focus-visible {
        outline: none;
        box-shadow: inset 0 0 0 2px var(--dsw-alias-button-primary-fill);
    }
}

.settings_row + .settings_row {
    box-shadow: inset 0 1px 0 0 var(--dsw-alias-border-l1);
}

.settings_row_icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 24px;
    height: 24px;
    color: var(--dsw-alias-brand-text);
}

.settings_row_label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}

.settings_row_value {
    flex-shrink: 0;
    max-width: 46%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 13px;
    line-height: 20px;
    color: var(--dsw-alias-label-tertiary);
}

.settings_row_arrow {
    display: flex;
    flex-shrink: 0;
    color: var(--dsw-alias-label-caption);
}

@media not all and (min-width: 768px) {
    .settings_row {
        min-height: 56px;
        padding: 8px 14px 8px 16px;
    }
}
</style>
