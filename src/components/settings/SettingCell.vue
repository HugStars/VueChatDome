<template>
    <div class="setting_cell">
        <div class="setting_text">
            <div class="setting_label">{{ label }}</div>
            <div
                v-if="status || description"
                class="setting_description"
                :class="{ error: statusError }"
            >{{ status || description }}</div>
        </div>
        <div class="setting_action">
            <slot />
        </div>
    </div>
</template>

<script setup>
defineProps({
    label: {
        type: String,
        required: true
    },
    description: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        default: ''
    },
    statusError: Boolean
})
</script>

<style scoped>
.setting_cell {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 60px;
    padding: 12px 0;
    font-size: 14px;
    line-height: 22px;
}

.setting_cell + .setting_cell {
    box-shadow: inset 0 1px 0 0 var(--dsw-alias-border-l1);
}

.setting_text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    padding-right: 16px;
}

.setting_label {
    font-size: 14px;
    line-height: 22px;
    color: var(--dsw-alias-label-primary);
}

.setting_description {
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
}

.setting_description.error {
    color: var(--dsw-alias-state-error-primary);
}

.setting_action {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
    max-width: 100%;
}

@media not all and (min-width: 768px) {
    .setting_cell {
        flex-wrap: nowrap;
        gap: 10px;
    }

    .setting_text {
        padding-right: 8px;
    }

    .setting_action {
        width: auto;
        flex-shrink: 0;
    }
}
</style>
