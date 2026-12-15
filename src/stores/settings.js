import { reactive } from 'vue'
import { API_PROVIDERS } from '../services/providers.js'

const KEYS = {
    apiKey: 'vue-chat-dome:api-key',
    api: 'vue-chat-dome:api',
    locale: 'vue-chat-dome:locale',
    themePreference: 'vue-chat-dome:theme-preference',
    ttsVoice: 'vue-chat-dome:tts-voice',
    ttsRate: 'vue-chat-dome:tts-rate',
    ttsPitch: 'vue-chat-dome:tts-pitch',
    ttsVolume: 'vue-chat-dome:tts-volume',
    siderCollapsed: 'vue-chat-dome:sider-collapsed',
    fontFollowSystem: 'vue-chat-dome:font-follow-system',
    fontSize: 'vue-chat-dome:font-size',
    accent: 'vue-chat-dome:accent',
    codeBlockHeight: 'vue-chat-dome:code-block-height',
    thinkingHeight: 'vue-chat-dome:thinking-height',
    proxy: 'vue-chat-dome:proxy'
}

const read = (key) => {
    try {
        return localStorage.getItem(key)
    } catch {
        return null
    }
}

const write = (key, value) => {
    try {
        if (value === null) {
            localStorage.removeItem(key)
        } else {
            localStorage.setItem(key, value)
        }
    } catch {
        // 存储不可用时只在内存中生效
    }
}

/** 位置选择模式跟随浏览器语言，与应用内语言无关 */
const initialLocale = () => {
    const saved = read(KEYS.locale)
    if (saved === 'zh-CN' || saved === 'en-US') {
        return saved
    }
    return (typeof navigator === 'undefined' ? 'zh' : navigator.language)
        .toLowerCase()
        .startsWith('zh')
        ? 'zh-CN'
        : 'en-US'
}

const initialThemePreference = () => {
    const saved = read(KEYS.themePreference)
    return saved === 'light' || saved === 'dark' ? saved : 'system'
}

const initialTtsVoice = () => {
    const saved = read(KEYS.ttsVoice) ?? ''
    // * 兼容旧版的 stella / tide 音色值，迁移为按系统默认语音选择
    return saved === 'stella' || saved === 'tide' ? '' : saved
}

const readNumber = (key, fallback, min, max) => {
    const raw = read(key)
    if (raw === null || raw === '') {
        return fallback
    }
    const value = Number(raw)
    if (!Number.isFinite(value)) {
        return fallback
    }
    return Math.min(max, Math.max(min, value))
}

const initialTtsRate = () => readNumber(KEYS.ttsRate, 1, 0.5, 3)
const initialTtsPitch = () => readNumber(KEYS.ttsPitch, 1, 0.5, 1.5)
const initialTtsVolume = () => readNumber(KEYS.ttsVolume, 1, 0, 1)

const initialFontSize = () => {
    const saved = Number.parseInt(read(KEYS.fontSize) ?? '2', 10)
    return Number.isInteger(saved) && saved >= 0 && saved <= 4 ? saved : 2
}

const ACCENTS = ['blue', 'teal', 'green', 'purple', 'indigo', 'pink', 'orange', 'red']
const initialAccent = () => (ACCENTS.includes(read(KEYS.accent)) ? read(KEYS.accent) : 'blue')

const CODE_BLOCK_HEIGHTS = [0, 200, 320, 400, 480, 600]
const initialCodeBlockHeight = () => {
    const saved = Number.parseInt(read(KEYS.codeBlockHeight) ?? '480', 10)
    return CODE_BLOCK_HEIGHTS.includes(saved) ? saved : 480
}

const THINKING_HEIGHTS = [0, 200, 320, 400, 480, 600]
const initialThinkingHeight = () => {
    const saved = Number.parseInt(read(KEYS.thinkingHeight) ?? '480', 10)
    return THINKING_HEIGHTS.includes(saved) ? saved : 480
}

const DEFAULT_PROXY = {
    enabled: false,
    base: 'https://worker.hugstars.top/proxy',
    mode: 'query',
    param: 'proxyUrl',
    encode: true
}

const normalizeProxy = (value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return { ...DEFAULT_PROXY }
    }
    return {
        enabled: Boolean(value.enabled),
        base: typeof value.base === 'string' ? value.base : DEFAULT_PROXY.base,
        mode: ['query', 'path', 'template'].includes(value.mode) ? value.mode : DEFAULT_PROXY.mode,
        param: typeof value.param === 'string' && value.param.trim()
            ? value.param.trim()
            : DEFAULT_PROXY.param,
        encode: value.encode !== false
    }
}

