<template>
    <aside class="search_panel">
        <div class="search_header">
            <div class="search_title" role="heading">{{ t('searchResult') }}</div>
            <IconAction icon="close" :label="t('close')" size="sm" @click="Search.closeSearchPanel()" />
        </div>
        <div class="search_content">
            <SourceCard
                v-for="source in Search.state.sources"
                :key="source.url"
                :source="source"
                class="search_item"
            />
        </div>
    </aside>
</template>

<script setup>
import IconAction from '../base/IconAction.vue'
import SourceCard from './SourceCard.vue'
import { useTranslate } from '../../i18n/index.js'
import { useSearchPanelStore } from '../../stores/searchPanel.js'

const t = useTranslate()
const Search = useSearchPanelStore()
</script>

<style scoped>
.search_panel {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    box-sizing: border-box;
    width: calc(50vw - 4rem);
    max-width: 390px;
    height: 100%;
    border-left: 1px solid var(--dsw-alias-border-l2);
    color: var(--dsw-alias-label-primary);
    background: var(--dsw-alias-bg-base);
}

.search_header {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    box-sizing: border-box;
    height: 60px;
    padding: 0 14px 0 20px;
    border-bottom: 1px solid var(--dsw-alias-border-l2);
}

.search_title {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 14px;
    line-height: 22px;
    font-weight: 500;
}

.search_content {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 8px;
}

.search_item {
    margin-bottom: 6px;
    padding: 12px;
    border-radius: 12px;
    transition: background-color var(--ds-transition-duration) var(--ds-ease-in-out);

    &:hover {
        background: var(--dsw-alias-interactive-bg-hover);
    }
}

@media not all and (min-width: 768px) {
    .search_panel {
        position: fixed;
        inset: 0;
        z-index: 4;
        width: auto;
        max-width: none;
        border-left: none;
    }
}
</style>
