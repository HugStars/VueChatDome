<template>
    <div class="chat_page">
        <div ref="frameRef" class="chat_frame">
            <Transition name="sider_slide">
                <div v-if="!isMobile && !collapsed" class="sider_slot">
                    <SiderPanel />
                </div>
            </Transition>

            <div class="chat_body">
                <main class="chat_main">
                    <div class="chat_content">
                        <Transition name="collapsed_fade">
                            <CollapsedSider v-if="!isMobile && collapsed" />
                        </Transition>

                        <SessionView
                            v-if="activeSession"
                            :key="activeSession.id"
                            :session="activeSession"
                            :streaming="streaming"
                            :sider-collapsed="collapsed"
                        />
                        <Welcome v-else />
                    </div>
                </main>

                <Transition :name="isMobile ? 'preview_mobile' : 'preview_slide'">
                    <CodePreviewPanel v-if="Code.state.open" />
                </Transition>
            </div>

            <Transition name="search_slide">
                <SearchPanel v-if="Search.state.entry" />
            </Transition>
        </div>

        <Teleport to="body">
            <Transition name="mobile_drawer">
                <div v-if="isMobile && Chat.state.mobileSiderOpen" class="mobile_drawer">
                    <div class="drawer_mask" @click="Chat.closeMobileSider()" />
                    <div class="drawer_panel">
                        <SiderPanel mobile />
                    </div>
                </div>
            </Transition>
        </Teleport>
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SiderPanel from '../components/sider/SiderPanel.vue'
import CollapsedSider from '../components/sider/CollapsedSider.vue'
import SessionView from '../components/session/SessionView.vue'
import Welcome from '../components/session/Welcome.vue'
import SearchPanel from '../components/search/SearchPanel.vue'
import CodePreviewPanel from '../components/messages/CodePreviewPanel.vue'
import { useChatStore } from '../stores/chat.js'
import { useSettingsStore } from '../stores/settings.js'
import { useSearchPanelStore } from '../stores/searchPanel.js'
import { useCodePreviewStore } from '../stores/codePreview.js'
import { useIsMobile, useMobileViewport, usePreventPageScroll } from '../composables/useViewport.js'

const Chat = useChatStore()
const Settings = useSettingsStore()
const Search = useSearchPanelStore()
const Code = useCodePreviewStore()
const isMobile = useIsMobile()
const route = useRoute()
const router = useRouter()
const frameRef = ref(null)

usePreventPageScroll(isMobile)
useMobileViewport(frameRef, isMobile)

const collapsed = computed(() => Settings.state.siderCollapsed && !isMobile.value)
const activeSession = Chat.activeSession
const streaming = computed(() =>
    activeSession.value ? Chat.isStreaming(activeSession.value.id) : false)

// section 会话 ID 与路由同步
watch(
    () => route.params.sessionId,
    (sessionId) => {
        if (!sessionId) {
            return
        }
        if (!Chat.state.sessions.some((session) => session.id === sessionId)) {
            router.replace({ name: 'chat' })
            return
        }
        if (Chat.state.activeId !== sessionId) {
            Chat.selectSession(sessionId)
        }
    },
    { immediate: true }
)

watch(
    () => Chat.state.activeId,
    (activeId) => {
        const path = activeId ? `/chat/${activeId}` : '/'
        if (route.path !== path) {
            router.replace(path)
        }
    },
    { immediate: true }
)

watch(
    () => Chat.state.activeId,
    () => Search.closeSearchPanel()
)

watch(
    () => Code.state.open,
    (open) => {
        if (open) {
            Search.closeSearchPanel()
        }
    }
)

// section 移动端左右滑动开合侧栏
let swipeStart = null

const swipeBlocked = (target) => {
    const el = target instanceof Element ? target : null
    return Boolean(el?.closest('input, textarea, select, [contenteditable="true"], pre, .wa_select_panel'))
}

const startSwipe = (x, y, target) => {
    if (!isMobile.value || swipeBlocked(target)) {
        swipeStart = null
        return
    }
    const el = target instanceof Element ? target : null
    swipeStart = {
        x,
        y,
        fromEdge: x <= 48,
        inDrawer: Boolean(el?.closest('.mobile_drawer'))
    }
}

const finishSwipe = (x, y) => {
    const start = swipeStart
    swipeStart = null
    if (!start || !isMobile.value) {
        return
    }
    const dx = x - start.x
    const dy = y - start.y
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) {
        return
    }
    if (!Chat.state.mobileSiderOpen && dx > 0 && (start.fromEdge || dx > 80)) {
        Chat.openMobileSider()
    } else if (Chat.state.mobileSiderOpen && start.inDrawer && dx < 0) {
        Chat.closeMobileSider()
    }
}

// 触摸用 touch 事件，避免消息列表滚动触发 pointercancel；鼠标拖动在移动视口下也能开合
const onTouchStart = (event) => {
    if (event.touches.length !== 1) {
        return
    }
    const touch = event.touches[0]
    startSwipe(touch.clientX, touch.clientY, event.target)
}

