<template>
    <AppTooltip
        :max-width="380"
        :delay="TOOLTIP_DELAY"
        placement="top"
        align="center"
        :disabled="tooltipSuppressed"
    >
        <span
            class="ds-markdown-cite"
            role="link"
            tabindex="0"
            @pointerdown="onPointerDown"
            @pointerover="onPointerOver"
            @pointerup="onPointerUp"
            @pointercancel="onPointerUp"
            @pointerleave="onPointerUp"
            @contextmenu="onContextMenu"
            @click="onOpen"
            @keydown.enter="onOpen"
        >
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
import { TOOLTIP_DELAY } from '../../constants/tooltip.js'
import { useTooltipSuppress } from '../../composables/useTooltipSuppress.js'

const props = defineProps({
    source: {
        type: Object,
        required: true
    }
})

const {
    suppressed: tooltipSuppressed,
    consumeClick,
    onPointerDown,
    onPointerOver,
    onPointerUp,
    onContextMenu
} = useTooltipSuppress()

const open = (event) => {
    event.preventDefault()
    event.stopPropagation()
    window.open(props.source.url, '_blank', 'noopener,noreferrer')
}

/** 长按只预览提示，普通点击收起提示后再打开来源 */
const onOpen = (event) => {
    if (consumeClick()) {
        return
    }
    open(event)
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
