import { reactive } from 'vue'

const drafts = reactive(new Map())

const createDraft = () => ({ text: '', attachments: [] })

const revokeDraft = (draft) => {
    for (const item of draft.attachments) {
        if (item.url?.startsWith('blob:')) {
            URL.revokeObjectURL(item.url)
        }
    }
}

/**
 * 输入框草稿 Store：按会话保留文字与附件，切换会话不丢失
 * @returns {{ ensureDraft: Function, clearDraft: Function, clearAllDrafts: Function }} Store
 */
export const useDraftsStore = () => {
    /**
     * 取草稿，不存在时创建
     * @param {string} key 会话 ID 或 new
     * @returns {{ text: string, attachments: Array }} 草稿
     */
    const ensureDraft = (key) => {
        if (!drafts.has(key)) {
            drafts.set(key, createDraft())
        }
        return drafts.get(key)
    }

    /**
     * 清空指定草稿并释放本地预览地址
     * @param {string} key 会话 ID 或 new
     */
    const clearDraft = (key) => {
        const draft = drafts.get(key)
        if (!draft) {
            return
        }
        revokeDraft(draft)
        drafts.delete(key)
    }

    /** 清空全部草稿 */
    const clearAllDrafts = () => {
        for (const key of [...drafts.keys()]) {
            clearDraft(key)
        }
    }

    return { ensureDraft, clearDraft, clearAllDrafts }
}
