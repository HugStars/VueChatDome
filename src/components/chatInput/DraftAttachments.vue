<template>
    <div v-if="items.length" class="draft_attachments">
        <template v-for="item in items" :key="item.id">
            <div
                v-if="item.isImage && item.url"
                class="draft_image"
                :class="{ failed: item.status === 'error' }"
                :title="item.error || item.name"
            >
                <img :src="item.url" :alt="item.name" />
                <div v-if="item.status === 'uploading'" class="uploading" />
                <button
                    v-if="item.status === 'error' && item.retryable"
                    type="button"
                    class="failed_overlay"
                    :aria-label="retryLabel(item)"
                    @click="$emit('retry', item.id)"
                >
                    <AppIcon name="refresh" :size="18" />
                    <span v-if="item.error" class="failed_reason">{{ item.error }}</span>
                </button>
                <div
                    v-else-if="item.status === 'error'"
                    class="failed_overlay static"
                    :aria-label="item.error"
                >
                    <span v-if="item.error" class="failed_reason">{{ item.error }}</span>
                </div>
                <button
                    type="button"
                    class="remove"
                    :class="{ invalid: item.status === 'error' && !item.retryable }"
                    :aria-label="t('delete')"
                    @click="$emit('remove', item.id)"
                >
                    <AppIcon name="close" :size="11" />
                </button>
            </div>
            <FileCard
                v-else
                :name="item.name"
                :size="item.size"
                :status="item.status"
                :error="item.error"
                :link="item.link"
                :on-open="item.textContent ? () => openPreview(item) : null"
                :on-retry="item.status === 'error' && item.retryable
                    ? () => $emit('retry', item.id)
                    : null"
                :on-remove="() => $emit('remove', item.id)"
            />
        </template>
    </div>
</template>

<script setup>
import { AppIcon } from 'wash-ui'
import FileCard from '../base/FileCard.vue'
import { useTranslate } from '../../i18n/index.js'
import { useCodePreviewStore } from '../../stores/codePreview.js'
import { getExtension } from '../../utils/format.js'

defineProps({
    items: {
        type: Array,
        default: () => []
    }
})

defineEmits(['retry', 'remove'])

const t = useTranslate()
const Code = useCodePreviewStore()

/**
 * 在代码预览面板打开文本附件
 * @param {object} item 附件
 */
const openPreview = (item) => {
    Code.show({
        code: item.textContent,
        language: getExtension(item.name).toLowerCase() || 'text'
    })
}

const retryLabel = (item) =>
    t('uploadRetry', { message: item.error || t('uploadFileStatusFailed') })
</script>

<style scoped>
.draft_attachments {
    display: flex;
    align-items: flex-end;
    gap: 10px;
    padding: 12px 12px 0;
    overflow-x: auto;
    cursor: default;
}

.draft_image {
    position: relative;
    flex-shrink: 0;
    box-sizing: border-box;
    width: 64px;
    height: 64px;
    border-radius: 16px;
    border: 1px solid var(--dsw-alias-border-l2);
    overflow: hidden;
    background-color: var(--dsw-alias-bg-skeleton);

    img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    &:hover .remove {
        opacity: 1;
    }
}

.draft_image.failed {
    border-color: var(--dsw-alias-state-error-primary);
}

.uploading {
    position: absolute;
    inset: 0;
    background-color: rgba(0, 0, 0, 0.3);

    &::after {
        content: '';
        position: absolute;
        top: 50%;
        left: 50%;
        width: 16px;
        height: 16px;
        margin: -10px 0 0 -10px;
        border-radius: 50%;
        border: 2px solid rgba(255, 255, 255, 0.4);
        border-top-color: #fff;
        animation: vcd_spin 0.8s linear infinite;
    }
}

.failed_overlay {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: none;
    padding: 0 3px;
    cursor: pointer;
    color: var(--dsw-static-neutral-bluish-00);
    background-color: rgba(0, 0, 0, 0.48);
}

.failed_overlay.static {
    justify-content: flex-end;
    padding-bottom: 7px;
    cursor: default;
    background-color: rgba(0, 0, 0, 0.24);
}

.failed_reason {
    display: -webkit-box;
    overflow: hidden;
    max-width: 100%;
    margin-top: 2px;
    font-size: 11px;
    line-height: 14px;
    font-weight: 500;
    text-align: center;
    word-break: break-word;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
}

.remove {
    position: absolute;
    top: 4px;
    right: 4px;
    z-index: 1;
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

.remove.invalid {
    opacity: 1;
    color: var(--dsw-alias-label-primary-foreground);
    background-color: var(--dsw-alias-state-error-primary);
}

@media not all and (min-width: 768px) {
    .remove {
        opacity: 1;
    }
}
</style>
