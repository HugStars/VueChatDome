import { buildProxyUrl } from './proxy.js'
import { calculateUsageCost } from '../utils/tokenStats.js'
import { stripSpecialTokens } from '../utils/specialTokens.js'

/** 接口错误，携带 HTTP 状态码 */
export class ChatApiError extends Error {
    /**
     * @param {string} message 错误信息
     * @param {number} [status] HTTP 状态码
     */
    constructor(message, status) {
        super(message)
        this.name = 'ChatApiError'
        this.status = status
    }
}

/**
 * 把供应商返回的 usage 转成项目统计结构
 * @param {object} usage 接口 usage
 * @param {{ provider?: string, baseUrl?: string, model?: string } | null} [connection] API 配置
 * @returns {object | null} 统计结构
 */
export const normalizeUsage = (usage, connection = null) => {
    if (!usage) {
        return null
    }
    const promptTokens = usage.prompt_tokens ?? 0
    const completionTokens = usage.completion_tokens ?? 0
    const cachedRaw = usage.prompt_cache_hit_tokens
        ?? usage.prompt_tokens_details?.cached_tokens
    const missRaw = usage.prompt_cache_miss_tokens
    const cacheReported = cachedRaw != null || missRaw != null
    const cacheHitTokens = cachedRaw ?? 0
    const result = {
        promptTokens,
        completionTokens,
        cacheHitTokens,
        cacheMissTokens: missRaw ?? Math.max(0, promptTokens - cacheHitTokens),
        totalTokens: usage.total_tokens ?? promptTokens + completionTokens,
        cacheReported,
        estimated: false
    }
    result.cost = calculateUsageCost(result, connection)
    return result
}

/** 内联思考标记：部分网关把思考内容混在正文里返回 */
const THINK_OPEN_TAGS = ['<|think|>', '<|begin_of_think|>', ' thinking']
const THINK_CLOSE_TAGS = ['<|/think|>', '<|end_of_think|>', '</think>']

/**
 * 创建正文 / 思考拆分器，标记可能被拆在多个流式数据块里
 * @param {{ onDelta: (text: string) => void, onReasoning: (text: string) => void }} handlers 输出回调
 * @returns {{ push: (text: string) => void, flush: () => void }} 拆分器
 */
const createInlineThinkSplitter = ({ onDelta, onReasoning }) => {
    let buffer = ''
    let thinking = false

    const tags = () => (thinking ? THINK_CLOSE_TAGS : THINK_OPEN_TAGS)

    /** 末尾可能是半个标记时先保留，避免把标记拆开输出 */
    const holdback = () => {
        const max = Math.max(...tags().map((tag) => tag.length)) - 1
        const lower = buffer.toLowerCase()
        for (let length = Math.min(max, lower.length); length > 0; length -= 1) {
            const tail = lower.slice(-length)
            if (tags().some((tag) => tag.toLowerCase().startsWith(tail))) {
                return length
            }
        }
        return 0
    }

    const emit = (text) => {
        if (!text) {
            return
        }
        if (thinking) {
            onReasoning(text)
        } else {
            onDelta(text)
        }
    }

    const drain = (final = false) => {
        while (buffer) {
            const lower = buffer.toLowerCase()
            let index = -1
            let matched = ''
            for (const tag of tags()) {
                const found = lower.indexOf(tag.toLowerCase())
                if (found >= 0 && (index < 0 || found < index)) {
                    index = found
                    matched = tag
                }
            }
            if (index < 0) {
                const keep = final ? 0 : holdback()
                emit(buffer.slice(0, buffer.length - keep))
                buffer = buffer.slice(buffer.length - keep)
                return
            }
            emit(buffer.slice(0, index))
            buffer = buffer.slice(index + matched.length)
            thinking = !thinking
        }
    }

    return {
        push(text) {
            buffer += text
            drain()
        },
        flush() {
            drain(true)
            emit(buffer)
            buffer = ''
        }
    }
}

/**
 * 解析一个 SSE 数据块
 * @param {string} block 数据块
 * @returns {object | null} 解析结果
 */
const parseSseBlock = (block) => {
    const data = block
        .split(/\r?\n/)
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trim())
        .join('\n')
    if (!data || data === '[DONE]') {
        return null
    }
    try {
        return JSON.parse(data)
    } catch {
        return null
    }
}

/**
 * 读取非 2xx 响应中的错误信息
 * @param {Response} response 响应
 * @returns {Promise<string>} 错误信息
 */
const readErrorDetail = async (response) => {
    try {
        const text = await response.text()
        try {
            const payload = JSON.parse(text)
            return payload.error?.message ?? payload.message ?? JSON.stringify(payload)
        } catch {
            return text
        }
    } catch {
        return ''
    }
}

/**
 * 根据首条消息生成对话标题
 * @param {object} options 参数
 * @param {{ baseUrl: string, key: string, model: string, provider?: string }} options.connection API 配置
 * @param {object} options.proxy 代理配置
 * @param {string} options.sessionId 会话 ID
 * @param {string} options.content 首条用户消息
 * @param {string} [options.locale] 应用语言
 * @returns {Promise<string>} 生成的标题
 */
