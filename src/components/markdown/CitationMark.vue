<template>
    <AppTooltip :max-width="380" :delay="300" placement="top" align="center">
        <span class="ds-markdown-cite" role="link" tabindex="0" @click="open" @keydown.enter="open">
            {{ source.index }}
        </span>
        <template #content>
            <div class="cite_card">
                <SourceCard :source="source" />
            </div>
        </template>
    </AppTooltip>
</template>

<script setup>
import { AppTooltip } from 'wash-ui'
import SourceCard from '../search/SourceCard.vue'

const props = defineProps({
    source: {
        type: Object,
        required: true
    }
})

const open = (event) => {
    event.preventDefault()
    event.stopPropagation()
    window.open(props.source.url, '_blank', 'noopener,noreferrer')
}
</script>

<style scoped>
.cite_card {
    margin: -5px -9px;
    width: min(340px, calc(100vw - 40px));
    padding: 14px 16px;
    border-radius: 12px;
    color: var(--dsw-alias-label-primary);
    background: var(--dsw-specific-menu);
    box-shadow: var(--dsw-shadow-lv3);
}
</style>
