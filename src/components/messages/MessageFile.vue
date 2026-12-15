<template>
    <MessageImage v-if="file.isImage" :file="file" />
    <FileCard
        v-else
        :name="file.name"
        :size="file.size"
        :link="previewable
            ? null
            : (file.link ?? (file.url ? { href: file.url, download: file.name } : null))"
        :on-open="previewable ? openPreview : null"
    />
</template>

<script setup>
import { computed } from 'vue'
import FileCard from '../base/FileCard.vue'
import MessageImage from './MessageImage.vue'
import { useCodePreviewStore } from '../../stores/codePreview.js'
import { getExtension } from '../../utils/format.js'

const props = defineProps({
    file: {
        type: Object,
        required: true
    }
})

const Code = useCodePreviewStore()
// 已读取到文本内容的附件（HTML、JS、JSON、Markdown 等）可以在代码预览面板打开
const previewable = computed(() => Boolean(props.file.textContent))

const openPreview = () => {
    Code.show({
        code: props.file.textContent,
        language: getExtension(props.file.name).toLowerCase() || 'text'
    })
}
</script>