export const generateTitle = async ({
    connection,
    proxy,
    sessionId,
    content,
    locale = 'zh-CN'
}) => {
    const base = connection.baseUrl.replace(/\/+$/, '')
    const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${connection.key}`
    }
    if (connection.provider === 'opencode-go' || /opencode\.ai\/inference\/go\//.test(base)) {
        headers['x-opencode-session'] = sessionId || 'vue-chat-dome'
    }
    const systemPrompt = locale === 'en-US'
        ? 'You are a title generator. Create a concise English title of at most 6 words from the first user message. Output only the title, without quotes, punctuation, or explanation.'
        : '你是一个标题生成助手。根据用户的第一条消息生成不超过 12 个汉字的简短标题，只输出标题本身，不要引号、句号或解释。'
    const payload = {
        model: connection.model,
        messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: String(content).slice(0, 2000) }
        ],
        stream: false,
        max_tokens: 40
    }
    const request = (body) => fetch(buildProxyUrl(`${base}/chat/completions`, proxy), {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
    })
    let response = await request(payload)
    if (!response.ok && response.status === 400) {
        const detail = await readErrorDetail(response)
        if (/max_tokens|max_completion_tokens/i.test(detail)) {
            const retry = { ...payload, max_completion_tokens: 40 }
            delete retry.max_tokens
            response = await request(retry)
        } else {
            throw new ChatApiError(detail || 'HTTP 400', 400)
        }
    }
    if (!response.ok) {
        throw new ChatApiError(await readErrorDetail(response), response.status)
    }
    const data = await response.json()
    const raw = data.choices?.[0]?.message?.content ?? ''
    return stripSpecialTokens(raw)
        .replace(/^["'“”‘’\s]+|["'“”‘’\s。.!！?？]+$/g, '')
        .replace(/\s+/g, ' ')
        .slice(0, 24)
}


/**
 * 调用 OpenAI 兼容的流式聊天接口
 * @param {object} options 参数
 * @param {{ baseUrl: string, key: string, model: string }} options.connection 当前 API 配置
 * @param {object} options.proxy 代理配置
 * @param {Array<{ role: string, content: string }>} options.messages 消息列表
 * @param {AbortSignal} [options.signal] 中止信号
 * @param {string} [options.sessionId] 会话 ID，OpenCode Go 用于路由与缓存
 * @param {(text: string) => void} options.onDelta 正文增量
 * @param {(text: string) => void} options.onReasoning 思考增量
 * @param {(usage: object) => void} options.onUsage usage 更新
 * @returns {Promise<object | null>} 最终 usage
 */
export const streamChat = async ({
    connection,
    proxy,
    messages,
    signal,
    sessionId,
    onDelta,
    onReasoning,
    onUsage
}) => {
    const base = connection.baseUrl.replace(/\/+$/, '')
    const url = buildProxyUrl(`${base}/chat/completions`, proxy)
    const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${connection.key}`
    }
    // OpenCode Go 要求每个对话携带稳定会话 ID，用于路由与 prompt 缓存
    if (connection.provider === 'opencode-go' || /opencode\.ai\/inference\/go\//.test(base)) {
        headers['x-opencode-session'] = sessionId || 'vue-chat-dome'
    }
    const requestBody = (includeUsage) => JSON.stringify({
        model: connection.model,
        messages,
        stream: true,
        ...(includeUsage ? { stream_options: { include_usage: true } } : {})
    })
    const request = async (includeUsage) => {
        try {
            return await fetch(url, {
                method: 'POST',
                headers,
                body: requestBody(includeUsage),
                signal
            })
        } catch (error) {
            // 标记错误发生在建立请求阶段，便于区分跨域拦截与流式中断
            if (error && typeof error === 'object' && error.name !== 'AbortError') {
                try {
                    error.phase = 'request'
                } catch {
                    // 不可扩展的错误对象忽略标记
                }
            }
            throw error
        }
    }

    let response = await request(true)
    if (!response.ok && response.status === 400) {
        // 兼容不识别 stream_options 的 OpenAI 兼容服务
        const detail = await readErrorDetail(response)
        if (/stream_options|include_usage/i.test(detail)) {
            response = await request(false)
        } else {
            throw new ChatApiError(detail || 'HTTP 400', 400)
        }
    }

    if (!response.ok) {
        const detail = await readErrorDetail(response)
        throw new ChatApiError(detail || `HTTP ${response.status}`, response.status)
    }
    if (!response.body) {
        throw new ChatApiError('stream unavailable', response.status)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let usage = null
    let finishReason = ''

    // * 部分网关把思考内容混在正文里返回，这里按标记拆分；标记可能跨数据块
    const splitter = createInlineThinkSplitter({
        onDelta: (text) => onDelta(stripSpecialTokens(text)),
        onReasoning: (text) => onReasoning(stripSpecialTokens(text))
    })

    const handleBlock = (block) => {
        const payload = parseSseBlock(block)
        if (!payload) {
            return
        }
        const choice = payload.choices?.[0]
        const delta = choice?.delta
        if (delta?.reasoning_content) {
            onReasoning(stripSpecialTokens(delta.reasoning_content))
        }
        if (delta?.content) {
            splitter.push(delta.content)
        }
        if (choice?.finish_reason) {
            finishReason = choice.finish_reason
        }
        if (payload.usage) {
            usage = normalizeUsage(payload.usage, connection)
            onUsage(usage)
        }
    }

    while (true) {
        const { done, value } = await reader.read()
        if (done) {
            break
        }
        buffer += decoder.decode(value, { stream: true })
        const blocks = buffer.split(/\r?\n\r?\n/)
        buffer = blocks.pop() ?? ''
        for (const block of blocks) {
            handleBlock(block)
        }
    }
    if (buffer.trim()) {
        handleBlock(buffer)
    }
    splitter.flush()
    return { usage, finishReason }
}
