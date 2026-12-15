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

const FEMALE_VOICE = /xiaoxiao|xiaoyi|xiaomo|xiaohan|xiaorui|xiaoshuang|xiaoyan|xiaozhen|xiaoqiu|huihui|yaoyao|female|woman|女/i
const MALE_VOICE = /kangkang|yunjian|yunxi|yunyang|yunye|yunfeng|yunhao|yunze|zhiwei|liang|male|man|男/i

/**
 * 判断音色名称是否为男声
 * @param {string} name 语音名称
 * @returns {boolean} 是否男声
 */
export const isMaleVoice = (name) => MALE_VOICE.test(String(name ?? ''))

/**
 * 等待浏览器加载语音列表
 * @param {'stella' | 'tide' | ''} [voice] 期望的音色，可提前结束等待
 * @returns {Promise<SpeechSynthesisVoice[]>} 语音列表
 */
export const loadVoices = (voice = '') => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
        return Promise.resolve([])
    }
    const synth = window.speechSynthesis
    const initial = synth.getVoices()
    const wanted = voice === 'tide'
        ? (item) => isMaleVoice(item.name)
        : (item) => FEMALE_VOICE.test(item.name)
    const ready = (list) => list.some((item) => /^zh/i.test(item.lang) && wanted(item))
    if (!voice || ready(initial)) {
        return Promise.resolve(initial)
    }
    return new Promise((resolve) => {
        let timer = 0
        const finish = () => {
            synth.removeEventListener('voiceschanged', onChanged)
            clearTimeout(timer)
            resolve(synth.getVoices())
        }
        // * 只有等到期望性别才提前结束，否则给系统语音列表留出加载时间
        const onChanged = () => {
            if (ready(synth.getVoices())) {
                finish()
            }
        }
        synth.addEventListener('voiceschanged', onChanged)
        timer = setTimeout(finish, 700)
    })
}

/**
 * 根据设置挑选朗读音色
 * @param {'stella' | 'tide'} voice 设置里的音色
 * @param {SpeechSynthesisVoice[]} [voices] 已加载的语音列表
 * @returns {SpeechSynthesisVoice | null} 浏览器语音
 */
export const pickVoice = (voice, voices) => {
    if (!Array.isArray(voices)) {
        if (typeof window === 'undefined' || !window.speechSynthesis) {
            return null
        }
        voices = window.speechSynthesis.getVoices()
    }
    const chinese = voices.filter((item) => /^zh/i.test(item.lang))
    const pool = chinese.length > 0 ? chinese : voices
    if (voice === 'tide') {
        const male = pool.find((item) => isMaleVoice(item.name))
        if (male) {
            return male
        }
        // * 没有男声时避开已知女声，剩余音色再配合低音调
        return pool.find((item) => !FEMALE_VOICE.test(item.name)) ?? null
    }
    return pool.find((item) => FEMALE_VOICE.test(item.name)) ?? pool[0] ?? null
}

/**
 * 计算朗读音调（自动补偿 × 用户音调倍率）
 * @param {'stella' | 'tide'} voice 设置里的音色
 * @param {SpeechSynthesisVoice | null} actual 实际选中的系统语音
 * @param {number} [scale] 用户音调倍率
 * @returns {number} pitch
 */
export const getVoicePitch = (voice, actual, scale = 1) => {
    let base = 1.05
    if (voice === 'tide') {
        // * 部分 Windows 的 Kangkang 令牌实际指向 Yaoyao 女声，只能降调补偿
        if (!actual) {
            base = 0.55
        } else if (/kangkang/i.test(actual.name)) {
            base = 0.55
        } else {
            base = isMaleVoice(actual.name) ? 1 : 0.55
        }
    }
    const factor = Number.isFinite(scale) && scale > 0 ? scale : 1
    return Math.min(2, Math.max(0, base * factor))
}

/** 立即停止当前朗读 */
export const stopSpeech = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel()
    }
}
