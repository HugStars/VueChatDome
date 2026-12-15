import { computed, reactive, watch } from 'vue'
import { toast } from 'wash-ui'
import { translate } from '../i18n/index.js'
import { streamChat, generateTitle } from '../services/chatApi.js'
import { readChatSessions, writeChatSessions } from '../services/chatStorage.js'
import { truncate } from '../utils/format.js'
import { stopSpeech } from '../utils/speech.js'
import { createUsage } from '../utils/tokenStats.js'
import { useSettingsStore } from './settings.js'
import { useSearchPanelStore } from './searchPanel.js'
import { useDraftsStore } from './drafts.js'
const state = reactive({
    sessions: [],
    activeId: null,
    ready: false,
    initialized: false,
    /** 每个会话是否有回复正在生成 */
    streaming: {},
    mobileSiderOpen: false
})

/** 每个会话的流式控制器：定时器与当前消息，切换会话时仍可继续生成 */
const streams = new Map()

let persistTimer = null
let persistBound = false
let initPromise = null

/**
 * 序列化附件：blob URL 刷新后会失效，优先保存 data URL
 * @param {object} file 附件
 * @returns {object} 可持久化的附件
 */
const serializeFile = (file) => {
    const dataUrl = file.dataUrl ?? ''
    const externalUrl = !dataUrl && file.url && !file.url.startsWith('blob:') ? file.url : null
    return {
        ...file,
        dataUrl,
        // * 图片展示地址在恢复时由 dataUrl 补齐，持久化时同一份 base64 只存一次
        url: file.isImage && dataUrl ? '' : externalUrl,
        link: externalUrl ? { href: externalUrl, target: '_blank', rel: 'noreferrer' } : null
    }
}

/**
 * 序列化会话，去掉正在生成的临时状态
 * @returns {Array<object>} 会话列表
 */
const serializeSessions = () => state.sessions.map((session) => ({
    ...session,
    messages: (session.messages ?? []).map((message) => ({
        ...message,
        status: message.status === 'streaming' ? 'stopped' : message.status,
        versions: (message.versions ?? []).map((version) => ({
            ...version,
            files: (version.files ?? []).map(serializeFile)
        }))
    }))
}))

/** 把当前会话按会话逐条写入 IndexedDB */
const persistChat = () => {
    try {
        writeChatSessions(serializeSessions()).catch((error) => {
            console.warn('[chat] 会话持久化失败', error)
        })
    } catch (error) {
        console.warn('[chat] 会话序列化失败', error)
    }
}

/** 防抖保存；流式生成期间延迟到结束后再写，避免频繁占用主线程 */
const schedulePersist = () => {
    clearTimeout(persistTimer)
    persistTimer = setTimeout(() => {
        if (Object.keys(state.streaming).length > 0) {
            schedulePersist()
            return
        }
        persistChat()
    }, 700)
}

/** 从 IndexedDB 恢复会话；启动时不恢复上次打开的会话，总是从新对话开始 */
const restoreChat = async () => {
    try {
        const sessions = await readChatSessions()
        if (!Array.isArray(sessions)) {
            return
        }
        state.sessions = sessions.map((session) => ({
            ...session,
            messages: (session.messages ?? []).map((message) => ({
                ...message,
                status: message.status === 'streaming' ? 'stopped' : message.status,
                versions: (message.versions ?? []).map((version) => (version.files
                    ? {
                        ...version,
                        files: version.files.map((file) => ({
                            ...file,
                            dataUrl: file.dataUrl ?? '',
                            url: file.url || file.dataUrl || null
                        }))
                    }
                    : version))
            }))
        }))
        sortSessions()
        // * 刷新 /chat/:id 时由路由重新选中会话，访问 / 时显示欢迎页
        state.activeId = null
    } catch (error) {
        console.warn('[chat] 会话恢复失败', error)
    }
}

const createId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

