<template>
    <div
        v-if="versions.ids.length > 1"
        class="branch_switcher"
        :aria-label="t('messageVersions')"
    >
        <IconAction
            icon="chevron-left"
            :label="t('previousVersion')"
            size="sm"
            :disabled="disabled || versions.index <= 0"
            @click="select(versions.index - 1)"
        />
        <span class="branch_count">{{ versions.index + 1 }} / {{ versions.ids.length }}</span>
        <IconAction
            icon="chevron"
            :label="t('nextVersion')"
            size="sm"
            :disabled="disabled || versions.index >= versions.ids.length - 1"
            @click="select(versions.index + 1)"
        />
    </div>
</template>

<script setup>
import IconAction from '../base/IconAction.vue'
import { useTranslate } from '../../i18n/index.js'

const props = defineProps({
    versions: {
        type: Object,
        required: true
    },
    disabled: Boolean
})

const emit = defineEmits(['select'])
const t = useTranslate()

const select = (index) => {
    if (props.disabled || index < 0 || index >= props.versions.ids.length) {
        return
    }
    emit('select', props.versions.ids[index])
}
</script>

<style scoped>
.branch_switcher {
    display: flex;
    align-items: center;
    gap: 2px;
    height: 28px;
}

.branch_count {
    color: var(--dsw-alias-label-tertiary);
    font-size: 15px;
    line-height: 18px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    user-select: none;
}
</style>
