<template>
    <a class="source_anchor" :href="source.url" target="_blank" rel="noreferrer">
        <div class="source_card" :class="className">
            <div class="source_meta">
                <SiteLogo :url="source.siteIcon" :size="18" />
                <span v-if="source.siteName" class="source_site">{{ source.siteName }}</span>
                <span v-if="source.siteName && date" class="source_divider" />
                <span v-if="date" class="source_date">{{ date }}</span>
            </div>
            <div class="source_title">{{ source.title }}</div>
            <div v-if="source.snippet" class="source_snippet">{{ source.snippet }}</div>
        </div>
    </a>
</template>

<script setup>
import { computed } from 'vue'
import SiteLogo from './SiteLogo.vue'
import { formatDate } from '../../utils/format.js'

const props = defineProps({
    source: {
        type: Object,
        required: true
    },
    className: {
        type: String,
        default: ''
    }
})

const date = computed(() => (props.source.publishedAt
    ? formatDate(props.source.publishedAt, '/') ?? props.source.publishedAt
    : ''))
</script>

<style scoped>
.source_anchor {
    display: block;
    text-decoration: none;
}

.source_card {
    display: flex;
    flex-direction: column;
    cursor: pointer;
}

.source_meta {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    line-height: 20px;
}

.source_site {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--dsw-alias-label-tertiary);
    font-size: 13px;
    line-height: 20px;
}

.source_divider {
    width: 1px;
    height: 12px;
    margin: 0 3px;
    background-color: var(--dsw-alias-border-l3);
}

.source_date {
    flex-shrink: 0;
    font-weight: 400;
    font-size: 13px;
    line-height: 20px;
    color: var(--dsw-alias-label-tertiary);
}

.source_title {
    display: -webkit-box;
    margin-top: 6px;
    overflow: hidden;
    font-size: 14px;
    line-height: 22px;
    font-weight: 500;
    color: var(--dsw-alias-label-primary);
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
}

.source_snippet {
    display: -webkit-box;
    margin-top: 6px;
    overflow: hidden;
    font-size: 13px;
    line-height: 20px;
    color: var(--dsw-alias-label-secondary);
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
}
</style>