/** 生成无连字符的 UUID 作为会话 ID */
const createSessionId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID().replaceAll('-', '')
    }
    const bytes = new Uint8Array(16)
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        crypto.getRandomValues(bytes)
    } else {
        for (let index = 0; index < bytes.length; index += 1) {
            bytes[index] = Math.floor(Math.random() * 256)
        }
    }
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

const activeSession = computed(
    () => state.sessions.find((session) => session.id === state.activeId) ?? null
)

const sortSessions = () => {
    state.sessions.sort((a, b) => b.updatedAt - a.updatedAt)
}

/**
 * 取消息当前选中的版本
 * @param {object} message 消息
 * @returns {object | null} 版本
 */
export const getMessageVersion = (message) =>
    message.versions?.[message.versionIndex ?? 0] ?? null

/**
 * 取消息当前版本文本
 * @param {object} message 消息
 * @returns {string} 文本
 */
export const getMessageText = (message) => {
    const version = getMessageVersion(message)
    if (!version) {
        return ''
    }
    return message.role === 'user' ? version.content : version.markdown
}

/**
 * 取消息当前版本附件
 * @param {object} message 消息
 * @returns {Array} 附件列表
 */
export const getMessageFiles = (message) => getMessageVersion(message)?.files ?? []

/**
 * 取版本切换组件需要的数据
 * @param {object} message 消息
 * @returns {{ ids: string[], index: number }} 版本信息
 */
export const getMessageVersions = (message) => ({
    ids: message.versions?.map((version) => version.id) ?? [],
    index: message.versionIndex ?? 0
})

/** 找到某条消息之前最近的一条用户消息文本 */
const promptBefore = (session, messageId) => {
    const index = session.messages.findIndex((message) => message.id === messageId)
    for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
        const message = session.messages[cursor]
        if (message.role === 'user') {
            return getMessageText(message)
        }
    }
    return ''
}

const clearStream = (sessionId) => {
    const control = streams.get(sessionId)
    if (!control) {
        return
    }
    control.controller?.abort()
    streams.delete(sessionId)
}

/**
 * 取当前激活且已填写 Key 的 API 配置
 * @param {object} settings 设置 Store
 * @returns {object | null} API 配置
 */
const getActiveConnection = (settings) => {
    const api = settings.state.api
    const connection = api.connections.find((item) => item.id === api.activeId)
    return connection?.key ? connection : null
}

/**
 * 构造用户消息内容：文本文件拼接为文本，图片转成 OpenAI 多模态格式
 * @param {object} version 用户消息版本
 * @returns {string | Array<object>} 接口 content
 */
const buildUserContent = (version) => {
    const files = version.files ?? []
    const textFiles = files.filter((file) => file.textContent)
    const images = files.filter((file) => file.isImage && file.dataUrl)
    let text = version.content ?? ''
    for (const file of textFiles) {
        text += `\n\n[文件: ${file.name}]\n${file.textContent}`
    }
    if (images.length === 0) {
        return text
    }
    return [
        { type: 'text', text: text || '请描述这些图片。' },
        ...images.map((file) => ({ type: 'image_url', image_url: { url: file.dataUrl } }))
    ]
}

/**
 * 构造真实接口的消息列表
 * @param {object} session 会话
 * @param {string} assistantId 当前助手消息 id
 * @param {string} [prefix] 继续生成时的已有内容
 * @param {string} [locale] 应用语言
 * @returns {Array<{ role: string, content: string | Array<object> }>} 消息列表
 */
