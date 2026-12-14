<template>
    <span class="message_file_image" :class="{ clicked: imageFailed }" :title="file.name">
        <a
            v-if="file.url && !imageFailed"
            class="image_link"
            :href="file.url"
            target="_blank"
            rel="noreferrer"
            :aria-label="file.name"
        >
            <img :src="file.url" :alt="file.name" @error="imageFailed = true" />
            <span class="image_hover">
                <AppIcon name="link" :size="18" />
            </span>
        </a>
        <span v-else class="image_failed">
            <AppIcon name="image" :size="24" />
        </span>
    </span>
</template>

<script setup>
import { ref } from 'vue'
import { AppIcon } from 'wash-ui'

defineProps({
    file: {
        type: Object,
        required: true
    }
})

const imageFailed = ref(false)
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
    overflow: hidden;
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

