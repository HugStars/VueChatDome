<template>
    <div
        class="file_card"
        :class="{
            editable: !!onRemove,
            failed: status === 'error' && (onRemove || onRetry),
            clickable: status === 'error' ? !!onRetry : (!!link || !!onOpen)
        }"
        :title="cardTitle"
        @click="onCardClick"
    >
        <div class="file_icon" :class="{ retry: status === 'error' && onRetry }">
            <span v-if="status === 'uploading'" class="spinner" />
            <AppIcon v-else-if="status === 'error' && onRetry" name="refresh" :size="18" />
            <FileIcon v-else :ext="extension" />
        </div>
        <div class="file_content">
            <div class="file_caption">{{ name }}</div>
            <div class="file_sub_caption">{{ description }}</div>
        </div>
        <a v-if="link && status === 'done'" class="file_link" v-bind="link" :aria-label="name" />
        <button
            v-if="onRemove"
            type="button"
            class="file_remove"
            :class="{ invalid: status === 'error' && !onRetry }"
            :aria-label="t('delete')"
            @click.stop="onRemove"
        >
            <AppIcon name="close" :size="11" />
        </button>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { AppIcon } from 'wash-ui'
import FileIcon from './FileIcon.vue'
import { useTranslate } from '../../i18n/index.js'
import { formatSize, getExtension } from '../../utils/format.js'

const props = defineProps({
    name: {
        type: String,
        required: true
    },
    size: {
        type: Number,
        default: 0
    },
    /**
     * 上传状态
     * @type {'uploading' | 'done' | 'error'}
     */
    status: {
        type: String,
        default: 'done'
    },
    error: {
        type: String,
        default: ''
    },
    onRetry: {
        type: Function,
        default: null
    },
    onRemove: {
        type: Function,
        default: null
    },
    link: {
        type: Object,
        default: null
    },
    onOpen: {
        type: Function,
        default: null
    }
})

const emit = defineEmits(['retry'])
const t = useTranslate()
const extension = computed(() => getExtension(props.name))
const description = computed(() => {
    if (props.status === 'uploading') {
        return t('uploadFileStatusUploading')
    }
    if (props.status === 'error') {
        return props.error || t('uploadFileStatusFailed')
    }
    return [extension.value, formatSize(props.size)].filter(Boolean).join(' ')
})
const cardTitle = computed(() => {
    if (props.status !== 'error') {
        return props.name
    }
    return props.onRetry
        ? t('uploadRetry', { message: description.value })
        : description.value
})

const onCardClick = () => {
    if (props.status === 'error' && props.onRetry) {
        emit('retry')
        props.onRetry()
        return
    }
    props.onOpen?.()
}
</script>

<style scoped>
.file_card {
    position: relative;
    display: flex;
    align-items: center;
    flex-shrink: 0;
    box-sizing: border-box;
    width: 240px;
    min-height: 64px;
    padding: 0 12px 0 14px;
    border-radius: 16px;
    border: 1px solid var(--dsw-alias-border-l2);
    background-color: var(--dsw-specific-input-major);
    cursor: default;
    transition: background-color 0.2s ease-in-out, border-color 0.2s ease-in-out;

    &:hover .file_remove {
        opacity: 1;
    }
}

.file_card > .file_link {
    position: absolute;
    inset: 0;
    border-radius: inherit;
}

.clickable {
    cursor: pointer;

    &:hover {
        background-color: var(--dsw-alias-interactive-bg-hover);
    }
}

.editable {
    padding-right: 24px;
}

.failed {
    border-color: var(--dsw-alias-state-error-primary);

    .file_sub_caption {
        color: var(--dsw-alias-state-error-primary);
    }
}

.file_icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 28px;
    height: 28px;
    margin-right: 10px;
    color: var(--dsw-alias-label-tertiary);
}

.retry {
    color: var(--dsw-alias-label-secondary);
}

.spinner {
    width: 16px;
    height: 16px;
    box-sizing: border-box;
    border-radius: 50%;
    border: 2px solid var(--dsw-alias-border-l2);
    border-top-color: var(--dsw-alias-label-tertiary);
    animation: vcd_spin 0.8s linear infinite;
}

.file_content {
    flex: 1;
    min-width: 0;
    padding: 10px 0;
    user-select: none;
}

.file_caption {
    overflow: hidden;
    font-size: 14px;
    line-height: 22px;
    font-weight: 400;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: var(--dsw-alias-label-primary);
}

.file_sub_caption {
    overflow: hidden;
    font-size: 12px;
    line-height: 18px;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: var(--dsw-alias-label-tertiary);
}

.file_remove {
    position: absolute;
    top: 4px;
    right: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    padding: 0;
    border: none;
    border-radius: 50%;
    color: var(--dsw-alias-label-primary-inverted);
    background-color: var(--dsw-alias-button-contrast-fill);
    filter: drop-shadow(0 0 0.5px rgba(0, 0, 0, 0.2));
    cursor: pointer;
    opacity: 0;
    transition: opacity var(--ds-transition-duration) var(--ds-ease-in-out);
}

.invalid {
    opacity: 1;
    color: var(--dsw-alias-label-primary-foreground);
    background-color: var(--dsw-alias-state-error-primary);
}

@media not all and (min-width: 768px) {
    .file_remove {
        opacity: 1;
    }
}
</style>
