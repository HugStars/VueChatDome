<template>
    <div class="welcome_container">
        <MobileHeader v-if="isMobile" />
        <div class="welcome_main">
            <div class="welcome_greeting">
                <BrandMark class="welcome_logo" gradient />
                <span class="greeting_text">{{ greeting }}</span>
            </div>
            <div class="welcome_input">
                <ChatInput :session-id="null" />
            </div>
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import ChatInput from '../chatInput/ChatInput.vue'
import MobileHeader from './MobileHeader.vue'
import { useTranslate } from '../../i18n/index.js'
import { useIsMobile } from '../../composables/useViewport.js'
import BrandMark from '../base/BrandMark.vue'

const t = useTranslate()
const isMobile = useIsMobile()

const greeting = computed(() => {
    const hour = new Date().getHours()
    if (hour >= 5 && hour < 12) {
        return t('welcomeGreetingMorning')
    }
    if (hour >= 12 && hour < 18) {
        return t('welcomeGreetingAfternoon')
    }
    return t('welcomeGreetingEvening')
})
</script>

<style scoped>
.welcome_container {
    position: absolute;
    inset: 0;
    display: flex;
}

.welcome_main {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 100%;
    max-width: var(--message-list-max-width);
    margin: auto;
    padding: 0 32px 64px;
}

.welcome_greeting {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    margin-bottom: 21px;
    font-size: 24px;
    line-height: 32px;
    font-weight: 600;
    text-align: center;
    color: var(--dsw-alias-label-primary);
}

.welcome_logo {
    display: block;
    width: 46px;
    height: 46px;
    margin-bottom: 14px;
    color: var(--dsw-alias-brand-primary);
    filter: drop-shadow(
        0 8px 18px color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, transparent)
    );
    animation: logo_in 0.6s var(--wa_ease_spring) both;
}

.greeting_text {
    display: inline-block;
    background: linear-gradient(
        100deg,
        var(--dsw-alias-label-primary) 0%,
        var(--dsw-alias-label-primary) 45%,
        var(--dsw-static-blue-500) 55%,
        var(--dsw-alias-label-primary) 70%
    );
    background-size: 220% 100%;
    background-clip: text;
    -webkit-background-clip: text;
    color: transparent;
    animation:
        welcome_in 0.55s var(--wa_ease_out) both,
        welcome_shine 4.5s ease-in-out 0.6s infinite;
}

.welcome_input {
    width: 100%;
    animation: input_in 0.5s 0.08s var(--wa_ease_out) both;
}

@keyframes welcome_in {
    from {
        opacity: 0;
        transform: translateY(8px);
        filter: blur(3px);
    }
}

@keyframes logo_in {
    from {
        opacity: 0;
        transform: scale(0.7) translateY(8px);
    }
}

@keyframes welcome_shine {
    0%,
    100% {
        background-position: 100% 0;
    }

    50% {
        background-position: 0 0;
    }
}

@keyframes input_in {
    from {
        opacity: 0;
        transform: translateY(14px) scale(0.99);
    }
}

@media (max-width: 439px) {
    .welcome_greeting {
        font-size: 20px;
        line-height: 28px;
        font-weight: 500;
    }
}

@media not all and (min-width: 768px) {
    .welcome_container {
        flex-direction: column;
    }

    .welcome_main {
        flex: 1;
        min-height: 0;
        justify-content: flex-end;
        max-width: none;
        margin: 0;
        padding: 0 16px calc(16px + env(safe-area-inset-bottom));
    }

    .welcome_greeting {
        flex-shrink: 0;
        margin: auto 0;
    }
}

@media (prefers-reduced-motion: reduce) {
    .greeting_text {
        animation: none;
        color: var(--dsw-alias-label-primary);
        background: none;
    }

    .welcome_input {
        animation: none;
    }
}
</style>
