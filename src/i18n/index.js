import { useSettingsStore } from '../stores/settings.js'
import { en } from './en.js'
import { zh } from './zh.js'

const translators = {
    'zh-CN': zh,
    'en-US': en
}

/**
 * 用参数替换文案里的占位符
 * @param {string} message 带 {name} 占位符的文案
 * @param {Record<string, string | number>} [params] 替换参数
 * @returns {string} 替换后的文案
 */
const formatMessage = (message, params) =>
    message.replace(/\{(\w+)\}/g, (placeholder, name) => {
        const value = params?.[name]
        return typeof value === 'string' || typeof value === 'number' ? String(value) : placeholder
    })

/**
 * 获取当前语言的翻译函数；函数内部读取响应式的 locale，可直接在模板中使用
 * @returns {(key: string, params?: Record<string, string | number>) => string} 翻译函数
 */
export const useTranslate = () => {
    const { state } = useSettingsStore()
    return (key, params) => {
        const messages = translators[state.locale] ?? translators['zh-CN']
        return formatMessage(messages[key] ?? key, params)
    }
}

/**
 * 在非组件上下文中翻译；调用时读取当前语言
 * @param {string} key 文案 key
 * @param {Record<string, string | number>} [params] 替换参数
 * @returns {string} 文案
 */
export const translate = (key, params) => {
    const { state } = useSettingsStore()
    const messages = translators[state.locale] ?? translators['zh-CN']
    return formatMessage(messages[key] ?? key, params)
}
