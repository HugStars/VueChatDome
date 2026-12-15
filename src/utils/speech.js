/**
 * 把 Markdown 文本转为适合朗读的纯文本
 * @param {string} markdown Markdown 正文
 * @returns {string} 纯文本
 */
export const toSpeechText = (markdown) => String(markdown ?? '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>|]/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{2,}/g, '。\n')
    .trim()

/**
 * 取系统语音的持久化标识
 * @param {SpeechSynthesisVoice | null} voice 系统语音
 * @returns {string} 语音标识
 */
export const getVoiceId = (voice) => String(voice?.voiceURI || voice?.name || '')

const isAndroid = () => typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)

/**
 * 过滤不可用的在线音色；Android 由系统 TTS 接管，保留其返回的音色列表
 * @param {SpeechSynthesisVoice[]} voices 系统语音列表
 * @returns {SpeechSynthesisVoice[]} 可用语音列表
 */
export const filterUsableVoices = (voices) => voices.filter((item) => {
    if (!item || !(item.voiceURI || item.name)) {
        return false
    }
    if (isAndroid()) {
        return true
    }
    // * 桌面 Chrome 的 Google 在线音色依赖网络且常出现无事件/无声音
    return item.localService !== false
})

/**
 * 等待浏览器加载语音列表
 * @returns {Promise<SpeechSynthesisVoice[]>} 语音列表
 */
export const loadVoices = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
        return Promise.resolve([])
    }
    const synth = window.speechSynthesis
    const initial = synth.getVoices()
    if (initial.length > 0) {
        return Promise.resolve(initial)
    }
    return new Promise((resolve) => {
        let timer = 0
        const finish = () => {
            synth.removeEventListener('voiceschanged', onChanged)
            clearTimeout(timer)
            resolve(synth.getVoices())
        }
        const onChanged = () => {
            if (synth.getVoices().length > 0) {
                finish()
            }
        }
        synth.addEventListener('voiceschanged', onChanged)
        timer = setTimeout(finish, 1000)
    })
}

/**
 * 根据保存的标识挑选系统语音；未指定或不存在时按界面语言回退到可用语音
 * @param {string} voiceId 保存的语音标识
 * @param {SpeechSynthesisVoice[]} [voices] 已加载的语音列表
 * @param {string} [locale] 应用语言
 * @returns {SpeechSynthesisVoice | null} 浏览器语音
 */
export const pickVoice = (voiceId, voices, locale = '') => {
    if (!Array.isArray(voices)) {
        if (typeof window === 'undefined' || !window.speechSynthesis) {
            return null
        }
        voices = window.speechSynthesis.getVoices()
    }
    const list = filterUsableVoices(voices)
    if (voiceId) {
        const selected = list.find((item) => getVoiceId(item) === voiceId || item.name === voiceId)
        if (selected) {
            return selected
        }
    }
    const target = /^en/i.test(locale) ? 'en' : 'zh'
    const matched = list.filter((item) => String(item.lang || '').toLowerCase().startsWith(target))
    const chinese = list.filter((item) => /^zh/i.test(item.lang || ''))
    const english = list.filter((item) => /^en/i.test(item.lang || ''))
    return matched[0] ?? chinese[0] ?? english[0] ?? list[0] ?? null
}

/**
 * 计算朗读音调
 * @param {number} [scale] 用户音调倍率
 * @returns {number} pitch
 */
export const getVoicePitch = (scale = 1) => {
    const factor = Number.isFinite(scale) && scale > 0 ? scale : 1
    return Math.min(2, Math.max(0, factor))
}

/** 立即停止当前朗读 */
export const stopSpeech = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel()
    }
}
