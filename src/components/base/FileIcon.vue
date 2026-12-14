<template>
    <span class="file_icon" :style="{ color: tone.color, backgroundColor: tone.background }">
        <AppIcon :name="tone.icon" :size="18" />
    </span>
</template>

<script setup>
import { computed } from 'vue'
import { AppIcon } from 'wash-ui'

const props = defineProps({
    /** 大写扩展名 */
    ext: {
        type: String,
        default: ''
    }
})

const IMAGE_EXTS = ['JPG', 'JPEG', 'PNG', 'GIF', 'WEBP', 'BMP', 'SVG', 'HEIC', 'TIF', 'TIFF']
const TABLE_EXTS = ['XLS', 'XLSX', 'CSV']
const PPT_EXTS = ['PPT', 'PPTX']

const tone = computed(() => {
    if (IMAGE_EXTS.includes(props.ext)) {
        return { icon: 'image', color: '#8b76f6', background: 'rgba(139, 118, 246, 0.12)' }
    }
    if (props.ext === 'PDF') {
        return { icon: 'file', color: '#ee5138', background: 'rgba(238, 81, 56, 0.1)' }
    }
    if (TABLE_EXTS.includes(props.ext)) {
        return { icon: 'table', color: '#3fb67f', background: 'rgba(63, 182, 127, 0.12)' }
    }
    if (PPT_EXTS.includes(props.ext)) {
        return { icon: 'chart', color: '#fb8e34', background: 'rgba(251, 142, 52, 0.12)' }
    }
    return { icon: 'file', color: '#418cff', background: 'rgba(65, 140, 255, 0.1)' }
})
</script>

<style scoped>
.file_icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    border-radius: 9px;
    transition: transform var(--wa_duration_base) var(--wa_ease_spring);
}

.file_icon:hover {
    transform: translateY(-1px) rotate(-2deg);
}
</style>
