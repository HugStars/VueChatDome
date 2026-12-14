const pad = (value, length = 2) => String(value).padStart(length, '0')

const toDate = (value) => {
    const date = value instanceof Date ? value : new Date(value)
    return Number.isNaN(date.getTime()) ? null : date
}

/**
 * 格式化日期为 YYYY-MM-DD
 * @param {string | number | Date} value 日期值
 * @param {'/' | '-'} separator 分隔符
 * @returns {string | null} 无法解析时返回 null
 */
export const formatDate = (value, separator = '-') => {
    const date = toDate(value)
    if (!date) {
        return null
    }
    return [pad(date.getFullYear(), 4), pad(date.getMonth() + 1), pad(date.getDate())].join(separator)
}

/**
 * 取出年月分组键
 * @param {string | number | Date} value 日期值
 * @returns {string | null} 例如 2026-12
 */
export const monthKey = (value) => {
    const date = toDate(value)
    return date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}` : null
}

/**
 * 格式化文件大小，与源项目展示一致
 * @param {number} bytes 字节数
 * @returns {string} 例如 1.2MB
 */
export const formatSize = (bytes) => {
    if (!Number.isFinite(bytes) || bytes <= 0) {
        return '0KB'
    }
    if (bytes < 1024 * 1024) {
        return `${Math.max(1, Math.round(bytes / 1024))}KB`
    }
    return `${(bytes / 1024 / 1024).toFixed(1)}MB`
}

/**
 * 取文件扩展名（大写，不含点）
 * @param {string} name 文件名
 * @returns {string} 例如 PDF
 */
export const getExtension = (name) => {
    const dot = name.lastIndexOf('.')
    return dot > 0 ? name.slice(dot + 1).toUpperCase() : ''
}

/**
 * 截断长文本，用于会话标题
 * @param {string} text 原文
 * @param {number} length 最大长度
 * @returns {string} 截断后的文本
 */
export const truncate = (text, length = 24) => {
    const flat = text.replace(/\s+/g, ' ').trim()
    return flat.length > length ? `${flat.slice(0, length)}…` : flat
}
