<template>
    <svg viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs v-if="gradient">
            <linearGradient :id="gradientId" x1="0" y1="0" x2="1" y2="1">
                <animateTransform
                    v-if="!reduced"
                    attributeName="gradientTransform"
                    type="translate"
                    values="-0.9 0; 0.9 0; -0.9 0"
                    dur="4.5s"
                    repeatCount="indefinite"
                />
                <stop class="brand_stop_a" offset="0%" stop-color="var(--dsw-alias-brand-primary)" />
                <stop class="brand_stop_b" offset="100%" stop-color="var(--dsw-static-blue-200)" />
            </linearGradient>
        </defs>
        <path
            :d="BRAND_PATH"
            :fill="gradient ? `url(#${gradientId})` : 'currentColor'"
        />
    </svg>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { BRAND_PATH } from '../../constants/brandPath.js'

defineOptions({ name: 'BrandMark' })

defineProps({
    /** 使用品牌色到浅品牌色的渐变填充 */
    gradient: Boolean
})

const gradientId = `brand-gradient-${useId()}`
const reduced = ref(false)
let media = null

const onChange = (event) => {
    reduced.value = event.matches
}

onMounted(() => {
    media = window.matchMedia('(prefers-reduced-motion: reduce)')
    reduced.value = media.matches
    media.addEventListener('change', onChange)
})

onBeforeUnmount(() => {
    media?.removeEventListener('change', onChange)
})
</script>

<style scoped>
svg {
    display: block;
    width: 100%;
    height: 100%;
}

.brand_stop_a,
.brand_stop_b {
    animation: brand_stop_breathe 4.5s ease-in-out infinite;
}

.brand_stop_b {
    animation-delay: 0.6s;
}

@keyframes brand_stop_breathe {
    0%,
    100% {
        stop-opacity: 1;
    }

    50% {
        stop-opacity: 0.72;
    }
}

@media (prefers-reduced-motion: reduce) {
    .brand_stop_a,
    .brand_stop_b {
        animation: none;
    }
}
</style>