const buildApiMessages = (session, assistantId, prefix = '', locale = '') => {
    const messages = []
    for (const item of session.messages) {
        if (item.id === assistantId) {
            break
        }
        const version = getMessageVersion(item)
        if (!version) {
            continue
        }
        if (item.role === 'user') {
            const content = buildUserContent(version)
            if (content) {
                messages.push({ role: 'user', content })
            }
            continue
        }
        const content = version.markdown ?? ''
        if (content) {
            messages.push({ role: 'assistant', content })
        }
    }
    if (prefix) {
        messages.push({ role: 'assistant', content: prefix })
        messages.push({
            role: 'user',
            content: '请从上面的回复截断处继续，不要重复已经生成的内容。'
        })
    }
    const limited = messages.slice(-40)
    if (locale === 'zh-CN') {
        return [{
            role: 'system',
            content: '请始终使用简体中文进行思考（reasoning / thinking）和回答。即使用户使用其他语言提问，也用简体中文思考和回答。'
        }, ...limited]
    }
    return limited
}

/** 流式连接中断类错误的文案匹配 */
const NETWORK_ERROR_PATTERN = /failed to fetch|network\s*error|networkerror|load failed|fetch failed|stream unavailable|network connection|socket|econn|body stream|terminated|chunked/i

/**
 * 清理错误详情，去掉 HTML 标签并限制长度
 * @param {string} message 原始错误信息
 * @returns {string} 处理后的错误详情
 */
const cleanErrorDetail = (message) => String(message ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240)

/**
 * 根据错误类型生成用户可读的提示配置
 * @param {unknown} error 捕获的错误
 * @param {{ proxyEnabled?: boolean }} [options] 请求上下文
 * @returns {{ key: string, detail: string, action?: string }} 提示配置
 */
const describeRequestError = (error, options = {}) => {
    const message = error instanceof Error ? error.message : String(error ?? '')
    const detail = cleanErrorDetail(message)
    const status = typeof error?.status === 'number' ? error.status : null
    if (/stream unavailable/i.test(message)) {
        return { key: 'apiStreamInterrupted', detail: '' }
    }
    if (status === 401 || status === 403) {
        return { key: 'apiAuthFailed', detail, action: 'apiKey' }
    }
    if (status === 429) {
        return { key: 'apiRateLimited', detail }
    }
    if (status === 408 || status === 502 || status === 503 || status === 504 || status === 524) {
        return { key: 'apiGatewayError', detail: `HTTP ${status}` }
    }
    if (status !== null) {
        return { key: 'apiRequestFailed', detail }
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return { key: 'apiNetworkOffline', detail: '' }
    }
    if (error?.phase === 'request' && !options.proxyEnabled) {
        return { key: 'apiCorsBlocked', detail: '' }
    }
    if (error?.phase === 'request' || error instanceof TypeError || NETWORK_ERROR_PATTERN.test(message)) {
        return { key: 'apiStreamInterrupted', detail: '' }
    }
    return { key: 'apiRequestFailed', detail }
}

/**
 * 启动一条真实的流式回复
 * @param {object} session 会话
 * @param {object} message 助手消息
 * @param {object} version 版本
 * @param {string} prompt 用户提问
 * @param {object} settings 设置 Store
 * @param {{ continuation?: boolean }} [options] 流式选项
 * @returns {boolean} 是否成功发起请求
 */
