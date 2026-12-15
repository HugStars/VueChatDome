import { formatDate, monthKey } from './format.js'

const DAY = 86_400_000

const startOfDay = (time) => new Date(time).setHours(0, 0, 0, 0)

/**
 * 生成分组标题，相对时间分组附带具体日期
 * @param {object} group 分组
 * @param {string | null} labelKey 分组文案 key，按月分组为 null
 * @param {number} now 当前时间戳
 * @param {(key: string) => string} t 翻译函数
 * @returns {string} 分组标题
 */
const formatLabel = (group, labelKey, now, t) => {
    if (!labelKey) {
        return group.key
    }
    const base = t(labelKey)
    if (labelKey === 'sessionHistoryTimelineLabelToday') {
        return `${base} ${formatDate(now) ?? ''}`
    }
    if (labelKey === 'sessionHistoryTimelineLabelYesterday') {
        const yesterday = new Date(now)
        yesterday.setDate(yesterday.getDate() - 1)
        return `${base} ${formatDate(yesterday) ?? ''}`
    }
    let earliest = Infinity
    let latest = -Infinity
    for (const session of group.sessions) {
        earliest = Math.min(earliest, session.updatedAt)
        latest = Math.max(latest, session.updatedAt)
    }
    return `${base} ${formatDate(earliest) ?? ''} ~ ${formatDate(latest) ?? ''}`
}

/**
 * 按更新时间把会话分成今天 / 昨天 / 7 天内 / 30 天内 / 按月
 * @param {Array<{ id: string, updatedAt: number }>} sessions 会话列表
 * @param {number} now 当前时间戳
 * @param {(key: string) => string} t 翻译函数
 * @returns {Array<{ key: string, label: string, sessions: Array }>} 分组结果
 */
export const groupSessions = (sessions, now, t) => {
    const groups = new Map()
    for (const session of sessions) {
        const diff = Math.floor((now - startOfDay(session.updatedAt)) / DAY)
        const labelKey = diff <= 0
            ? 'sessionHistoryTimelineLabelToday'
            : diff <= 1
                ? 'sessionHistoryTimelineLabelYesterday'
                : diff < 7
                    ? 'sessionHistoryTimelineLabel7days'
                    : diff < 30
                        ? 'sessionHistoryTimelineLabel30days'
                        : null
        const groupKey = labelKey ?? monthKey(session.updatedAt) ?? ''
        let group = groups.get(groupKey)
        if (!group) {
            group = { key: groupKey, labelKey, sessions: [] }
            groups.set(groupKey, group)
        }
        group.sessions.push(session)
    }
    return [...groups.values()].map((group) => ({
        key: group.key,
        label: formatLabel(group, group.labelKey, now, t),
        sessions: group.sessions
    }))
}
