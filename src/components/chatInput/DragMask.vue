<template>
    <Teleport to="body">
        <div class="drag_mask">
            <div class="drag_wrap">
                <div class="drag_art" aria-hidden="true">
                    <span class="drag_chip chip_a">
                        <AppIcon name="file" :size="22" />
                    </span>
                    <span class="drag_chip chip_b">
                        <AppIcon name="image" :size="22" />
                    </span>
                    <span class="drag_core">
                        <AppIcon name="upload" :size="42" />
                    </span>
                </div>
                <div class="drag_title">{{ t('dragFileToUpload') }}</div>
                <div class="drag_desc">{{ t('dragFileDesc', { count: 50, size: 64 }) }}</div>
            </div>
        </div>
    </Teleport>
</template>

<script setup>
import { AppIcon } from 'wash-ui'
import { useTranslate } from '../../i18n/index.js'

const t = useTranslate()
</script>

<style scoped>
.drag_mask {
    position: fixed;
    inset: 0;
    z-index: 45;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: copy;
    pointer-events: none;
    background-color: rgba(255, 255, 255, 0.7);
    -webkit-backdrop-filter: blur(10px);
    backdrop-filter: blur(10px);
    animation: vcd_fade_in 0.2s var(--wa_ease_out);
}

:global(body[data-ds-dark-theme]) .drag_mask {
    background-color: rgba(39, 39, 48, 0.7);
}

.drag_wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    box-sizing: border-box;
    width: 100%;
    margin-top: -3%;
    padding: 0 40px;
    color: var(--dsw-alias-label-primary);
    text-align: center;
}

.drag_art {
    position: relative;
    width: 180px;
    height: 130px;
}

.drag_core {
    position: absolute;
    top: 50%;
    left: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 92px;
    height: 92px;
    margin: -46px 0 0 -46px;
    border-radius: 28px;
    color: var(--dsw-static-neutral-bluish-00);
    background: linear-gradient(135deg, #3964fe, #679efe);
    box-shadow: 0 18px 40px rgba(57, 100, 254, 0.28);
    animation: core_float 2.4s ease-in-out infinite;
}

.drag_chip {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 52px;
    height: 52px;
    border-radius: 16px;
    color: var(--dsw-static-neutral-bluish-00);
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.12);
}

.chip_a {
    top: 2px;
    left: 4px;
    background: #8b76f6;
    rotate: -12deg;
    animation: chip_float_a 3s ease-in-out infinite;
}

.chip_b {
    right: 0;
    bottom: 4px;
    background: #05cfa4;
    rotate: 10deg;
    animation: chip_float_b 2.6s ease-in-out infinite;
}

.drag_title {
    margin-top: 16px;
    font-size: 20px;
    line-height: 28px;
}

.drag_desc {
    margin-top: 16px;
    font-size: 14px;
    line-height: 22px;
    color: var(--dsw-alias-label-tertiary);
}

@keyframes core_float {
    0%,
    100% {
        transform: translateY(0);
    }

    50% {
        transform: translateY(-8px);
    }
}

@keyframes chip_float_a {
    0%,
    100% {
        transform: translateY(0) rotate(-12deg);
    }

    50% {
        transform: translateY(10px) rotate(-7deg);
    }
}

@keyframes chip_float_b {
    0%,
    100% {
        transform: translateY(0) rotate(10deg);
    }

    50% {
        transform: translateY(-10px) rotate(5deg);
    }
}

@media (prefers-reduced-motion: reduce) {
    .drag_core,
    .chip_a,
    .chip_b {
        animation: none;
    }
}
</style>