const onTouchEnd = (event) => {
    const touch = event.changedTouches[0]
    if (touch) {
        finishSwipe(touch.clientX, touch.clientY)
    }
}

const onPointerDown = (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) {
        return
    }
    startSwipe(event.clientX, event.clientY, event.target)
}

const onPointerUp = (event) => {
    if (event.pointerType !== 'mouse') {
        return
    }
    finishSwipe(event.clientX, event.clientY)
}

// 触摸滚动会触发 pointercancel，只清理鼠标手势，避免打断 touch 滑动
const onPointerCancel = (event) => {
    if (event.pointerType === 'mouse') {
        swipeStart = null
    }
}

onMounted(() => {
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('pointerup', onPointerUp, { passive: true })
    window.addEventListener('pointercancel', onPointerCancel, { passive: true })
})

onBeforeUnmount(() => {
    window.removeEventListener('touchstart', onTouchStart)
    window.removeEventListener('touchend', onTouchEnd)
    window.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerCancel)
    Search.closeSearchPanel()
    Chat.closeMobileSider()
})
</script>

<style scoped>
.chat_page {
    position: absolute;
    inset: 0;
}

.chat_frame {
    position: absolute;
    inset: 0;
    display: flex;
    overflow: hidden;
    background-color: var(--dsw-alias-bg-base);
}

.sider_slot {
    display: flex;
    flex-shrink: 0;
    width: 261px;
    overflow: hidden;
}

.chat_body {
    display: flex;
    flex: 1;
    min-width: 0;
    overflow: hidden;
}

.chat_main {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
}

.chat_content {
    position: relative;
    flex: 1;
    min-height: 0;
}

.sider_slide-enter-active,
.sider_slide-leave-active {
    transition:
        width 0.28s var(--wa_ease_out),
        opacity 0.22s var(--wa_ease_out);
}

.sider_slide-enter-from,
.sider_slide-leave-to {
    width: 0;
    opacity: 0;
}

.collapsed_fade-enter-active,
.collapsed_fade-leave-active {
    transition: opacity 0.2s var(--wa_ease_out);
}

.collapsed_fade-enter-from,
.collapsed_fade-leave-to {
    opacity: 0;
}

.search_slide-enter-active,
.search_slide-leave-active {
    transition:
        transform 0.28s var(--wa_ease_out),
        opacity 0.22s var(--wa_ease_out);
}

.search_slide-enter-from,
.search_slide-leave-to {
    transform: translateX(24px);
    opacity: 0;
}

.preview_slide-enter-active,
.preview_slide-leave-active {
    transition:
        width 0.28s var(--wa_ease_out),
        opacity 0.22s var(--wa_ease_out);
}

.preview_slide-enter-from,
.preview_slide-leave-to {
    width: 0;
    opacity: 0;
}

.preview_mobile-enter-active,
.preview_mobile-leave-active {
    transition:
        transform 0.28s var(--wa_ease_out),
        opacity 0.22s var(--wa_ease_out);
}

.preview_mobile-enter-from,
.preview_mobile-leave-to {
    transform: translateX(100%);
    opacity: 0;
}

.mobile_drawer {
    position: fixed;
    inset: 0;
    z-index: 5;
    display: flex;
}

.drawer_mask {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.28);
    backdrop-filter: blur(1px);
}

.drawer_panel {
    position: relative;
    z-index: 1;
    height: 100%;
    width: fit-content;
    overflow: hidden;
    box-shadow: 12px 0 40px rgba(0, 0, 0, 0.12);
}

.mobile_drawer-enter-active,
.mobile_drawer-leave-active {
    transition: opacity 0.25s var(--wa_ease_out);
}

.mobile_drawer-enter-active .drawer_panel,
.mobile_drawer-leave-active .drawer_panel {
    transition: transform 0.3s var(--wa_ease_out);
}

.mobile_drawer-enter-from,
.mobile_drawer-leave-to {
    opacity: 0;
}

.mobile_drawer-enter-from .drawer_panel,
.mobile_drawer-leave-to .drawer_panel {
    transform: translateX(-100%);
}

@media not all and (min-width: 768px) {
    .chat_frame {
        position: fixed;
        top: var(--app-viewport-top, 0px);
        bottom: auto;
        height: var(--app-viewport-height, 100dvh);
    }
}

@media not all and (min-width: 768px) {
    @supports not (height: 100dvh) {
        .chat_frame {
            --app-viewport-height: 100vh;
        }
    }
}

@media (prefers-reduced-motion: reduce) {
    .sider_slide-enter-active,
    .sider_slide-leave-active,
    .search_slide-enter-active,
    .search_slide-leave-active,
    .preview_slide-enter-active,
    .preview_slide-leave-active,
    .preview_mobile-enter-active,
    .preview_mobile-leave-active,
    .mobile_drawer-enter-active,
    .mobile_drawer-leave-active,
    .mobile_drawer-enter-active .drawer_panel,
    .mobile_drawer-leave-active .drawer_panel {
        transition: none;
    }
}
</style>

