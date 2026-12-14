<template>
    <span class="site_group">
        <SiteLogo
            v-for="source in sources.slice(0, 4)"
            :key="source.url"
            :url="source.siteIcon"
            :size="16"
            class="site_thumbnail"
        />
    </span>
</template>

<script setup>
import SiteLogo from './SiteLogo.vue'

defineProps({
    sources: {
        type: Array,
        default: () => []
    }
})
</script>

<style scoped>
.site_group {
    display: inline-flex;
    margin-left: 6px;
    user-select: none;
}

.site_thumbnail {
    flex-shrink: 0;
    margin-left: -4px;
    transition: box-shadow 0.2s;
    box-shadow:
        0 0 0 1px var(--search-row-site-logo-color, var(--dsw-alias-bg-base)),
        0 0 0 1px var(--dsw-alias-bg-base);

    &:first-of-type {
        margin-left: 0;
    }
}
</style>
