<template>
    <div class="stats_view">
        <div class="stats_total">
            <span class="stats_total_label">{{ t('statsTotalTokens') }}</span>
            <strong class="stats_total_value">{{ formatTokens(total.totalTokens) }}</strong>
        </div>
        <div class="stats_grid">
            <div class="stats_item">
                <span class="stats_label">{{ t('statsPromptTokens') }}</span>
                <span class="stats_value">{{ formatTokens(total.promptTokens) }}</span>
            </div>
            <div class="stats_item">
                <span class="stats_label">{{ t('statsCompletionTokens') }}</span>
                <span class="stats_value">{{ formatTokens(total.completionTokens) }}</span>
            </div>
            <div class="stats_item">
                <span class="stats_label">{{ t('statsCacheHit') }}</span>
                <span class="stats_value">{{ cacheKnown ? formatTokens(total.cacheHitTokens) : t('statsNotReported') }}</span>
            </div>
            <div class="stats_item">
                <span class="stats_label">{{ t('statsCacheMiss') }}</span>
                <span class="stats_value">{{ cacheKnown ? formatTokens(total.cacheMissTokens) : t('statsNotReported') }}</span>
            </div>
        </div>
        <div class="stats_foot">
            <span>{{ t('statsHitRate') }} <strong>{{ cacheKnown && hitRate !== null ? `${hitRate}%` : '—' }}</strong></span>
            <span>
                {{ t('statsCost') }}
                <strong>{{ costKnown ? `${estimated ? '≈ ' : ''}${formatCost(cost)}` : t('statsNotReported') }}</strong>
            </span>
        </div>
        <div v-if="estimated || !cacheKnown || !costKnown" class="stats_note">
            {{ estimated ? t('statsEstimatedNote') : t('statsPartialNote') }}
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { useTranslate } from '../../i18n/index.js'
import {
    calculateCost,
    collectUsage,
    formatCost,
    formatTokens,
    usageHitRate
} from '../../utils/tokenStats.js'

const props = defineProps({
    /** 需要统计的会话列表 */
    sessions: {
        type: Array,
        default: () => []
    }
})

const t = useTranslate()
const total = computed(() => collectUsage(props.sessions))
const cacheKnown = computed(() => total.value.usageCount === 0 || total.value.cacheUnknownCount === 0)
const costKnown = computed(() => total.value.usageCount === 0 || total.value.costUnknownCount === 0)
const estimated = computed(() => total.value.estimatedCount > 0)
const hitRate = computed(() => usageHitRate(total.value))
const cost = computed(() => calculateCost(total.value))
</script>

<style scoped>
.stats_view {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.stats_total {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding: 2px 2px 0;
}

.stats_total_label {
    font-size: 13px;
    color: var(--dsw-alias-label-tertiary);
}

.stats_total_value {
    font-size: 26px;
    line-height: 32px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--dsw-alias-label-primary);
}

.stats_grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
}

.stats_item {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 10px 12px;
    border-radius: 14px;
    background: var(--dsw-alias-interactive-bg-hover);
}

.stats_label {
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
}

.stats_value {
    font-size: 16px;
    line-height: 24px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--dsw-alias-label-primary);
}

.stats_foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 0 2px;
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
}

.stats_foot strong {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--dsw-alias-label-secondary);
}

.stats_note {
    font-size: 11px;
    line-height: 16px;
    color: var(--dsw-alias-label-caption);
}

@media not all and (min-width: 768px) {
    .stats_grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}
</style>