const initialProxy = () => {
    try {
        return normalizeProxy(JSON.parse(read(KEYS.proxy) ?? 'null'))
    } catch {
        return { ...DEFAULT_PROXY }
    }
}

const createApiConnectionId = () =>
    `api-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

const normalizeConnection = (value) => {
    const provider = API_PROVIDERS[value?.provider] ? value.provider : 'deepseek'
    const preset = API_PROVIDERS[provider]
    return {
        id: typeof value?.id === 'string' && value.id ? value.id : createApiConnectionId(),
        provider,
        baseUrl: typeof value?.baseUrl === 'string' && value.baseUrl.trim()
            ? value.baseUrl.trim()
            : preset.baseUrl,
        key: typeof value?.key === 'string' ? value.key : '',
        model: typeof value?.model === 'string' && value.model
            ? value.model
            : preset.models[0] ?? '',
        models: Array.isArray(value?.models)
            ? value.models.filter((item) => typeof item === 'string')
            : []
    }
}

/**
 * 统一 API 配置结构
 * - 新结构：{ activeId, connections[] }
 * - 旧结构：{ provider, accounts } 自动迁移为连接列表
 */
const normalizeApi = (value) => {
    const raw = value && typeof value === 'object' ? value : {}
    if (Array.isArray(raw.connections)) {
        const seen = new Set()
        const connections = raw.connections
            .map(normalizeConnection)
            .filter((item) => {
                const key = `${item.provider}|${item.baseUrl}|${item.key}|${item.model}`
                if (seen.has(key)) return false
                seen.add(key)
                return true
            })
        const activeId = connections.some((item) => item.id === raw.activeId)
            ? raw.activeId
            : connections[0]?.id ?? ''
        return { activeId, connections }
    }
    if (raw.accounts && typeof raw.accounts === 'object') {
        const connections = Object.keys(API_PROVIDERS)
            .filter((provider) => raw.accounts[provider]?.key)
            .map((provider) => normalizeConnection({ ...raw.accounts[provider], provider }))
        return {
            activeId: connections[0]?.id ?? '',
            connections
        }
    }
    return { activeId: '', connections: [] }
}

const initialApi = () => {
    const legacyKey = read(KEYS.apiKey) ?? ''
    let api
    try {
        api = normalizeApi(JSON.parse(read(KEYS.api) ?? 'null'))
    } catch {
        api = normalizeApi(null)
    }
    if (api.connections.length === 0 && legacyKey) {
        const connection = normalizeConnection({ provider: 'deepseek', key: legacyKey })
        api = { activeId: connection.id, connections: [connection] }
    }
    return api
}

const state = reactive({
    api: initialApi(),
    locale: initialLocale(),
    themePreference: initialThemePreference(),
    ttsVoice: initialTtsVoice(),
    ttsRate: initialTtsRate(),
    ttsPitch: initialTtsPitch(),
    ttsVolume: initialTtsVolume(),
    siderCollapsed: read(KEYS.siderCollapsed) === 'true',
    fontFollowSystem: read(KEYS.fontFollowSystem) !== 'false',
    fontSize: initialFontSize(),
    accent: initialAccent(),
    codeBlockHeight: initialCodeBlockHeight(),
    thinkingHeight: initialThinkingHeight(),
    proxy: initialProxy()
})

/**
 * 设置 Store：读写 localStorage 并更新响应式状态
 * @returns {{ state: typeof state, setApi: Function, upsertConnection: Function, removeConnection: Function, activateConnection: Function, setLocale: Function, setThemePreference: Function, setTtsVoice: Function, setSiderCollapsed: Function }} Store
 */
export const useSettingsStore = () => {
    const setLocale = (locale) => {
        write(KEYS.locale, locale)
        state.locale = locale
    }

    const setThemePreference = (themePreference) => {
        write(KEYS.themePreference, themePreference)
        state.themePreference = themePreference
    }

    const setTtsVoice = (ttsVoice) => {
        write(KEYS.ttsVoice, ttsVoice)
        state.ttsVoice = ttsVoice
    }

    const setTtsRate = (rate) => {
        const value = Number(rate)
        if (!Number.isFinite(value)) {
            return
        }
        const clamped = Math.min(3, Math.max(0.5, value))
        write(KEYS.ttsRate, String(clamped))
        state.ttsRate = clamped
    }

    const setTtsPitch = (pitch) => {
        const value = Number(pitch)
        if (!Number.isFinite(value)) {
            return
        }
        const clamped = Math.min(1.5, Math.max(0.5, value))
        write(KEYS.ttsPitch, String(clamped))
        state.ttsPitch = clamped
    }

    const setTtsVolume = (volume) => {
        const value = Number(volume)
        if (!Number.isFinite(value)) {
            return
        }
        const clamped = Math.min(1, Math.max(0, value))
        write(KEYS.ttsVolume, String(clamped))
        state.ttsVolume = clamped
    }

    /** 重置朗读音色、语速、音调和音量 */
    const resetTtsSettings = () => {
        setTtsVoice('')
        setTtsRate(1)
        setTtsPitch(1)
        setTtsVolume(1)
    }

    const setSiderCollapsed = (siderCollapsed) => {
        write(KEYS.siderCollapsed, String(siderCollapsed))
        state.siderCollapsed = siderCollapsed
    }

    const setFontFollowSystem = (fontFollowSystem) => {
        write(KEYS.fontFollowSystem, String(fontFollowSystem))
        state.fontFollowSystem = fontFollowSystem
    }

    const setFontSize = (fontSize) => {
        const value = Math.min(4, Math.max(0, Number(fontSize) || 0))
        write(KEYS.fontSize, String(value))
        state.fontSize = value
    }

    const setAccent = (accent) => {
        if (!ACCENTS.includes(accent)) {
            return
        }
        write(KEYS.accent, accent)
        state.accent = accent
    }

    const setCodeBlockHeight = (height) => {
        const value = Number(height)
        if (!CODE_BLOCK_HEIGHTS.includes(value)) {
            return
        }
        write(KEYS.codeBlockHeight, String(value))
        state.codeBlockHeight = value
    }

    const setThinkingHeight = (height) => {
        const value = Number(height)
        if (!THINKING_HEIGHTS.includes(value)) {
            return
        }
        write(KEYS.thinkingHeight, String(value))
        state.thinkingHeight = value
    }

    /** 仅预览主色，不写入本地存储 */
    const previewAccent = (accent) => {
        if (ACCENTS.includes(accent)) {
            state.accent = accent
        }
    }

    const setProxy = (value) => {
        const proxy = normalizeProxy(value)
        write(KEYS.proxy, JSON.stringify(proxy))
        state.proxy = proxy
    }

    const setApi = (value) => {
        state.api = normalizeApi(value)
        write(KEYS.api, JSON.stringify(state.api))
    }

    const persistApi = () => {
        write(KEYS.api, JSON.stringify(state.api))
    }

    /**
     * 新增或更新一条 API 配置
     * @param {object} value 配置内容
     * @returns {object} 保存后的配置
     */
    const upsertConnection = (value) => {
        const connection = normalizeConnection(value)
        const index = state.api.connections.findIndex((item) => item.id === connection.id)
        if (index >= 0) {
            state.api.connections.splice(index, 1, connection)
        } else {
            state.api.connections.push(connection)
        }
        if (!state.api.activeId) {
            state.api.activeId = connection.id
        }
        persistApi()
        return connection
    }

    /**
     * 删除一条 API 配置，并自动激活下一条
     * @param {string} id 配置 id
     */
    const removeConnection = (id) => {
        const index = state.api.connections.findIndex((item) => item.id === id)
        if (index < 0) {
            return
        }
        state.api.connections.splice(index, 1)
        if (state.api.activeId === id) {
            state.api.activeId = state.api.connections[0]?.id ?? ''
        }
        persistApi()
    }

    /**
     * 切换当前使用的 API 配置
     * @param {string} id 配置 id
     */
    const activateConnection = (id) => {
        if (!state.api.connections.some((item) => item.id === id)) {
            return
        }
        state.api.activeId = id
        persistApi()
    }

    return {
        state,
        setApi,
        upsertConnection,
        removeConnection,
        activateConnection,
        setLocale,
        setThemePreference,
        setTtsVoice,
        setTtsRate,
        setTtsPitch,
        setTtsVolume,
        resetTtsSettings,
        setSiderCollapsed,
        setFontFollowSystem,
        setFontSize,
        setAccent,
        setCodeBlockHeight,
        setThinkingHeight,
        previewAccent,
        setProxy
    }
}
