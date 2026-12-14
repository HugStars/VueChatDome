<template>
    <MessageImage v-if="file.isImage" :file="file" />
    <FileCard
        v-else
        :name="file.name"
        :size="file.size"
        :link="file.link ?? (file.url ? { href: file.url, download: file.name } : null)"
    />
</template>

<script setup>
import FileCard from '../base/FileCard.vue'
import MessageImage from './MessageImage.vue'

defineProps({
    file: {
        type: Object,
        required: true
    }
})
</script>
