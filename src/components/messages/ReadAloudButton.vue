<template>
    <AppTooltip
        :content="status === 'idle' ? t('ttsPlay') : t('ttsStop')"
        :delay="TOOLTIP_DELAY"
        placement="bottom"
        align="center"
        :disabled="tooltipSuppressed"
    >
        <button
            type="button"
            class="read_aloud_button"
            :aria-label="status === 'idle' ? t('ttsPlay') : t('ttsStop')"
            @pointerdown="onPointerDown"
            @pointerover="onPointerOver"
            @pointerup="onPointerUp"
            @pointercancel="onPointerUp"
            @pointerleave="onPointerUp"
            @contextmenu="onContextMenu"
            @click="onToggle"
        >
            <AppIcon v-if="status === 'idle'" name="play" :size="16" />
            <ReadingBars v-else :mode="status" />
        </button>
    </AppTooltip>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { AppIcon, AppTooltip, toast } from 'wash-ui'
import ReadingBars from './ReadingBars.vue'
import { useTranslate } from '../../i18n/index.js'
import { useSettingsStore } from '../../stores/settings.js'
import { TOOLTIP_DELAY } from '../../constants/tooltip.js'
import { useTooltipSuppress } from '../../composables/useTooltipSuppress.js'
import { getVoicePitch, loadVoices, pickVoice, toSpeechText } from '../../utils/speech.js'

const props = defineProps({
    messageId: {
        type: String,
        default: ''
    },
    text: {
        type: String,
        default: ''
    }
})

const t = useTranslate()
const Settings = useSettingsStore()
const status = ref('idle')
const supported = typeof window !== 'undefined' && 'speechSynthesis' in window
let utterance = null
let playToken = 0
let startTimer = null

const clearStartTimer = () => {
    clearTimeout(startTimer)
    startTimer = null
}

const reset = () => {
    clearStartTimer()
    status.value = 'idle'
    utterance = null
}

const stop = () => {
    playToken += 1
    clearStartTimer()
    if (supported) {
        window.speechSynthesis.cancel()
    }
    reset()
}

const play = async (text) => {
    if (!supported) {
        toast.danger(t('ttsUnavailable'))
        return
    }
    const content = toSpeechText(text)
    if (!content) {
        toast.danger(t('ttsUnavailable'))
        return
    }

    // 同一时间只保留一条朗读
    const token = (playToken += 1)
    window.speechSynthesis.cancel()
    status.value = 'loading'
    const voices = await loadVoices()
    if (token !== playToken) {
        return
    }

    const instance = new SpeechSynthesisUtterance(content)
    const voice = pickVoice(Settings.state.ttsVoice, voices, Settings.state.locale)
    if (voice) {
        instance.voice = voice
        instance.lang = voice.lang
    } else {
        instance.lang = Settings.state.locale === 'en-US' ? 'en-US' : 'zh-CN'
    }
    instance.rate = Settings.state.ttsRate
    instance.pitch = getVoicePitch(Settings.state.ttsPitch)
    instance.volume = Settings.state.ttsVolume
    instance.onstart = () => {
        if (utterance === instance) {
            clearStartTimer()
            status.value = 'playing'
        }
    }
    instance.onend = () => {
        if (utterance === instance) {
            reset()
        }
    }
    instance.onerror = (event) => {
        if (utterance !== instance) {
            return
        }
        reset()
        if (event.error !== 'canceled' && event.error !== 'interrupted') {
            toast.danger(t('ttsFailed'))
        }
    }
    utterance = instance
    window.speechSynthesis.speak(instance)
    clearStartTimer()
    startTimer = setTimeout(() => {
        if (utterance !== instance || status.value !== 'loading') {
            return
        }
        stop()
        toast.danger(t('ttsVoiceFailed'))
    }, 5000)
}

const toggle = () => {
    if (status.value !== 'idle') {
        stop()
        return
    }
    play(props.text)
}

const {
    suppressed: tooltipSuppressed,
    consumeClick,
    onPointerDown,
    onPointerOver,
    onPointerUp,
    onContextMenu
} = useTooltipSuppress()

/** 长按只预览提示，普通点击收起提示后再切换朗读状态 */
const onToggle = () => {
    if (consumeClick()) {
        return
    }
    toggle()
}

onBeforeUnmount(stop)
</script>

<style scoped>
.read_aloud_button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--dsw-alias-label-tertiary);
    cursor: pointer;
    transition:
        background-color var(--wa_duration_fast) var(--wa_ease_out),
        color var(--wa_duration_fast) var(--wa_ease_out);

    &:hover {
        background-color: var(--dsw-alias-interactive-bg-hover);
        color: var(--dsw-alias-label-primary);
    }

    &:focus-visible {
        box-shadow: 0 0 0 2px var(--dsw-alias-button-primary-fill);
    }
}
</style>
