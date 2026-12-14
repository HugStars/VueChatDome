/**
 * 费用估算价格表
 * * 单位：每百万 tokens
 * - DeepSeek 官方价格使用人民币
 * - 其他供应商的美元价格按 USD_TO_CNY 折算成人民币，仅作估算
 */

const USD_TO_CNY = 7.2

const DEEPSEEK_PRICING = {
    cacheHit: 0.5,
    cacheMiss: 2,
    output: 8,
    currency: 'CNY',
    approximate: false
}

const OPENCODE_GO_PRICING = {
    'deepseek-v4.1-flash': { cacheHit: 0.003, cacheMiss: 0.15, output: 0.6 },
    'deepseek-v4-pro': { cacheHit: 0.022, cacheMiss: 0.66, output: 1.98 },
    'gpt-5.6-luna': { cacheHit: 0.02, cacheMiss: 0.2, output: 1.2 },
    'gpt-6-luna': { cacheHit: 0.01, cacheMiss: 0.1, output: 0.5 }
}

const OPENAI_PRICING = {
    'gpt-4o': { cacheHit: 1.25, cacheMiss: 2.5, output: 10 },
    'gpt-4o-mini': { cacheHit: 0.075, cacheMiss: 0.15, output: 0.6 },
    'o3-mini': { cacheHit: 0.55, cacheMiss: 1.1, output: 4.4 }
}

/**
 * 把美元价格转换成人民币估算价格
 * @param {{ cacheHit: number, cacheMiss: number, output: number }} price 美元价格
 * @returns {{ cacheHit: number, cacheMiss: number, output: number, currency: string, approximate: boolean }} 人民币价格
 */
const fromUsd = (price) => ({
    cacheHit: price.cacheHit * USD_TO_CNY,
    cacheMiss: price.cacheMiss * USD_TO_CNY,
    output: price.output * USD_TO_CNY,
    currency: 'CNY',
    approximate: true
})

/**
 * 根据 API 配置读取费用价格
 * @param {{ provider?: string, baseUrl?: string, model?: string } | null} connection API 配置
 * @returns {{ cacheHit: number, cacheMiss: number, output: number, currency: string, approximate: boolean } | null} 价格，未知时返回 null
 */
export const getPricing = (connection) => {
    if (!connection) {
        return null
    }
    const provider = connection.provider ?? ''
    const baseUrl = connection.baseUrl ?? ''
    if (provider === 'deepseek' || /(^|\.)deepseek\.com/i.test(baseUrl)) {
        return DEEPSEEK_PRICING
    }
    const model = connection.model ?? ''
    const price = provider === 'opencode-go'
        ? OPENCODE_GO_PRICING[model]
        : provider === 'openai'
            ? OPENAI_PRICING[model]
            : null
    return price ? fromUsd(price) : null
}
