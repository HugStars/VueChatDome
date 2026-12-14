<template>
    <span class="reading_bars" :class="mode" aria-hidden="true">
        <span
            v-for="index in 4"
            :key="index"
            class="reading_bar"
            :style="{ animationDelay: `${(index - 1) * 0.12}s` }"
        />
    </span>
</template>

<script setup>
defineProps({
    /**
     * 动画模式
     * @type {'loading' | 'playing'}
     */
    mode: {
        type: String,
        default: 'loading'
    }
})
</script>

<style scoped>
.reading_bars {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 2px;
    width: 16px;
    height: 16px;
}

.reading_bar {
    width: 2px;
    height: 10px;
    border-radius: 1px;
    background: var(--dsw-static-neutral-300);
    transform-origin: center;
}

:global(body[data-ds-dark-theme]) .reading_bar {
    background: var(--dsw-static-neutral-550);
}

.loading .reading_bar {
    height: 4px;
    animation: loading_wave 1.5s linear infinite;
}

.playing .reading_bar {
    height: 14px;
    background: var(--dsw-alias-brand-primary);
    animation: playing_wave 1.1s ease-in-out infinite alternate;
}

.playing .reading_bar:nth-child(2) {
    animation-duration: 0.9s;
}

.playing .reading_bar:nth-child(3) {
    animation-duration: 1.3s;
}

.playing .reading_bar:nth-child(4) {
    animation-duration: 1s;
}

@keyframes loading_wave {
    0%,
    100% {
        fill-opacity: 1;
        opacity: 0.35;
        transform: scaleY(1);
    }

    50% {
        opacity: 1;
        transform: scaleY(1.8);
    }
}

@keyframes playing_wave {
    from {
        transform: scaleY(0.3);
    }

    to {
        transform: scaleY(1);
    }
}

@media (prefers-reduced-motion: reduce) {
    .loading .reading_bar,
    .playing .reading_bar {
        animation: none;
    }
}
</style>
