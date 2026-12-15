<template>
    <span class="message_file_image" :class="{ clicked: imageFailed }" :title="file.name">
        <button
            v-if="file.url && !imageFailed"
            type="button"
            class="image_link"
            :aria-label="file.name"
            @click="previewOpen = true"
        >
            <img :src="file.url" :alt="file.name" @error="imageFailed = true" />
            <span class="image_hover">
                <AppIcon name="link" :size="18" />
            </span>
        </button>
        <span v-else class="image_failed">
            <AppIcon name="image" :size="24" />
        </span>

        <Teleport to="body">
            <Transition name="image_preview">
                <div
                    v-if="previewOpen"
                    class="image_preview_mask"
                    role="dialog"
                    aria-modal="true"
                    :aria-label="file.name"
                    @click.self="previewOpen = false"
                >
                    <img class="image_preview_img" :src="file.url" :alt="file.name" />
                    <button
                        type="button"
                        class="image_preview_close"
                        :aria-label="t('close')"
                        @click="previewOpen = false"
                    >
                        <AppIcon name="close" :size="18" />
                    </button>
                </div>
            </Transition>
        </Teleport>
    </span>
</template>

<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import { AppIcon } from 'wash-ui'
import { useTranslate } from '../../i18n/index.js'

defineProps({
    file: {
        type: Object,
        required: true
    }
})

const t = useTranslate()
const imageFailed = ref(false)
const previewOpen = ref(false)

// 在应用内预览图片，避免移动端新标签页打开 blob URL 时出现空白页
const onKeydown = (event) => {
    if (event.key === 'Escape') {
        previewOpen.value = false
    }
}

watch(previewOpen, (open) => {
    if (open) {
        document.addEventListener('keydown', onKeydown)
    } else {
        document.removeEventListener('keydown', onKeydown)
    }
})

onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.message_file_image {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    box-sizing: border-box;
    width: var(--message-file-image-size, 120px);
    height: var(--message-file-image-size, 120px);
    padding: 0;
    overflow: hidden;
    border-radius: 16px;
    border: 1px solid var(--dsw-alias-border-l2);
    background-color: var(--dsw-alias-markdown-placeholder);
    font: inherit;
    text-decoration: none;
}

.image_link {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    overflow: hidden;
    background: transparent;
    cursor: zoom-in;
}

.image_link img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    flex-shrink: 0;
    transition: transform 0.4s var(--wa_ease_out);
}

.image_link:hover img {
    transform: scale(1.03);
}

.image_hover {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    background: rgba(0, 0, 0, 0.28);
    opacity: 0;
    transition: opacity var(--wa_duration_fast) var(--wa_ease_out);
}

.image_link:hover .image_hover {
    opacity: 1;
}

.image_failed {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    color: var(--dsw-alias-label-secondary);
}
</style>

<style>
.image_preview_mask {
    position: fixed;
    inset: 0;
    z-index: 40;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: max(24px, env(safe-area-inset-top)) 16px max(24px, env(safe-area-inset-bottom));
    background: rgba(0, 0, 0, 0.78);
    -webkit-backdrop-filter: blur(2px);
    backdrop-filter: blur(2px);
}

.image_preview_img {
    display: block;
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    border-radius: 8px;
    box-shadow: 0 12px 48px rgba(0, 0, 0, 0.35);
}

.image_preview_close {
    position: absolute;
    top: calc(12px + env(safe-area-inset-top));
    right: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    color: #fff;
    background: rgba(255, 255, 255, 0.14);
    cursor: pointer;
}

.image_preview_close:hover {
    background: rgba(255, 255, 255, 0.24);
}

.image_preview-enter-active,
.image_preview-leave-active {
    transition: opacity 0.2s var(--wa_ease_out);
}

.image_preview-enter-active .image_preview_img,
.image_preview-leave-active .image_preview_img {
    transition: transform 0.24s var(--wa_ease_out);
}

.image_preview-enter-from,
.image_preview-leave-to {
    opacity: 0;
}

.image_preview-enter-from .image_preview_img,
.image_preview-leave-to .image_preview_img {
    transform: scale(0.94);
}

@media (prefers-reduced-motion: reduce) {
    .image_preview-enter-active,
    .image_preview-leave-active,
    .image_preview-enter-active .image_preview_img,
    .image_preview-leave-active .image_preview_img {
        transition: none;
    }
}
</style>
