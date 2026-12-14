import { getPricing } from './pricing.js'

/**
 * 粗略估算文本 token 数
 * @param {string} text 文本
 * @returns {number} token 数
 */
const estimateTokens = (text) => {
    const content = String(text ?? '')
    if (!content) {
        return 0
    }
    // 中文约 1 字 ≈ 0.6 token，混合文本按字符数近似
    return Math.max(1, Math.round([...content].length * 0.6))
}

/**
 * 按供应商价格计算一次 usage 的费用
 * @param {object} usage usage
 * @param {{ provider?: string, baseUrl?: string, model?: string } | null} connection API 配置
 * @returns {number | null} 费用（人民币），未知价格返回 null
 */
export const calculateUsageCost = (usage, connection) => {
    const pricing = getPricing(connection)
    if (!pricing) {
        return null
    }
    return (
        (usage.cacheHitTokens ?? 0) * pricing.cacheHit
        + (usage.cacheMissTokens ?? 0) * pricing.cacheMiss
        + (usage.completionTokens ?? 0) * pricing.output
    ) / 1_000_000
}

/**
 * 为一次回复生成 usage 估算
 * @param {string} prompt 用户提问
 * @param {string} reply 回复正文
 * @param {{ provider?: string, baseUrl?: string, model?: string } | null} [connection] API 配置
 * @returns {object} usage 估算
 */
export const createUsage = (prompt, reply, connection = null) => {
    const promptTokens = estimateTokens(prompt)
    const completionTokens = estimateTokens(reply)
    const usage = {
        promptTokens,
        completionTokens,
        cacheHitTokens: 0,
        cacheMissTokens: promptTokens,
        totalTokens: promptTokens + completionTokens,
        cacheReported: false,
        estimated: true
    }
    usage.cost = calculateUsageCost(usage, connection)
    return usage
}

/**
 * 汇总多份 usage
 * @param {Array<object|null|undefined>} list usage 列表
 * @returns {object} 汇总结果
 */
export const sumUsage = (list) => {
    const result = {
        promptTokens: 0,
        completionTokens: 0,
        cacheHitTokens: 0,
        cacheMissTokens: 0,
        totalTokens: 0,
        usageCount: 0,
        cacheUnknownCount: 0,
        costUnknownCount: 0,
        estimatedCount: 0,
        cost: 0
    }
    for (const usage of list) {
        if (!usage) {
            continue
        }
        result.usageCount += 1
        result.promptTokens += usage.promptTokens ?? 0
        result.completionTokens += usage.completionTokens ?? 0
        result.cacheHitTokens += usage.cacheHitTokens ?? 0
        result.cacheMissTokens += usage.cacheMissTokens ?? 0
        result.totalTokens += usage.totalTokens ?? 0
        if (usage.cacheReported === false) {
            result.cacheUnknownCount += 1
        }
        if (usage.estimated) {
            result.estimatedCount += 1
        }
        if (usage.cost == null) {
            result.costUnknownCount += 1
        } else {
            result.cost += usage.cost
        }
    }
    return result
}

/**
 * 读取汇总后的费用估算
 * @param {object} usage 汇总 usage
 * @returns {number} 费用（人民币）
 */
export const calculateCost = (usage) => usage?.cost ?? 0

/**
 * 格式化 token 数
 * @param {number} value token 数
 * @returns {string} 格式化结果
 */
export const formatTokens = (value) => {
    if (!Number.isFinite(value) || value <= 0) {
        return '0'
    }
    if (value < 1000) {
        return String(Math.round(value))
    }
    if (value < 1_000_000) {
        return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}K`
    }
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
}

/**
 * 格式化费用
 * @param {number} value 费用（元）
 * @returns {string} 格式化结果
 */
export const formatCost = (value) => {
    if (!Number.isFinite(value) || value <= 0) {
        return '¥0.0000'
    }
    if (value < 0.0001) {
        return '< ¥0.0001'
    }
    if (value < 1) {
        return `¥${value.toFixed(4)}`
    }
    return `¥${value.toFixed(2)}`
}

/**
 * 计算缓存命中率
 * @param {object} usage usage
 * @returns {number | null} 命中率百分比，缺少缓存明细时返回 null
 */
export const usageHitRate = (usage) => {
    if (!usage || usage.cacheReported === false || (usage.cacheUnknownCount ?? 0) > 0) {
        return null
    }
    const total = (usage.cacheHitTokens ?? 0) + (usage.cacheMissTokens ?? 0)
    if (total <= 0) {
        return null
    }
    return Math.round(((usage.cacheHitTokens ?? 0) / total) * 100)
}

/**
 * 提取单个会话中所有助手版本的 usage
 * @param {object} session 会话
 * @returns {Array<object>} usage 列表
 */
export const sessionUsages = (session) => {
    const list = []
    for (const message of session?.messages ?? []) {
        if (message.role !== 'assistant') {
            continue
        }
        for (const version of message.versions ?? []) {
            if (version.usage) {
                list.push(version.usage)
            }
        }
    }
    return list
}

/**
 * 汇总多个会话的 usage
 * @param {Array<object>} sessions 会话列表
 * @returns {object} 汇总 usage
 */
export const collectUsage = (sessions) => sumUsage(
    (sessions ?? []).flatMap((session) => sessionUsages(session))
)
