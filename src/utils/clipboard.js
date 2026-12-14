/**
 * 复制文本，优先使用剪贴板 API，失败时回退到临时 textarea
 * @param {string} text 要复制的文本
 * @returns {Promise<boolean>} 是否复制成功
 */
export const copyText = async (text) => {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text)
            return true
        }
    } catch {
        // 剪贴板权限受限时尝试兼容方式
    }

    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.readOnly = true
    textarea.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'

    try {
        document.body.appendChild(textarea)
        textarea.focus({ preventScroll: true })
        textarea.select()
        textarea.setSelectionRange(0, textarea.value.length)
        return document.execCommand('copy')
    } catch {
        return false
    } finally {
        textarea.remove()
    }
}
