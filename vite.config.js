import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
    // 打包时写入构建时间，供设置页显示部署时间
    define: {
        __BUILD_TIME__: JSON.stringify(new Date().toISOString())
    },
    plugins: [vue()],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    },
    base: '/',
    server: {
        port: 5182,
        host: true
    },
    build: {
        target: 'es2020',
        chunkSizeWarningLimit: 1600
    }
})
