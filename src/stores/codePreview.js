import { reactive } from 'vue'

const state = reactive({
    open: false,
    code: '',
    language: ''
})

/** 代码预览面板 Store：HTML 代码块在聊天页右侧或移动端全屏运行 */
export const useCodePreviewStore = () => ({
    state,
    /**
     * 打开代码预览
     * @param {{ code: string, language?: string }} payload 代码与语言
     */
    show({ code, language }) {
        state.code = code
        state.language = language || 'html'
        state.open = true
    },
    /** 关闭预览 */
    close() {
        state.open = false
    }
})
