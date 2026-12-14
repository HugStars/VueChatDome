<template>
    <span class="site_logo" :style="sizeStyle">
        <img
            v-if="state !== 'error' && url"
            :src="url"
            alt=""
            class="site_img"
            :style="{ display: state === 'loaded' ? 'block' : 'none' }"
            @load="state = 'loaded'"
            @error="state = 'error'"
        />
        <span v-else class="site_placeholder">
            <AppIcon name="link" :size="fallbackSize" />
        </span>
        <span v-if="state === 'loading'" class="site_skeleton" />
    </span>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { AppIcon } from 'wash-ui'

const props = defineProps({
    url: {
        type: String,
        default: ''
    },
    size: {
        type: [Number, String],
        default: 18
    }
})

const state = ref(props.url ? 'loading' : 'error')

watch(
    () => props.url,
    (value) => {
        state.value = value ? 'loading' : 'error'
    }
)

const sizeStyle = computed(() => {
    const value = typeof props.size === 'number' ? `${props.size}px` : props.size
    return { width: value, height: value }
})

const fallbackSize = computed(() => {
    const value = Number.parseFloat(String(props.size)) || 18
    return Math.round(value * 0.65)
})
</script>

<style scoped>
.site_logo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    overflow: hidden;
    border-radius: 50%;
    background-color: var(--dsw-alias-markdown-citation);
}

.site_img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.site_placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    color: var(--dsw-alias-label-tertiary);
}

.site_skeleton {
    position: absolute;
    inset: 0;
    background: linear-gradient(
        90deg,
        var(--dsw-alias-bg-skeleton) 25%,
        var(--dsw-alias-interactive-bg-hover) 50%,
        var(--dsw-alias-bg-skeleton) 75%
    );
    background-size: 300% 100%;
    animation: vcd_shimmer 1.2s infinite linear;
}

.site_logo {
    position: relative;
}
</style>
