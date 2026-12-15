const DB_NAME = 'vue-chat-dome'
const DB_VERSION = 1
const STORE_NAME = 'chat'
const LEGACY_RECORD_KEY = 'sessions'
const LEGACY_STORAGE_KEY = 'vue-chat-dome:sessions'

let dbPromise = null
let writeQueue = Promise.resolve()
/** 每个会话上次写入的序列化结果，用于只更新发生变化的会话 */
const persistedRaw = new Map()

/** 打开 IndexedDB，不可用、失败或阻塞时返回 null 以回退 localStorage */
const openDatabase = () => {
    if (typeof indexedDB === 'undefined') {
        return Promise.resolve(null)
    }
    return new Promise((resolve) => {
        let request
        const timer = setTimeout(() => {
            console.warn('[chatStorage] 打开 IndexedDB 超时，回退 localStorage')
            resolve(null)
        }, 3000)
        const finish = (db) => {
            clearTimeout(timer)
            resolve(db)
        }
        try {
            request = indexedDB.open(DB_NAME, DB_VERSION)
        } catch (error) {
            console.warn('[chatStorage] 打开 IndexedDB 失败', error)
            finish(null)
            return
        }
        request.onupgradeneeded = () => {
            const db = request.result
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME)
            }
        }
        request.onsuccess = () => {
            const db = request.result
            db.onversionchange = () => db.close()
            finish(db)
        }
        request.onerror = () => {
            console.warn('[chatStorage] 打开 IndexedDB 失败', request.error)
            finish(null)
        }
        request.onblocked = () => {
            console.warn('[chatStorage] 打开 IndexedDB 被阻塞，回退 localStorage')
            finish(null)
        }
    })
}

/** 获取缓存后的数据库连接 */
const getDb = () => {
    if (!dbPromise) {
        dbPromise = openDatabase()
    }
    return dbPromise
}

/**
 * 解析旧版保存的完整会话 JSON
 * @param {string | null} raw 旧版 JSON 字符串
 * @returns {Array<object> | null} 会话列表；无效时返回 null
 */
const parseLegacySessions = (raw) => {
    if (!raw) {
        return null
    }
    try {
        const payload = JSON.parse(raw)
        return Array.isArray(payload?.sessions) ? payload.sessions : null
    } catch (error) {
        console.warn('[chatStorage] 旧会话数据解析失败', error)
        return null
    }
}

const readLegacy = () => {
    try {
        return localStorage.getItem(LEGACY_STORAGE_KEY)
    } catch {
        return null
    }
}

const removeLegacy = () => {
    try {
        localStorage.removeItem(LEGACY_STORAGE_KEY)
    } catch {
        // 清理失败不影响已迁移的数据
    }
}

/**
 * 把旧版 localStorage 会话写入 localStorage 作为 IndexedDB 不可用时的兜底
 * @param {Array<object>} sessions 会话列表
 * @returns {void}
 */
const writeLegacy = (sessions) => {
    try {
        localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify({ version: 1, sessions }))
    } catch (error) {
        console.warn('[chatStorage] localStorage 写入失败', error)
        throw error
    }
}

/**
 * 记录已写入的会话快照
 * @param {Array<object>} sessions 会话列表
 * @returns {void}
 */
const cacheSessions = (sessions) => {
    persistedRaw.clear()
    for (const session of sessions) {
        if (session && typeof session.id === 'string') {
            persistedRaw.set(session.id, JSON.stringify(session))
        }
    }
}

/**
 * 读取 chat 表全部记录
 * @param {IDBDatabase} db 数据库连接
 * @returns {Promise<{ keys: IDBValidKey[], values: unknown[] }>} 键与值
 */
const readRecords = (db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const keysRequest = store.getAllKeys()
    const valuesRequest = store.getAll()
    tx.oncomplete = () => resolve({
        keys: keysRequest.result ?? [],
        values: valuesRequest.result ?? []
    })
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
})

/**
 * 清空 chat 表后按会话逐条写入
 * @param {IDBDatabase} db 数据库连接
 * @param {Array<object>} sessions 会话列表
 * @returns {Promise<void>} 写入完成
 */
const replaceSessions = (db, sessions) => {
    const items = []
    for (const session of sessions) {
        if (!session || typeof session.id !== 'string' || !session.id) {
            continue
        }
        const raw = JSON.stringify(session)
        items.push({ id: session.id, raw, value: JSON.parse(raw) })
    }
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite')
        const store = tx.objectStore(STORE_NAME)
        store.clear()
        for (const item of items) {
            store.put(item.value, item.id)
        }
        tx.oncomplete = () => {
            persistedRaw.clear()
            for (const item of items) {
                persistedRaw.set(item.id, item.raw)
            }
            resolve()
        }
        tx.onerror = () => reject(tx.error)
        tx.onabort = () => reject(tx.error)
    })
}

