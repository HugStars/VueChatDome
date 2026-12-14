import { onBeforeUnmount, ref, watch } from 'vue'

const query = window.matchMedia('not all and (min-width: 768px)')
const isMobile = ref(query.matches)

query.addEventListener('change', (event) => {
    isMobile.value = event.matches
})

/**
 * 窄于 768px 时返回 true
 * @returns {import('vue').Ref<boolean>} 是否移动端
 */
export const useIsMobile = () => isMobile

const preventPageScroll = (event) => {
    if (event.touches.length !== 1) {
        return
    }
    for (
        let element = event.target instanceof Element ? event.target : null;
        element && element !== document.body;
        element = element.parentElement
    ) {
        const style = getComputedStyle(element)
        const scrollsY =
            /auto|scroll/.test(style.overflowY) && element.scrollHeight > element.clientHeight
        const scrollsX =
            /auto|scroll/.test(style.overflowX) && element.scrollWidth > element.clientWidth
        if (scrollsY || scrollsX) {
            return
        }
    }
    event.preventDefault()
}

/**
 * 阻止移动端整页滚动，保留内部滚动区域和双指缩放
 * @param {import('vue').Ref<boolean>} enabled 是否启用
 */
export const usePreventPageScroll = (enabled) => {
    const bind = () => document.addEventListener('touchmove', preventPageScroll, { passive: false })
    const unbind = () => document.removeEventListener('touchmove', preventPageScroll)

    watch(enabled, (value) => {
        if (value) {
            bind()
        } else {
            unbind()
        }
    }, { immediate: true })

    onBeforeUnmount(unbind)
}

const inputSelector = 'textarea, input:not([type="file"])'

/**
 * 让应用外框跟随移动端视觉视口，键盘弹出后输入框仍保持可见
 * @param {import('vue').Ref<HTMLElement | null>} frameRef 外框元素
 * @param {import('vue').Ref<boolean>} enabled 是否启用
 */
export const useMobileViewport = (frameRef, enabled) => {
    let animationFrame = 0
    let bound = false

    const update = () => {
        const frame = frameRef.value
        if (!frame) {
            return
        }
        const viewport = window.visualViewport
        if (viewport && viewport.scale !== 1) {
            return
        }
        if (!document.activeElement?.matches(inputSelector)) {
            frame.style.removeProperty('--app-viewport-height')
            frame.style.removeProperty('--app-viewport-top')
            return
        }
        frame.style.setProperty('--app-viewport-height', `${viewport?.height ?? window.innerHeight}px`)
        frame.style.setProperty('--app-viewport-top', `${viewport?.offsetTop ?? 0}px`)
    }

    const scheduleFrame = () => {
        cancelAnimationFrame(animationFrame)
        animationFrame = requestAnimationFrame(update)
    }

    const schedule = () => {
        update()
        scheduleFrame()
    }

    const onFocusIn = () => {
        if (document.activeElement?.matches(inputSelector)) {
            schedule()
        }
    }

    const bind = () => {
        if (bound) {
            return
        }
        bound = true
        update()
        window.visualViewport?.addEventListener('resize', schedule)
        window.visualViewport?.addEventListener('scroll', schedule)
        window.addEventListener('resize', schedule)
        document.addEventListener('focusin', onFocusIn)
        document.addEventListener('focusout', scheduleFrame)
    }

    const unbind = () => {
        if (!bound) {
            return
        }
        bound = false
        cancelAnimationFrame(animationFrame)
        window.visualViewport?.removeEventListener('resize', schedule)
        window.visualViewport?.removeEventListener('scroll', schedule)
        window.removeEventListener('resize', schedule)
        document.removeEventListener('focusin', onFocusIn)
        document.removeEventListener('focusout', scheduleFrame)
        const frame = frameRef.value
        frame?.style.removeProperty('--app-viewport-height')
        frame?.style.removeProperty('--app-viewport-top')
    }

    watch(enabled, (value) => {
        if (value) {
            bind()
        } else {
            unbind()
        }
    }, { immediate: true })

    onBeforeUnmount(unbind)
}
