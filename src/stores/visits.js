import { reactive } from 'vue'

const state = reactive({
    count: null,
    failed: false,
    loading: false,
    loaded: false
})

let pending = null

/**
 * 解析访问次数接口返回
 * @param {unknown} payload 接口响应
 * @returns {number | null} 访问次数
 */
const parseVisitCount = (payload) => {
    const value = typeof payload === 'object' && payload !== null
        ? (payload.data?.visits ?? payload.visits ?? payload.data?.count ?? payload.count)
        : payload
    const count = Number(value)
    return Number.isFinite(count) ? count : null
}

/**
 * 读取站点访问次数；应用启动时调用一次，进入设置页复用缓存
 * @returns {Promise<void>} 请求完成
 */
const load = async () => {
    if (state.loaded || pending) {
        return pending
    }
    state.loading = true
    pending = (async () => {
        try {
            const response = await fetch('https://worker.hugstars.top/api/visits', {
                headers: { Accept: 'application/json' }
            })
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`)
            }
            const text = await response.text()
            let payload = text
            try {
                payload = JSON.parse(text)
            } catch {
                // 纯文本响应按数字解析
            }
            const count = parseVisitCount(payload)
            if (count === null) {
                throw new Error('invalid visit payload')
            }
            state.count = count
        } catch {
            state.failed = true
        } finally {
            state.loading = false
            state.loaded = true
            pending = null
        }
    })()
    return pending
}

/** 访问次数 Store：全局只请求一次 */
export const useVisitsStore = () => ({ state, load })