const runRealStream = (session, message, version, prompt, settings, options = {}) => {
    const { continuation = false } = options
    const connection = getActiveConnection(settings)
    if (!connection) {
        return false
    }

    if (!continuation) {
        version.markdown = ''
        version.thinking = ''
        version.steps = []
        version.sources = []
        version.notice = null
        version.usage = null
        version.finishReason = ''
        version.elapsedSeconds = 0
    } else {
        // 继续生成时保留正文，但思考过程开启新的一轮，避免重复累加
        version.thinking = ''
        version.steps = []
        version.notice = null
        version.finishReason = ''
    }
    message.model = connection.model
    message.status = 'streaming'
    state.streaming[session.id] = true
    clearStream(session.id)

    let thinkingStartedAt = 0
    let contentStarted = false

    const controller = new AbortController()
    const control = { controller, message, version }
    streams.set(session.id, control)

    const ensureThinkingStep = () => {
        let step = version.steps.find((item) => item.type === 'thinking')
        if (!step) {
            if (!thinkingStartedAt) {
                thinkingStartedAt = Date.now()
            }
            version.steps.push({
                type: 'thinking',
                key: createId('thinking'),
                text: '',
                status: 'wip'
            })
            step = version.steps[version.steps.length - 1]
        }
        return step
    }

    const finalize = (usage) => {
        version.steps = (version.steps ?? []).map((step) =>
            step.status === 'wip' ? { ...step, status: 'done' } : step
        )
        if (thinkingStartedAt) {
            version.elapsedSeconds = version.elapsedSeconds || Math.max(
                1,
                Math.round((Date.now() - thinkingStartedAt) / 1000)
            )
        }
        version.usage = usage
            ?? (version.markdown ? createUsage(prompt, version.markdown, connection) : version.usage)
        delete state.streaming[session.id]
        streams.delete(session.id)
        session.updatedAt = Date.now()
        sortSessions()
    }

    const continuationPrefix = options.prefix
        ?? (continuation ? version.markdown : '')

    streamChat({
        connection,
        proxy: settings.state.proxy,
        messages: buildApiMessages(
            session,
            message.id,
            continuationPrefix,
            settings.state.locale
        ),
        signal: controller.signal,
        sessionId: session.id,
        onDelta: (text) => {
            if (!contentStarted) {
                contentStarted = true
                const step = version.steps.find((item) => item.type === 'thinking')
                if (step && step.status === 'wip') {
                    step.status = 'done'
                }
                if (thinkingStartedAt && !version.elapsedSeconds) {
                    version.elapsedSeconds = Math.max(
                        1,
                        Math.round((Date.now() - thinkingStartedAt) / 1000)
                    )
                }
            }
            version.markdown += text
        },
        onReasoning: (text) => {
            const step = ensureThinkingStep()
            step.text = `${step.text ?? ''}${text}`
            version.thinking = step.text
        },
        onUsage: (usage) => {
            version.usage = usage
        }
    }).then((result) => {
        message.status = 'done'
        version.finishReason = result?.finishReason ?? ''
        finalize(result?.usage ?? null)
        maybeGenerateTitle(session, settings)
    }).catch((error) => {
        if (error?.name === 'AbortError') {
            message.status = 'stopped'
            finalize(null)
            return
        }
        message.status = 'error'
        version.notice = describeRequestError(error, {
            proxyEnabled: Boolean(settings.state.proxy?.enabled)
        })
        toast.danger(translate(version.notice.key))
        delete state.streaming[session.id]
        streams.delete(session.id)
        session.updatedAt = Date.now()
        sortSessions()
    })
    return true
}

/** 停止指定会话正在进行的生成 */
const stopStream = (sessionId) => {
    const control = streams.get(sessionId)
    control?.controller?.abort()
    if (control?.message?.status === 'streaming') {
        control.message.status = 'stopped'
    }
    // * 不依赖 AbortError 回调，立即把进行中的步骤标记结束，继续按钮可马上出现
    control?.version?.steps?.forEach((step) => {
        if (step.status === 'wip') {
            step.status = 'done'
        }
    })
    delete state.streaming[sessionId]
}

/**
 * 首轮回复完成后用 AI 生成会话标题
 * @param {object} session 会话
 * @param {object} settings 设置 Store
 */
const maybeGenerateTitle = async (session, settings) => {
    if (session.titleGenerated || session.messages.length !== 2) {
        return
    }
    const firstUser = session.messages.find((message) => message.role === 'user')
    const content = firstUser ? getMessageVersion(firstUser)?.content ?? '' : ''
    const connection = getActiveConnection(settings)
    if (!content.trim() || !connection) {
        return
    }
    session.titleGenerated = true
    try {
        const title = await generateTitle({
            connection,
            proxy: settings.state.proxy,
            sessionId: session.id,
            content,
            locale: settings.state.locale
        })
        if (title) {
            session.title = title
        }
    } catch (error) {
        console.warn('[chat] 标题生成失败', error)
    }
}

