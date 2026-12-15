import { nextTick, onBeforeUnmount, ref } from 'vue'
import { TOOLTIP_DELAY } from '../constants/tooltip.js'

/**
 * 控制 Tooltip 显示时机：PC 悬浮照常，移动端轻触不弹（点击会立即收起），长按后显示
 * @param {number} delay 长按判定时间（毫秒）
 * @returns {{ suppressed: import('vue').Ref<boolean>, consumeClick: Function, onPointerDown: Function, onPointerOver: Function, onPointerUp: Function, onContextMenu: Function }} 状态与事件处理器
 */
export const useTooltipSuppress = (delay = TOOLTIP_DELAY) => {
    const suppressed = ref(false)
    let pressTimer = null
    let resetTimer = null
    let longPressed = false
    let pressing = false
    let touchPress = false
    let pressTarget = null

    const clearPressTimer = () => {
        clearTimeout(pressTimer)
        pressTimer = null
    }

    /** 阻止提示继续显示，等鼠标或下一次长按再恢复 */
    const suppressTooltip = () => {
        suppressed.value = true
    }

    /** 轻触结束后给 click 留出消费时间，再清除长按标记 */
    const scheduleResetLongPress = () => {
        clearTimeout(resetTimer)
        resetTimer = setTimeout(() => {
            longPressed = false
        }, 400)
    }

    /** 在提示容器上派发 mouseenter，让 AppTooltip 按默认延迟开始计时 */
    const startTooltipTimer = async (target) => {
        const wrapper = target?.closest('.wa_tooltip')
        if (!wrapper) {
            longPressed = false
            return
        }
        suppressed.value = false
        await nextTick()
        if (!pressing || !target.isConnected) {
            return
        }
        wrapper.dispatchEvent(new MouseEvent('mouseenter'))
    }

    const onPointerDown = (event) => {
        if (event.pointerType === 'mouse') {
            return
        }
        clearPressTimer()
        clearTimeout(resetTimer)
        touchPress = true
        pressing = true
        longPressed = false
        pressTarget = event.currentTarget
        // * 触摸不会自动触发 mouseenter，主动派发让 AppTooltip 按默认延迟计时
        startTooltipTimer(pressTarget)
        pressTimer = setTimeout(() => {
            pressTimer = null
            longPressed = true
        }, delay)
    }

    const onPointerOver = (event) => {
        if (event.pointerType !== 'mouse') {
            return
        }
        touchPress = false
        suppressed.value = false
    }

    /** 手指抬起 / 滑出 / 滚动时结束长按并收起提示 */
    const onPointerUp = (event) => {
        if (event.pointerType === 'mouse') {
            return
        }
        clearPressTimer()
        pressing = false
        pressTarget = null
        suppressTooltip()
        if (longPressed) {
            scheduleResetLongPress()
        }
    }

    const onContextMenu = (event) => {
        if (touchPress) {
            event.preventDefault()
        }
    }

    /**
     * 处理点击：长按后的 click 被吞掉并返回 true，普通点击抑制提示后返回 false
     * @returns {boolean} 是否应忽略本次点击
     */
    const consumeClick = () => {
        if (longPressed) {
            clearTimeout(resetTimer)
            longPressed = false
            return true
        }
        suppressTooltip()
        return false
    }

    onBeforeUnmount(() => {
        clearPressTimer()
        clearTimeout(resetTimer)
    })

    return {
        suppressed,
        consumeClick,
        onPointerDown,
        onPointerOver,
        onPointerUp,
        onContextMenu
    }
}
