<template>
    <div class="assistant_message">
        <ReplyArea
            v-if="!refused"
            :message="message"
            :version="version"
            :streaming="streaming"
            :has-response="Boolean(version.markdown)"
        />

        <MarkdownRenderer
            v-if="version.markdown"
            class="assistant_content"
            :content="version.markdown"
            :loading="streaming"
            :sources="version.sources"
        />

        <div v-if="waiting" class="waiting_dots" role="status">
            <span v-for="index in 3" :key="index" class="waiting_dot" />
        </div>

        <div v-if="notice" class="message_notice">
            <AppIcon name="info" :size="16" />
            <span>
                {{ noticeText }}
                <button
                    v-if="notice.action === 'apiKey'"
                    type="button"
                    class="notice_action"
                    @click="goSettings"
                >{{ t('changeApiKey') }}</button>
                <a
                    v-if="notice.action === 'topUp'"
                    class="notice_action"
                    :href="TOP_UP_URL"
                    target="_blank"
                    rel="noreferrer"
                >{{ t('topUp') }}</a>
            </span>
        </div>

        <div
            v-if="!streaming && version.sources?.length"
            class="search_summary"
            :class="{ active: Search.state.entry === summaryEntry }"
            @click="toggleSummary"
        >
            <SiteThumbnails :sources="version.sources" />
            <span>{{ summaryText }}</span>
        </div>

        <div v-if="!streaming" class="assistant_bottom">
            <BranchSwitcher :versions="versions" :disabled="busy" @select="selectVersion" />
            <div class="assistant_actions" :class="{ always_show: isLast }">
                <CopyButton v-if="copyText" :text="copyText" />
                <ReadAloudButton
                    v-if="copyText && !refused"
                    :message-id="message.id"
                    :text="copyText"
                />
                <IconAction
                    icon="refresh"
                    :label="t('regenerate')"
                    :disabled="busy || refused"
                    placement="bottom"
                    @click="regenerate"
                />
            </div>
            <AppButton
                v-if="showContinue"
                class="continue_button"
                variant="line"
                size="sm"
                :disabled="busy"
                @click="continueReply"
            >{{ t('continueGenerating') }}</AppButton>
            <span v-if="usage" class="assistant_usage">
                <AppTooltip
                    :content="usageDetail"
                    :delay="TOOLTIP_DELAY"
                    placement="top"
                    align="end"
                >
                    <span>{{ usageSummary }}</span>
                </AppTooltip>
            </span>
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { AppButton, AppIcon, AppTooltip } from 'wash-ui'
import { useRouter } from 'vue-router'
import ReplyArea from './ReplyArea.vue'
import BranchSwitcher from './BranchSwitcher.vue'
import CopyButton from '../base/CopyButton.vue'
import IconAction from '../base/IconAction.vue'
import ReadAloudButton from './ReadAloudButton.vue'
import MarkdownRenderer from '../markdown/MarkdownRenderer.vue'
import SiteThumbnails from '../search/SiteThumbnails.vue'
import { useTranslate } from '../../i18n/index.js'
import { useChatStore, getMessageVersion, getMessageVersions } from '../../stores/chat.js'
import { useSearchPanelStore } from '../../stores/searchPanel.js'
import { TOOLTIP_DELAY } from '../../constants/tooltip.js'
import {
    formatTokens,
    usageHitRate
} from '../../utils/tokenStats.js'

const props = defineProps({
    sessionId: {
        type: String,
        required: true
    },
    message: {
        type: Object,
        required: true
    },
    isLast: Boolean,
    streaming: Boolean,
    busy: Boolean
})

const TOP_UP_URL = 'https://platform.deepseek.com/top_up'

const t = useTranslate()
const Chat = useChatStore()
const Search = useSearchPanelStore()
const router = useRouter()

const version = computed(() => getMessageVersion(props.message) ?? {})
const versions = computed(() => getMessageVersions(props.message))
const refused = computed(() => props.message.stopReason === 'refusal')
const notice = computed(() => version.value.notice ?? null)
const noticeText = computed(() => {
    if (!notice.value) {
        return ''
    }
    const base = t(notice.value.key)
    return notice.value.detail ? `${base}：${notice.value.detail}` : base
})
const copyText = computed(() => version.value.markdown ?? '')
const usage = computed(() => version.value.usage ?? null)
const usageSummary = computed(() => {
    if (!usage.value) {
        return ''
    }
    const tokens = formatTokens(usage.value.totalTokens)
    const rate = usageHitRate(usage.value)
    return rate === null
        ? t('usageSummaryNoCache', { tokens })
        : t('usageSummary', { tokens, rate })
})
const usageDetail = computed(() => {
    const value = usage.value
    if (!value) {
        return ''
    }
    const params = {
        prompt: formatTokens(value.promptTokens),
        completion: formatTokens(value.completionTokens)
    }
    if (value.cacheReported === false) {
        return t('usageDetailNoCache', params)
    }
    return t('usageDetail', {
        ...params,
        hit: formatTokens(value.cacheHitTokens),
        miss: formatTokens(value.cacheMissTokens)
    })
})
const waiting = computed(() =>
    props.streaming
    && (version.value.steps?.length ?? 0) === 0
    && !version.value.markdown
    && !props.message.thinking)