/**
 * 聊天 Store：会话、消息、流式生成与版本切换
 * @returns {object} Store
 */
export const useChatStore = () => {
    const Settings = useSettingsStore()
    const Search = useSearchPanelStore()
    const Drafts = useDraftsStore()

    /** 首次进入时恢复本地会话并开始持久化监听 */
    const initChat = () => {
        if (initPromise) {
            return initPromise
        }
        initPromise = (async () => {
            await restoreChat()
            if (!persistBound) {
                persistBound = true
                watch(
                    () => state.sessions,
                    () => schedulePersist(),
                    { deep: true }
                )
            }
            state.ready = true
            state.initialized = true
        })()
        return initPromise
    }

    const selectSession = (id) => {
        stopSpeech()
        state.activeId = id
        state.mobileSiderOpen = false
        Search.closeSearchPanel()
    }

    const newChat = () => {
        stopSpeech()
        state.activeId = null
        state.mobileSiderOpen = false
        Search.closeSearchPanel()
    }

    const openMobileSider = () => {
        state.mobileSiderOpen = true
    }

    const closeMobileSider = () => {
        state.mobileSiderOpen = false
    }

    const renameSession = (id, title) => {
        const session = state.sessions.find((item) => item.id === id)
        if (!session) {
            return false
        }
        const next = title.trim()
        if (!next) {
            return false
        }
        session.title = next
        session.titleGenerated = true
        session.updatedAt = Date.now()
        sortSessions()
        return true
    }

    const removeSession = (id) => removeSessions([id]) > 0

    /**
     * 批量删除会话
     * @param {string[]} ids 会话 ID 列表
     * @returns {number} 实际删除数量
     */
    const removeSessions = (ids) => {
        const targets = new Set(ids)
        if (targets.size === 0) {
            return 0
        }
        let removed = 0
        for (const id of targets) {
            const index = state.sessions.findIndex((session) => session.id === id)
            if (index < 0) {
                continue
            }
            clearStream(id)
            delete state.streaming[id]
            Drafts.clearDraft(id)
            state.sessions.splice(index, 1)
            removed += 1
        }
        if (state.activeId && targets.has(state.activeId)) {
            state.activeId = null
        }
        if (removed > 0) {
            // * 立即落盘，避免删除后快速刷新又恢复已删除的会话
            clearTimeout(persistTimer)
            persistChat()
            Search.closeSearchPanel()
        }
        return removed
    }

    /**
     * 设置一批会话的置顶状态
     * @param {string[]} ids 会话 ID 列表
     * @param {boolean} pinned 是否置顶
     * @returns {number} 修改数量
     */
    const setSessionsPinned = (ids, pinned) => {
        const targets = new Set(ids)
        let updated = 0
        for (const session of state.sessions) {
            if (targets.has(session.id) && Boolean(session.pinned) !== pinned) {
                session.pinned = pinned
                updated += 1
            }
        }
        if (updated > 0) {
            sortSessions()
        }
        return updated
    }

    const clearAllSessions = () => {
        for (const id of [...streams.keys()]) {
            clearStream(id)
        }
        state.sessions = []
        state.activeId = null
        state.streaming = {}
        Drafts.clearAllDrafts()
        Search.closeSearchPanel()
        clearTimeout(persistTimer)
        persistChat()
    }

    /**
     * 用外部导入的数据替换全部会话
     * @param {Array} list 会话列表（含消息）
     * @returns {boolean} 是否替换成功
     */
    const replaceSessions = (list) => {
        if (!Array.isArray(list)) {
            return false
        }
        const valid = list.every((session) =>
            session
            && typeof session.id === 'string'
            && Array.isArray(session.messages))
        if (!valid) {
            return false
        }
        for (const id of [...streams.keys()]) {
            clearStream(id)
        }
        state.sessions = list.map((session) => ({
            id: session.id,
            title: typeof session.title === 'string' ? session.title : '',
            titleGenerated: Boolean(session.titleGenerated),
            createdAt: Number(session.createdAt) || Date.now(),
            updatedAt: Number(session.updatedAt) || Date.now(),
            pinned: Boolean(session.pinned),
            messages: session.messages
        }))
        state.activeId = null
        state.streaming = {}
        Drafts.clearAllDrafts()
        sortSessions()
        Search.closeSearchPanel()
        return true
    }

    /**
     * 合并导入的会话：保留现有记录，只补充本地缺少的会话
     * @param {Array} list 会话列表（含消息）
     * @returns {{ added: number, skipped: number } | null} 合并结果，数据无效时返回 null
     */
    const mergeSessions = (list) => {
        if (!Array.isArray(list)) {
            return null
        }
        const valid = list.every((session) =>
            session
            && typeof session.id === 'string'
            && Array.isArray(session.messages))
        if (!valid) {
            return null
        }
        const existingIds = new Set(state.sessions.map((session) => session.id))
        let added = 0
        let skipped = 0
        for (const session of list) {
            if (existingIds.has(session.id)) {
                skipped += 1
                continue
            }
            state.sessions.push({
                id: session.id,
                title: typeof session.title === 'string' ? session.title : '',
                titleGenerated: Boolean(session.titleGenerated),
                createdAt: Number(session.createdAt) || Date.now(),
                updatedAt: Number(session.updatedAt) || Date.now(),
                pinned: Boolean(session.pinned),
                messages: session.messages
            })
            existingIds.add(session.id)
            added += 1
        }
        if (added > 0) {
            sortSessions()
        }
        Search.closeSearchPanel()
        return { added, skipped }
    }

    const sendMessage = (text, files = []) => {
        const content = text.trim()
        if (!content && files.length === 0) {
            return false
        }
        if (state.activeId && state.streaming[state.activeId]) {
            return false
        }
        const connection = getActiveConnection(Settings)
        if (!connection) {
            toast.danger(translate('apiConfigRequired'))
            return false
        }

        let session = activeSession.value
        if (!session) {
            const now = Date.now()
            state.sessions.unshift({
                id: createSessionId(),
                title: truncate(content || files[0]?.name || ''),
                titleGenerated: false,
                createdAt: now,
                updatedAt: now,
                pinned: false,
                messages: []
            })
            // 取回响应式代理，后续流式更新才能触发界面
            session = state.sessions[0]
            state.activeId = session.id
        }

        const userMessage = {
            id: createId('user'),
            role: 'user',
            createdAt: Date.now(),
            versions: [{
                id: createId('user-version'),
                content,
                files
            }],
            versionIndex: 0
        }
        session.messages.push(userMessage)
        if (!session.title) {
            session.title = truncate(content)
        }
        session.updatedAt = Date.now()
        sortSessions()

        const assistant = {
            id: createId('assistant'),
            role: 'assistant',
            createdAt: Date.now(),
            model: connection.model,
            thinking: false,
            search: false,
            status: 'streaming',
            prefix: true,
            versions: [{
                id: createId('assistant-version'),
                markdown: '',
                thinking: '',
                steps: [],
                sources: [],
                notice: null
            }],
            versionIndex: 0
        }
        session.messages.push(assistant)
        const liveAssistant = session.messages[session.messages.length - 1]
        runRealStream(session, liveAssistant, getMessageVersion(liveAssistant), content, Settings)
        Search.closeSearchPanel()
        return true
    }

    const stopReply = (sessionId = state.activeId) => {
        if (!sessionId) {
            return
        }
        stopStream(sessionId)
    }

    const regenerateReply = (sessionId, messageId) => {
        const session = state.sessions.find((item) => item.id === sessionId)
        const message = session?.messages.find((item) => item.id === messageId)
        if (!session || !message || streamingState(sessionId)) {
            return false
        }
        if (!getActiveConnection(Settings)) {
            toast.danger(translate('apiConfigRequired'))
            return false
        }
        const prompt = promptBefore(session, messageId)
        const version = {
            id: createId('assistant-version'),
            markdown: '',
            thinking: '',
            steps: [],
            sources: [],
            notice: null
        }
        message.versions.push(version)
        message.versionIndex = message.versions.length - 1
        const liveVersion = message.versions[message.versionIndex]
        runRealStream(session, message, liveVersion, prompt, Settings)
        return true
    }

    const isStreaming = (sessionId) => Boolean(sessionId && state.streaming[sessionId])
    const streamingState = isStreaming

    const continueReply = (sessionId, messageId) => {
        const session = state.sessions.find((item) => item.id === sessionId)
        const message = session?.messages.find((item) => item.id === messageId)
        if (!session || !message || streamingState(sessionId) || message.role !== 'assistant') {
            return false
        }
        const version = getMessageVersion(message)
        if (!version) {
            return false
        }
        if (!getActiveConnection(Settings)) {
            toast.danger(translate('apiConfigRequired'))
            return false
        }
        runRealStream(
            session,
            message,
            version,
            promptBefore(session, messageId),
            Settings,
            {
                continuation: true,
                // 只有思考过程时把已生成部分作为续写起点，避免丢失
                prefix: version.markdown || version.thinking || ''
            }
        )
        return true
    }

    const editMessage = (sessionId, messageId, content) => {
        const session = state.sessions.find((item) => item.id === sessionId)
        if (!session || streamingState(sessionId)) {
            return false
        }
        if (!getActiveConnection(Settings)) {
            toast.danger(translate('apiConfigRequired'))
            return false
        }
        const index = session.messages.findIndex((item) => item.id === messageId)
        const message = session.messages[index]
        if (!message || message.role !== 'user') {
            return false
        }
        const files = getMessageFiles(message)
        const next = content.trim()
        if (!next && files.length === 0) {
            return false
        }
        message.versions.push({ id: createId('user-version'), content: next, files })
        message.versionIndex = message.versions.length - 1
        session.messages.splice(index + 1)
        session.updatedAt = Date.now()
        sortSessions()

        const connection = getActiveConnection(Settings)
        const assistant = {
            id: createId('assistant'),
            role: 'assistant',
            createdAt: Date.now(),
            model: connection?.model ?? '',
            thinking: false,
            search: false,
            status: 'streaming',
            prefix: true,
            versions: [{
                id: createId('assistant-version'),
                markdown: '',
                thinking: '',
                steps: [],
                sources: [],
                notice: null
            }],
            versionIndex: 0
        }
        session.messages.push(assistant)
        const liveAssistant = session.messages[session.messages.length - 1]
        runRealStream(session, liveAssistant, getMessageVersion(liveAssistant), next, Settings)
        return true
    }

    const selectMessageVersion = (sessionId, messageId, versionId) => {
        const session = state.sessions.find((item) => item.id === sessionId)
        const message = session?.messages.find((item) => item.id === messageId)
        if (!message) {
            return false
        }
        const index = message.versions.findIndex((version) => version.id === versionId)
        if (index < 0) {
            return false
        }
        message.versionIndex = index
        return true
    }

    return {
        state,
        activeSession,
        initChat,
        selectSession,
        newChat,
        renameSession,
        removeSession,
        removeSessions,
        setSessionsPinned,
        clearAllSessions,
        replaceSessions,
        mergeSessions,
        sendMessage,
        stopReply,
        regenerateReply,
        continueReply,
        editMessage,
        selectMessageVersion,
        isStreaming,
        openMobileSider,
        closeMobileSider
    }
}
