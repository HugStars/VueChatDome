<template>
    <IconAction
        :icon="copied ? 'check' : 'copy'"
        :label="t('copy')"
        placement="bottom"
        @click="copy"
    />
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { toast } from 'wash-ui'
import IconAction from './IconAction.vue'
import { useTranslate } from '../../i18n/index.js'
import { copyText } from '../../utils/clipboard.js'

const props = defineProps({
    text: {
        type: String,
        required: true
    }
})

const t = useTranslate()
const copied = ref(false)
let timer = null

const copy = async () => {
    if (copied.value) {
        return
    }
    if (!(await copyText(props.text))) {
        toast.danger(t('copyFailed'))
        return
    }
    copied.value = true
    timer = setTimeout(() => {
        copied.value = false
    }, 1000)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>
