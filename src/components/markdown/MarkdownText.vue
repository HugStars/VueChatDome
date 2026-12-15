<template>
    <template v-for="(line, index) in lines" :key="index">
        <span>{{ line }}</span>
        <br v-if="index < lines.length - 1" />
    </template>
</template>

<script setup>
import { computed } from 'vue'
import { stripSpecialTokens } from '../../utils/specialTokens.js'

const props = defineProps({
    value: {
        type: String,
        required: true
    }
})

// 清理历史消息里残留的模型控制标记（如 <｜begin▁of▁sentence｜>）
const lines = computed(() => stripSpecialTokens(props.value).split(/\r?\n/))
</script>
