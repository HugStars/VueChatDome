<template>
    <template v-for="(line, index) in lines" :key="index">
        <span>{{ line }}</span>
        <br v-if="index < lines.length - 1" />
    </template>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
    value: {
        type: String,
        required: true
    }
})

const lines = computed(() => props.value.split(/\r?\n/))
</script>
