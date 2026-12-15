<template>
    <span class="page_link" :class="page.status === 'failed' || !page.url ? 'failed' : 'done'">
        <AppTooltip
            v-if="page.status === 'failed'"
            :content="failedTip || ''"
            :delay="TOOLTIP_DELAY"
            placement="top"
            align="center"
        >
            <span class="page_text">{{ page.title }}</span>
        </AppTooltip>
        <a v-else class="page_text" :href="page.url" target="_blank" rel="noreferrer">
            {{ page.title }}
        </a>
        <span class="page_icon">
            <AppIcon name="link" :size="12" />
        </span>
    </span>
</template>

<script setup>
import { AppIcon, AppTooltip } from 'wash-ui'
import { TOOLTIP_DELAY } from '../../constants/tooltip.js'

defineProps({
    page: {
        type: Object,
        required: true
    },
    failedTip: {
        type: String,
        default: ''
    }
})
</script>

<style scoped>
.page_link {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    margin-right: 6px;
    white-space: nowrap;
}

.page_text {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font: var(--dsw-font-xs-13);
    text-decoration-line: underline;
    text-decoration-style: dotted;
    text-decoration-color: var(--dsw-alias-label-caption);
    text-underline-offset: 4px;
    transition: color 0.2s;
}

.page_icon {
    position: relative;
    bottom: 1px;
    display: flex;
}

.done .page_text {
    color: var(--dsw-alias-label-secondary);

    &:hover {
        color: var(--dsw-alias-label-primary);
        text-decoration-color: var(--dsw-alias-label-tertiary);
    }
}

.failed .page_text,
.failed .page_icon {
    cursor: not-allowed;
    color: var(--dsw-alias-label-caption);
}
</style>

