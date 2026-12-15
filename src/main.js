import { createApp } from 'vue'
import { initTheme } from 'wash-ui'

import 'wash-ui/style.css'
import './styles/theme.css'
import './styles/global.css'
import './styles/markdown.css'
import './styles/highlight.css'
import './styles/thinking.css'
import './styles/settings.css'
import './styles/font-scale.css'
import 'katex/dist/katex.min.css'

import App from './App.vue'
import router from './router/index.js'
import { useChatStore } from './stores/chat.js'

const THEME_STORAGE_KEY = 'vue-chat-dome:theme-preference'
const WA_THEME_STORAGE_KEY = 'vue-chat-dome:wa-theme'

// 读取保存的主题偏好，首屏直接使用，避免 auto 造成的短暂闪白
const savedPreference = (() => {
    try {
        return localStorage.getItem(THEME_STORAGE_KEY)
    } catch {
        return null
    }
})()

const initialTheme = savedPreference === 'light' || savedPreference === 'dark'
    ? savedPreference
    : 'auto'

// * 默认跟随系统；清理 WashUI 旧主题缓存，避免首屏沿用旧的 light/dark
if (initialTheme === 'auto') {
    try {
        localStorage.removeItem(WA_THEME_STORAGE_KEY)
    } catch {
        // 存储不可用时忽略
    }
}

// WashUI 组件在各处按需导入，这里只初始化主题，避免 createUi 全局注册全部组件
initTheme(initialTheme, WA_THEME_STORAGE_KEY)

const app = createApp(App)

app.use(router)

// 生产构建启用离线缓存；开发环境不注册，避免干扰热更新
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
            // 注册失败不影响正常在线使用
        })
    })
}

/** 等待本地会话恢复后再挂载，确保刷新 /chat/:id 时能定位到会话 */
const boot = async () => {
    try {
        await useChatStore().initChat()
    } catch (error) {
        console.warn('[app] 本地会话初始化失败', error)
    }
    app.mount(document.getElementById('app') ?? document.body)

    // 首次渲染很快时浏览器可能来不及绘制加载条，至少保留一小段时间再淡出
    const loader = document.getElementById('app-loading')
    if (loader) {
        const remaining = Math.max(0, 320 - performance.now())
        if (remaining === 0) {
            loader.remove()
        } else {
            document.body.appendChild(loader)
            window.setTimeout(() => {
                loader.classList.add('app-loading-leave')
                window.setTimeout(() => loader.remove(), 180)
            }, remaining)
        }
    }
}

boot()
