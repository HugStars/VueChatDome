/* VueChatDome 离线缓存：安装时预缓存页面入口与构建资源，离线时回退到缓存 */
const CACHE_PREFIX = 'vue-chat-dome-static'
const CACHE_NAME = `${CACHE_PREFIX}-v1`
const CORE_ASSETS = ['./', './index.html', './favicon.svg']
const OFFLINE_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>VueChatDome</title>
<style>
body {
    display: grid;
    place-items: center;
    min-height: 100vh;
    margin: 0;
    font-family: system-ui, sans-serif;
    color: #555;
    background: #fff;
    text-align: center;
}
</style>
</head>
<body>
<p>当前处于离线状态，页面尚未完成缓存。<br>请联网后刷新重试。</p>
</body>
</html>`

/**
 * 从 index.html 中提取需要预缓存的构建资源
 * @param {string} html 页面 HTML
 * @returns {string[]} 资源地址
 */
const extractAssets = (html) => [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((url) => /\.(?:js|css|svg|woff2?)(?:\?|$)/.test(url))
    .map((url) => (url.startsWith('./') || url.startsWith('/') ? url : `./${url}`))

/** 安装时缓存入口页和首屏资源 */
const precache = async () => {
    const cache = await caches.open(CACHE_NAME)
    await cache.addAll(CORE_ASSETS).catch(() => {})
    try {
        const response = await fetch('./index.html', { cache: 'reload' })
        if (!response.ok) {
            return
        }
        const html = await response.text()
        await cache.put('./index.html', new Response(html, {
            headers: { 'Content-Type': 'text/html; charset=utf-8' }
        }))
        await Promise.all(extractAssets(html).map((url) => cache.add(url).catch(() => {})))
    } catch {
        // 首次安装失败时保留核心缓存，下次在线访问再补充
    }
}

self.addEventListener('install', (event) => {
    event.waitUntil(precache().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys()
        await Promise.all(
            keys
                .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
                .map((key) => caches.delete(key))
        )
        await self.clients.claim()
    })())
})

self.addEventListener('fetch', (event) => {
    const request = event.request
    if (request.method !== 'GET') {
        return
    }
    const url = new URL(request.url)
    if (url.origin !== self.location.origin) {
        return
    }

    // 导航请求：在线优先，离线回退到缓存的 index.html
    if (request.mode === 'navigate') {
        event.respondWith((async () => {
            try {
                const response = await fetch(request)
                const cache = await caches.open(CACHE_NAME)
                cache.put('./index.html', response.clone())
                return response
            } catch {
                const cached = await caches.match('./index.html')
                return cached || new Response(OFFLINE_HTML, {
                    headers: { 'Content-Type': 'text/html; charset=utf-8' }
                })
            }
        })())
        return
    }

    // 静态资源：缓存优先，后台静默更新
    event.respondWith((async () => {
        const cached = await caches.match(request)
        if (cached) {
            fetch(request).then((response) => {
                if (response.ok) {
                    caches.open(CACHE_NAME).then((cache) => cache.put(request, response))
                }
            }).catch(() => {})
            return cached
        }
        try {
            const response = await fetch(request)
            if (response.ok) {
                const cache = await caches.open(CACHE_NAME)
                cache.put(request, response.clone())
            }
            return response
        } catch {
            return new Response('', { status: 504, statusText: 'Offline' })
        }
    })())
})
