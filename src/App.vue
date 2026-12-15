<template>
    <RouterView />
</template>

<script setup>
import { watch } from 'vue'
import { useTheme } from 'wash-ui'
import { useSettingsStore } from './stores/settings.js'
import { useChatStore } from './stores/chat.js'
import { useVisitsStore } from './stores/visits.js'
import { BRAND_PATH } from './constants/brandPath.js'

const Settings = useSettingsStore()
const Chat = useChatStore()
const Visits = useVisitsStore()
const { theme, setTheme } = useTheme()

Chat.initChat()
Visits.load()

const FONT_SCALES = [0.9, 0.95, 1, 1.08, 1.16]

const ACCENT_PALETTES = {
    blue: {
        50: '#edf3fe',
        100: '#e4edfd',
        200: '#d3e2ff',
        300: '#b7c8fe',
        400: '#679efe',
        450: '#5686fe',
        500: '#3964fe',
        600: '#4868b2'
    },
    teal: {
        50: '#e6faf7',
        100: '#ccf5ef',
        200: '#99eadd',
        300: '#5cd9c8',
        400: '#2ec4b0',
        450: '#1fb8a3',
        500: '#0aa693',
        600: '#0c8a7c'
    },
    green: {
        50: '#eafaf2',
        100: '#d2f5e4',
        200: '#a8ebcb',
        300: '#75dcaa',
        400: '#43cc89',
        450: '#2bc177',
        500: '#14a85f',
        600: '#108a4e'
    },
    purple: {
        50: '#f3efff',
        100: '#e7ddff',
        200: '#d1bfff',
        300: '#b49bfa',
        400: '#9a7cf5',
        450: '#8b68f6',
        500: '#7c55f0',
        600: '#6742c4'
    },
    indigo: {
        50: '#eef0ff',
        100: '#dfe3ff',
        200: '#c6cdff',
        300: '#a3afff',
        400: '#818fff',
        450: '#6a7bff',
        500: '#5565f2',
        600: '#444fc4'
    },
    pink: {
        50: '#fff0f7',
        100: '#ffdff0',
        200: '#ffc0e1',
        300: '#ff9bcf',
        400: '#f973b6',
        450: '#ef5aa6',
        500: '#e33f92',
        600: '#bf2b77'
    },
    orange: {
        50: '#fff4e8',
        100: '#ffe7cc',
        200: '#ffd099',
        300: '#ffb15c',
        400: '#ff9633',
        450: '#ff8420',
        500: '#f5750d',
        600: '#c75b09'
    },
    red: {
        50: '#fdeeee',
        100: '#fbdbdb',
        200: '#f6b7b7',
        300: '#ef8b8b',
        400: '#e76363',
        450: '#dd4b4b',
        500: '#cf3636',
        600: '#ab2828'
    }
}

const applyFontScale = () => {
    const scale = Settings.state.fontFollowSystem
        ? 1
        : FONT_SCALES[Settings.state.fontSize] ?? 1
    document.body.style.setProperty('--chat-font-scale', String(scale))
}

/**
 * 用当前主题色重绘 favicon
 * @param {string} color 主题色
 */
const applyFavicon = (color) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><path fill="${color}" d="${BRAND_PATH}"/></svg>`
    const link = document.querySelector('link[rel="icon"]')
    if (link) {
        link.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(svg)}`)
    }
}

const applyAccent = () => {
    const palette = ACCENT_PALETTES[Settings.state.accent] ?? ACCENT_PALETTES.blue
    for (const [shade, color] of Object.entries(palette)) {
        document.body.style.setProperty(`--dsw-static-blue-${shade}`, color)
    }
    applyFavicon(palette[500])
}

/** 应用代码块最大高度；0 表示不限制 */
const applyCodeBlockHeight = () => {
    const height = Settings.state.codeBlockHeight
    document.body.style.setProperty(
        '--code-block-max-height',
        height > 0 ? `${height}px` : 'none'
    )
}

/** 应用思考过程最大高度；0 表示不限制 */
const applyThinkingHeight = () => {
    const height = Settings.state.thinkingHeight
    document.body.style.setProperty(
        '--thinking-max-height',
        height > 0 ? `${height}px` : 'none'
    )
}

watch(
    () => [Settings.state.fontFollowSystem, Settings.state.fontSize],
    applyFontScale,
    { immediate: true }
)

watch(
    () => Settings.state.accent,
    applyAccent,
    { immediate: true }
)

watch(
    () => Settings.state.codeBlockHeight,
    applyCodeBlockHeight,
    { immediate: true }
)

watch(
    () => Settings.state.thinkingHeight,
    applyThinkingHeight,
    { immediate: true }
)

/**
 * 把实际主题同步到 body 与浏览器栏
 * @param {'light' | 'dark'} value 实际主题
 */
const applyTheme = (value) => {
    const body = document.body
    const dark = value === 'dark'

    // 切换帧禁用过渡，颜色一次性更新
    body.classList.add('change-theme')
    body.classList.toggle('dark', dark)
    body.classList.toggle('light', !dark)
    if (dark) {
        body.dataset.dsDarkTheme = 'dark'
    } else {
        delete body.dataset.dsDarkTheme
    }
    document.documentElement.style.colorScheme = value

    const background = dark ? '#151517' : '#ffffff'
    document.documentElement.style.backgroundColor = background
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)

    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            body.classList.remove('change-theme')
        })
    })
}

// 设置里的浅色 / 深色 / 跟随系统 → WashUI 的 light / dark / auto
watch(
    () => Settings.state.themePreference,
    (preference) => {
        setTheme(preference === 'system' ? 'auto' : preference)
    },
    { immediate: true }
)

// WashUI 解析出的实际主题变化（含系统切换）都同步到页面
watch(theme, applyTheme, { immediate: true })

// 跟随界面语言更新 document.lang
watch(
    () => Settings.state.locale,
    (locale) => {
        document.documentElement.lang = locale
    },
    { immediate: true }
)
</script>