/** 删除旧版单条记录，避免重复迁移失败 */
const removeLegacyRecord = (db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).delete(LEGACY_RECORD_KEY)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
})

/**
 * 从 chat 表读取会话；遇到旧版单条记录时自动拆分为一个会话一条
 * @param {IDBDatabase} db 数据库连接
 * @returns {Promise<Array<object>>} 会话列表
 */
const readFromDb = async (db) => {
    const { keys, values } = await readRecords(db)
    const legacyIndex = keys.indexOf(LEGACY_RECORD_KEY)
    if (legacyIndex >= 0) {
        const raw = typeof values[legacyIndex] === 'string' ? values[legacyIndex] : null
        const legacySessions = parseLegacySessions(raw)
        if (legacySessions) {
            await replaceSessions(db, legacySessions)
            return legacySessions
        }
        await removeLegacyRecord(db)
    }
    const sessions = []
    for (let index = 0; index < keys.length; index += 1) {
        const key = keys[index]
        if (key === LEGACY_RECORD_KEY) {
            continue
        }
        const value = values[index]
        if (value && typeof value === 'object' && typeof value.id === 'string') {
            sessions.push(value)
        }
    }
    cacheSessions(sessions)
    return sessions
}

/**
 * 按会话增量保存到 chat 表：写入变化的会话，删除已移除的会话
 * @param {IDBDatabase} db 数据库连接
 * @param {Array<object>} sessions 会话列表
 * @returns {Promise<void>} 写入完成
 */
const saveChanged = (db, sessions) => {
    const items = []
    for (const session of sessions) {
        if (!session || typeof session.id !== 'string' || !session.id) {
            continue
        }
        items.push({ id: session.id, raw: JSON.stringify(session) })
    }
    const nextIds = new Set(items.map((item) => item.id))
    const changed = items.filter((item) => persistedRaw.get(item.id) !== item.raw)
    const removed = [...persistedRaw.keys()].filter((id) => !nextIds.has(id))
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite')
        const store = tx.objectStore(STORE_NAME)
        for (const item of changed) {
            store.put(JSON.parse(item.raw), item.id)
        }
        for (const id of removed) {
            store.delete(id)
        }
        store.delete(LEGACY_RECORD_KEY)
        tx.oncomplete = () => {
            persistedRaw.clear()
            for (const item of items) {
                persistedRaw.set(item.id, item.raw)
            }
            resolve()
        }
        tx.onerror = () => reject(tx.error)
        tx.onabort = () => reject(tx.error)
    })
}

/**
 * 读取全部会话；首次读取会把旧版单条记录和 localStorage 数据迁移为每条会话一条记录
 * @returns {Promise<Array<object> | null>} 会话列表；没有数据时返回 null
 */
export const readChatSessions = async () => {
    const db = await getDb()
    if (!db) {
        return parseLegacySessions(readLegacy())
    }
    try {
        const sessions = await readFromDb(db)
        if (sessions.length > 0) {
            return sessions
        }
        const legacySessions = parseLegacySessions(readLegacy())
        if (!legacySessions) {
            return sessions
        }
        await replaceSessions(db, legacySessions)
        removeLegacy()
        return legacySessions
    } catch (error) {
        console.warn('[chatStorage] 读取 IndexedDB 失败，回退 localStorage', error)
        return parseLegacySessions(readLegacy())
    }
}

/** 写入会话列表，IndexedDB 不可用时回退 localStorage */
const writeNow = async (sessions) => {
    const db = await getDb()
    if (!db) {
        writeLegacy(sessions)
        return
    }
    try {
        await saveChanged(db, sessions)
    } catch (error) {
        console.warn('[chatStorage] 写入 IndexedDB 失败，回退 localStorage', error)
        writeLegacy(sessions)
    }
}

/**
 * 保存会话列表；多次写入按调用顺序串行执行
 * @param {Array<object>} sessions 会话列表
 * @returns {Promise<void>} 写入完成
 */
export const writeChatSessions = (sessions) => {
    const snapshot = Array.isArray(sessions) ? sessions : []
    writeQueue = writeQueue.catch(() => {}).then(() => writeNow(snapshot))
    return writeQueue
}
