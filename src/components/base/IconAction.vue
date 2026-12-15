<template>
    <AppTooltip
        v-if="label"
        :content="label"
        :placement="placement"
        :align="align"
        :delay="TOOLTIP_DELAY"
        :disabled="tooltipDisabled || tooltipSuppressed"
    >
        <button
            type="button"
            v-bind="$attrs"
            class="icon_action_btn"
            :class="[`icon_${size}`, { primary: variant === 'primary', accent: variant === 'accent' }]"
            :aria-label="label"
            :disabled="disabled"
            @pointerdown="onPointerDown"
            @pointerover="onPointerOver"
            @pointerup="onPointerUp"
            @pointercancel="onPointerUp"
            @pointerleave="onPointerUp"
            @contextmenu="onContextMenu"
            @click="onClick"
        >
            <AppIcon v-if="iconData" :icon="iconData" :size="iconSize" :morph="false" />
            <AppIcon v-else :name="icon" :size="iconSize" />
        </button>
    </AppTooltip>
    <button
        v-else
        type="button"
        v-bind="$attrs"
        class="icon_action_btn"
        :class="[`icon_${size}`, { primary: variant === 'primary', accent: variant === 'accent' }]"
        :disabled="disabled"
        @pointerdown="onPointerDown"
        @pointerover="onPointerOver"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
        @pointerleave="onPointerUp"
        @contextmenu="onContextMenu"
        @click="onClick"
    >
        <AppIcon v-if="iconData" :icon="iconData" :size="iconSize" :morph="false" />
        <AppIcon v-else :name="icon" :size="iconSize" />
    </button>
</template>

<script setup>
import { AppIcon, AppTooltip } from 'wash-ui'
import { TOOLTIP_DELAY } from '../../constants/tooltip.js'
import { useTooltipSuppress } from '../../composables/useTooltipSuppress.js'

defineOptions({ inheritAttrs: false })

defineProps({
    /** WashUI 图标名 */
    icon: {
        type: String,
        default: ''
    },
    /** 自定义图标数据，传入后优先于 icon；通过 AppIcon 的 icon 属性渲染 */
    iconData: {
        type: Array,
        default: null
    },
    /** 提示文案，同时作为无障碍名称 */
    label: {
        type: String,
        default: ''
    },
    /**
     * 按钮尺寸
     * @type {'xs' | 'sm' | 'md' | 'lg'}
     */
    size: {
        type: String,
        default: 'sm'
    },
    iconSize: {
        type: [Number, String],
        default: 16
    },
    /**
     * 按钮外观
     * @type {'ghost' | 'line' | 'solid' | 'danger' | 'primary' | 'accent'}
     */
    variant: {
        type: String,
        default: 'ghost'
    },
    /**
     * 提示位置
     * @type {'top' | 'bottom'}
     */
    placement: {
        type: String,
        default: 'bottom'
    },
    /**
     * 提示水平对齐
     * @type {'start' | 'center' | 'end'}
     */
    align: {
        type: String,
        default: 'center'
    },
    active: Boolean,
    disabled: Boolean,
    /** 禁用悬浮提示，例如弹出层已打开时 */
    tooltipDisabled: Boolean
})

const emit = defineEmits(['click'])
const {
    suppressed: tooltipSuppressed,
    consumeClick,
    onPointerDown,
    onPointerOver,
    onPointerUp,
    onContextMenu
} = useTooltipSuppress()

/** 长按只预览提示，普通点击收起提示后再触发操作 */
const onClick = (event) => {
    if (consumeClick()) {
        return
    }
    emit('click', event)
}
</script>

<style scoped>
.icon_action_btn {
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    padding: 0;
    border: 0;
    border-radius: 50%;
    color: var(--dsw-alias-label-tertiary);
    background: transparent;
    cursor: pointer;
    outline: none;
    transition:
        background-color var(--wa_duration_fast) var(--wa_ease_out),
        color var(--wa_duration_fast) var(--wa_ease_out),
        transform var(--wa_duration_base) var(--wa_ease_spring);

    &:hover:not(:disabled) {
        color: var(--dsw-alias-brand-text);
        background: var(--dsw-alias-interactive-bg-hover);
    }

    &:active:not(:disabled) {
        transform: scale(0.9);
        background: var(--dsw-alias-interactive-bg-active);
    }

    &:focus-visible {
        box-shadow: 0 0 0 2px var(--dsw-alias-button-primary-fill);
    }

    &:disabled {
        color: var(--dsw-alias-label-caption);
        cursor: not-allowed;
        opacity: 0.45;
    }
}

.icon_action_btn.primary {
    color: var(--dsw-alias-label-primary);
}

.icon_action_btn.accent {
    color: var(--dsw-alias-brand-text);
}

.icon_action_btn.accent:hover:not(:disabled) {
    color: var(--dsw-alias-brand-text);
}

.icon_xs {
    width: var(--wa_size_icon_btn_xs);
    height: var(--wa_size_icon_btn_xs);
}

.icon_sm {
    width: var(--wa_size_icon_btn_sm);
    height: var(--wa_size_icon_btn_sm);
}

.icon_md {
    width: var(--wa_size_icon_btn_md);
    height: var(--wa_size_icon_btn_md);
}

.icon_lg {
    width: var(--wa_size_icon_btn_lg);
    height: var(--wa_size_icon_btn_lg);
}

@media (prefers-reduced-motion: reduce) {
    .icon_action_btn {
        transition: none;
    }
}
</style>
