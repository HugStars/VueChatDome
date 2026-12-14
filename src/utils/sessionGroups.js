import { monthKey } from './format.js'

const DAY = 86_400_000

const startOfDay = (time) => new Date(time).setHours(0, 0, 0, 0)

/**
 * 按更新时间把会话分成今天 / 昨天 / 7 天内 / 30 天内 / 按月
 * @param {Array<{ id: string, updatedAt: number }>} sessions 会话列表
 * @param {number} now 当前时间戳
 * @param {(key: string) => string} t 翻译函数
 * @returns {Array<{ key: string, label: string, sessions: Array }>} 分组结果
 */
export const groupSessions = (sessions, now, t) => {
    const groups = []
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
        const last = groups.at(-1)
        if (last?.key === groupKey) {
            last.sessions.push(session)
        } else {
            groups.push({
                key: groupKey,
                label: labelKey ? t(labelKey) : groupKey,
                sessions: [session]
            })
        }
    }
    return groups
}
