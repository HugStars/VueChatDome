import { reactive } from 'vue'

const state = reactive({
    /** 打开面板的入口，用于判断再次点击是否收起 */
    entry: null,
    sources: []
})

/**
 * 右侧搜索结果面板状态
 * @returns {{ state: typeof state, toggleSearchPanel: Function, closeSearchPanel: Function }} Store
 */
export const useSearchPanelStore = () => {
    const toggleSearchPanel = (entry, sources) => {
        if (state.entry === entry) {
            state.entry = null
            state.sources = []
            return
        }
        state.entry = entry
        state.sources = sources
    }

    const closeSearchPanel = () => {
        state.entry = null
        state.sources = []
    }

    return { state, toggleSearchPanel, closeSearchPanel }
}