const summaryEntry = computed(() => `${props.message.id}-summary`)
const summaryText = computed(() => {
    const count = version.value.sources?.length ?? 0
    return t(count === 1 ? 'messageSearchSummary' : 'messageSearchSummaries', { count })
})
const showContinue = computed(() =>
    props.isLast
    && !props.streaming
    && props.message.status !== 'error'
    && !refused.value
    && Boolean(version.value.markdown || version.value.thinking)
    && (props.message.status === 'stopped' || version.value.finishReason === 'length'))

const selectVersion = (versionId) => {
    Chat.selectMessageVersion(props.sessionId, props.message.id, versionId)
}

const regenerate = () => {
    Chat.regenerateReply(props.sessionId, props.message.id)
}

const continueReply = () => {
    Chat.continueReply(props.sessionId, props.message.id)
}

const goSettings = () => {
    router.push({ name: 'settings' })
}

const toggleSummary = () => {
    if (version.value.sources?.length) {
        Search.toggleSearchPanel(summaryEntry.value, version.value.sources)
    }
}
</script>

<style scoped>
.assistant_message {
    position: relative;
    padding-bottom: 10px;

    &:hover .assistant_actions,
    &:focus-within .assistant_actions {
        opacity: 1;
    }
}

.assistant_content {
    padding-bottom: 6px;
}

.waiting_dots {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 34px;
}

.waiting_dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background-color: var(--dsw-alias-label-dimmed);
    animation: vcd_dot 0.9s linear infinite;
}

.waiting_dot:nth-child(2) {
    animation-delay: 0.1s;
}

.waiting_dot:nth-child(3) {
    animation-delay: 0.2s;
}

.message_notice {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    margin-top: 8px;
    font-size: 14px;
    line-height: 22px;
    color: var(--dsw-alias-state-error-primary);

    & > svg {
        flex-shrink: 0;
        margin-top: 4px;
    }

    & > span {
        min-width: 0;
        overflow-wrap: anywhere;
        white-space: pre-wrap;
    }
}

.notice_action {
    padding: 0;
    border: none;
    background: none;
    font: inherit;
    color: var(--dsw-alias-brand-text);
    text-decoration: none;
    cursor: pointer;

    &:hover {
        text-decoration: underline;
    }
}

.assistant_bottom {
    position: relative;
    left: -6px;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    padding-top: 12px;
    padding-bottom: 4px;
}

.assistant_actions {
    display: flex;
    align-items: center;
    gap: 10px;
    opacity: 0;
    transition: opacity var(--ds-transition-duration) var(--ds-ease-in-out);

    &:focus-within {
        opacity: 1;
    }
}

.always_show {
    opacity: 1;
}

.continue_button {
    margin-left: 10px;
}

.assistant_usage {
    margin-left: auto;
    padding: 0 2px;
    color: var(--dsw-alias-label-tertiary);
    font-size: 12px;
    line-height: 18px;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    cursor: default;
    user-select: none;
}

.search_summary {
    display: flex;
    align-items: center;
    width: fit-content;
    margin-top: 16px;
    padding: 4px 10px 4px 4px;
    border-radius: 100px;
    border: 1px solid var(--dsw-alias-border-l2);
    background-color: var(--dsw-alias-bg-base);
    color: var(--dsw-alias-label-primary);
    font: var(--dsw-font-markdown-small);
    cursor: pointer;
    user-select: none;
    transition: background-color 0.3s;

    & > span:last-child {
        margin-left: 6px;
    }

    &:hover,
    &.active {
        background-color: var(--dsw-alias-interactive-bg-hover);
        --search-row-site-logo-color: var(--dsw-alias-interactive-bg-hover);
    }
}

@media (hover: none) {
    .assistant_actions {
        opacity: 1;
    }
}

@media (prefers-reduced-motion: reduce) {
    .waiting_dot {
        animation: none;
        opacity: 0.6;
    }
}
</style>
