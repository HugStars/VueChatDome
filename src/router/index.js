import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/',
            name: 'chat',
            component: () => import('../views/ChatView.vue')
        },
        {
            path: '/chat/:sessionId',
            name: 'chat-session',
            component: () => import('../views/ChatView.vue')
        },
        {
            path: '/settings',
            name: 'settings',
            component: () => import('../views/SettingsView.vue')
        },
        {
            path: '/settings/font',
            name: 'settings-font',
            component: () => import('../views/SettingsView.vue')
        },
        {
            path: '/settings/api',
            name: 'settings-api',
            component: () => import('../views/SettingsView.vue')
        },
        {
            path: '/settings/data',
            name: 'settings-data',
            component: () => import('../views/SettingsView.vue')
        },
        {
            path: '/:pathMatch(.*)*',
            redirect: '/'
        }
    ],
    scrollBehavior: () => ({ top: 0 })
})

export default router
