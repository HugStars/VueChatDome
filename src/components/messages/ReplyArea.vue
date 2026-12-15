<template>
    <div v-if="hasContent" class="reply_area">
        <button
            v-if="title"
            type="button"
            class="reply_title"
            :aria-expanded="open"
            @click="open = !open"
        >
            <span class="title_icon" :class="{ stopped: stopped }">
                <AppIcon name="activity" :size="16" />
            </span>
            <span class="title_text" :class="{ shimmer: titleActive }">{{ title }}</span>
            <AppIcon
                :name="open ? 'chevron-down' : 'chevron'"
                :size="14"
                class="title_chevron"
            />
        </button>
        <div
            v-if="open || !title"
            ref="stepsRef"
            class="reply_steps"
            @scroll.passive="onStepsScroll"
        >
            <template v-for="(step, index) in steps" :key="step.key ?? `${step.type}-${index}`">
                <div
                    v-if="step.type === 'thinking'"
                    class="content_item ds-think-content"
                    :class="{ last_item: index === steps.length - 1 }"
                >
                    <span class="dot">
                        <span
                            class="dot_inner"
                            :class="{ inactive: step.status !== 'wip' }"
                        />
                    </span>
                    <MarkdownRenderer
                        :content="step.text"
                        :loading="step.status === 'wip'"
                        disable-link
                        class="think_content"
                    />
                </div>

                <div
                    v-else-if="step.type === 'text'"
                    class="content_item ds-think-content"
                    :class="{ last_item: index === steps.length - 1 }"
                >
                    <span class="dot">
                        <span class="dot_inner inactive" />
                    </span>
                    <MarkdownRenderer
                        :content="step.markdown"
                        :loading="streaming && index === steps.length - 1"
                        class="think_content"
                    />
                </div>

                <div
                    v-else-if="step.type === 'search'"
                    class="reply_row"
                    :class="{
                        with_line: index !== steps.length - 1,
                        clickable: searchClickable(step),
                        active: Search.state.entry === searchEntry(step)
                    }"
                    @click="searchClickable(step) && toggleSearch(step)"
                >
                    <span class="row_icon">
                        <AppIcon :name="step.status === 'failed' ? 'search' : 'search'" :size="14" />
                    </span>
                    <template v-if="step.status === 'wip'">
                        <template v-if="step.queries.length > 0">
                            <span class="prefix">{{ t('toolSearchIntro') }}</span>
                            <span :key="queryTick" class="query">{{ currentQuery(step) }}</span>
                        </template>
                        <span v-else>{{ t('messageSearching') }}</span>
                    </template>
                    <span v-else-if="step.status === 'failed'">{{ t('toolSearchFail') }}</span>
                    <template v-else-if="step.results.length > 0">
                        <span class="summary">{{ searchSummary(step) }}</span>
                        <SiteThumbnails :sources="step.results" />
                    </template>
                    <span v-else>{{ t('messageSearchNoResult') }}</span>
                </div>

                <div
                    v-else-if="step.type === 'open'"
                    class="tool_row"
                    :class="{ with_line: index !== steps.length - 1 }"
                >
                    <span class="row_icon tool_icon"><AppIcon name="globe" :size="14" /></span>
                    <div class="tool_body">
                        <template v-if="step.pages.every((page) => page.status === 'failed')">
                            {{ t('toolOpenFail') }}
                        </template>
                        <template v-else>
                            <span class="intro">{{ openIntro(step) }}</span>
                            <PageLink
                                v-for="page in step.pages.slice(0, 5)"
                                :key="page.id"
                                :page="page"
                                :failed-tip="t('toolOpenFailTooltip')"
                            />
                            <span
                                v-if="step.pages.length > 5"
                                class="chip"
                                @click="showAllPages(step)"
                            >{{ t('toolOpenViewAll') }}</span>
                        </template>
                    </div>
                </div>

                <div
                    v-else-if="step.type === 'find'"
                    class="tool_row"
                    :class="{ with_line: index !== steps.length - 1 }"
                >
                    <span class="row_icon tool_icon"><AppIcon name="search" :size="14" /></span>
                    <div class="tool_body">
                        <template v-if="step.patterns.every((item) => item.status === 'failed')">
                            {{ t('toolFindFail') }}
                        </template>
                        <template v-else>
                            <span class="intro">{{ t('toolFindIntro') }}</span>
                            <AppTooltip
                                v-for="item in step.patterns"
                                :key="item.id"
                                :content="item.status === 'failed' ? t('toolFindFailTooltip') : ''"
                                :delay="TOOLTIP_DELAY"
                                placement="top"
                                align="center"
                            >
                                <span
                                    class="chip"
                                    :class="{ chip_failed: item.status === 'failed' }"
                                >
                                    <span v-if="item.status !== 'wip'" class="chip_icon">
                                        <AppIcon
                                            :name="item.status === 'failed' ? 'close' : 'check'"
                                            :size="12"
                                        />
                                    </span>
                                    <span class="chip_text">{{ item.pattern }}</span>
                                </span>
                            </AppTooltip>
                        </template>
                    </div>
                </div>

                <div
                    v-else-if="step.type === 'read_link'"
                    class="tool_row"
                    :class="{ with_line: index !== steps.length - 1 }"
                >
                    <span class="row_icon tool_icon"><AppIcon name="link" :size="14" /></span>
                    <div class="tool_body">
                        <span class="intro shimmer">{{ t('readingLink') }}</span>
                        <PageLink v-for="link in step.links" :key="link.id" :page="link" />
                    </div>
                </div>
            </template>
        </div>
    </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { AppIcon, AppTooltip } from 'wash-ui'
import MarkdownRenderer from '../markdown/MarkdownRenderer.vue'
import PageLink from './PageLink.vue'
import SiteThumbnails from '../search/SiteThumbnails.vue'
import { useTranslate } from '../../i18n/index.js'
import { useSearchPanelStore } from '../../stores/searchPanel.js'
import { TOOLTIP_DELAY } from '../../constants/tooltip.js'

const props = defineProps({
    message: {
        type: Object,
        required: true
    },
    version: {
        type: Object,
        required: true
    },
    streaming: Boolean,
    hasResponse: Boolean
})

const t = useTranslate()
const Search = useSearchPanelStore()
const queryTick = ref(0)

const steps = computed(() => props.version.steps ?? [])
const open = computed({
    get: () => !props.version.thinkingCollapsed,
    set: (value) => {
        props.version.thinkingCollapsed = !value
    }
})

// section 思考区滚动：默认跟随底部，用户手动上滚后交出滚动权
const stepsRef = ref(null)
const stickToBottom = ref(true)
const STICK_THRESHOLD = 24

const onStepsScroll = () => {
    const el = stepsRef.value
    if (!el) {
        return
    }
    stickToBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight < STICK_THRESHOLD
}

const scrollStepsToBottom = async () => {
    if (!stickToBottom.value) {
        return
    }
    await nextTick()
    const el = stepsRef.value
    if (el) {
        el.scrollTop = el.scrollHeight
    }
}

const stepsLength = computed(() => steps.value.reduce(
    (total, step) => total + (step.text?.length ?? 0) + (step.markdown?.length ?? 0),
    0
))

watch(stepsLength, scrollStepsToBottom)
watch(open, (value) => {
    if (value) {
        scrollStepsToBottom()
    }
})
onMounted(scrollStepsToBottom)
const thinking = computed(
    () => Boolean(props.message.thinking)
        || steps.value.some((step) => step.type === 'thinking')
)
const hasContent = computed(
    () => steps.value.length > 0 || (props.message.thinking && props.streaming)
)
const titleActive = computed(() => props.streaming && !props.hasResponse)
const stopped = computed(() => !props.streaming && !props.hasResponse)
const title = computed(() => {
    if (!thinking.value) {
        return null
    }
    const step = steps.value.find((item) => item.type === 'thinking')
    if (props.streaming) {
        if (step?.status === 'wip' && !props.hasResponse) {
            const searching = steps.value.some(
                (item) => item.type === 'search' && item.status === 'wip'
            )
            return searching ? t('deepSearchSearching') : t('messageThinking')
        }
        return t('messageThinkDuration', { count: props.version.elapsedSeconds ?? 1 })
    }
    if (!props.hasResponse) {
        return t('messageThinkStopped')
    }
    return t('messageThinkDuration', { count: props.version.elapsedSeconds ?? 1 })
})

if (props.streaming) {
    const timer = setInterval(() => {
        queryTick.value += 1
    }, 2000)
    onBeforeUnmount(() => clearInterval(timer))
    watch(
        () => props.streaming,
        (value) => {
            if (!value) {
                clearInterval(timer)
            }
        }
    )
}

const currentQuery = (step) => step.queries[queryTick.value % Math.max(1, step.queries.length)]

const isDeepSearchKind = (kind) => kind === 'deep_search' || kind === 'deep_image_search'

const searchClickable = (step) => step.status !== 'wip' && step.results.length > 0
const searchEntry = (step) => `${props.message.id}-search-${step.key}`
const toggleSearch = (step) => Search.toggleSearchPanel(searchEntry(step), step.results)
const searchSummary = (step) => {
    const count = step.results.length
    if (isDeepSearchKind(step.kind)) {
        return t(count === 1 ? 'toolSearch1Result' : 'toolSearchResults', { count })
    }
    return t(count === 1 ? 'messageSearchResult' : 'messageSearchResults', { count })
}

const openIntro = (step) =>
    t(step.pages.length === 1 ? 'toolOpenOneIntro' : 'toolOpensIntro', { count: step.pages.length })

const showAllPages = (step) => {
    const urls = new Set(step.pages.map((page) => page.url))
    const sources = (props.version.sources ?? []).filter((source) => urls.has(source.url))
    Search.toggleSearchPanel(`open-${step.pages[0]?.id}`, sources)
}
</script>

<style scoped>
.reply_area {
    margin-bottom: 10px;
}

.reply_title {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    width: 100%;
    height: 34px;
    margin-bottom: 2px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--dsw-alias-label-secondary);
    font: inherit;
    text-align: left;
    cursor: pointer;
    user-select: none;
    transition: color 0.2s;

    &:hover {
        color: var(--dsw-alias-label-primary);
    }

    &:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: 2px;
        border-radius: 6px;
    }
}

.title_icon {
    display: flex;
    margin-right: 6px;
    color: var(--dsw-alias-brand-primary);
}

.title_icon.stopped {
    color: var(--dsw-alias-label-tertiary);
}

.title_text {
    margin-right: 6px;
    font: var(--dsw-font-markdown-base);
}

.shimmer {
    color: transparent;
    background: linear-gradient(
            90deg,
            var(--dsw-alias-label-secondary) 0%,
            var(--dsw-alias-label-secondary) 40%,
            var(--dsw-alias-label-caption) 50%,
            var(--dsw-alias-label-secondary) 60%,
            var(--dsw-alias-label-secondary) 100%
        )
        0 0 / 300% 100%;
    background-clip: text;
    animation: vcd_shimmer 2s ease-out infinite;
}

.title_chevron {
    transition: rotate 0.2s var(--wa_ease_out);
}

.reply_steps {
    max-height: var(--thinking-max-height, 480px);
    overflow-y: auto;
    overscroll-behavior: contain;
    animation: vcd_fade_in 0.2s var(--wa_ease_out);
}

.with_line,
.content_item {
    &::after {
        content: '';
        position: absolute;
        left: 7.5px;
        top: 31px;
        width: 1px;
        height: calc(100% - 24px);
        background-color: var(--dsw-alias-label-dimmed);
    }
}

.content_item {
    position: relative;
    padding: 5px 0 5px 22px;

    &.last_item {
        padding-bottom: 0;

        &::after {
            height: calc(100% - 32px);
        }
    }
}

.dot {
    position: absolute;
    top: 9px;
    left: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
}

.dot_inner {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--dsw-alias-brand-primary);
    animation: vcd_pulse 1.5s linear infinite;

    &.inactive {
        animation: none;
        background-color: var(--dsw-alias-label-tertiary);
    }
}

.row_icon {
    display: flex;
    flex-shrink: 0;
    margin-right: 6px;
    padding: 1px;
}

.reply_row {
    position: relative;
    display: flex;
    align-items: center;
    max-width: 100%;
    height: 34px;
    color: var(--dsw-alias-label-secondary);
    font: var(--dsw-font-markdown-small);

    &.clickable {
        width: fit-content;
        cursor: pointer;
    }

    &.clickable::before,
    &.active::before {
        content: '';
        position: absolute;
        z-index: -1;
        left: -10px;
        width: calc(100% + 20px);
        height: calc(100% - 6px);
        border-radius: 100px;
        opacity: 0;
        transition:
            opacity 0.2s,
            background-color 0.2s;
    }

    &.clickable::before {
        background-color: var(--dsw-alias-interactive-bg-hover);
    }

    &.clickable:hover::before {
        opacity: 1;
    }

    &.active::before {
        background-color: var(--dsw-alias-interactive-bg-active);
        opacity: 1;
    }

    &.clickable:hover,
    &.active {
        --search-row-site-logo-color: var(--dsw-alias-interactive-bg-hover);
    }
}

.prefix,
.summary {
    flex-shrink: 0;
    font-variant: tabular-nums;
}

.query {
    margin-left: 6px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    animation: vcd_fade_in 0.3s ease-in;
}

.tool_row {
    position: relative;
    display: flex;
    max-width: 100%;
    padding: 5px 0;
    color: var(--dsw-alias-label-secondary);
    font: var(--dsw-font-markdown-small);
}

.tool_icon {
    margin-top: 4px;
}

.tool_body {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    row-gap: 6px;
    width: calc(100% - 30px);
    overflow: hidden;
}

.intro {
    display: inline-block;
    margin-right: 6px;
    font-variant: tabular-nums;
}

.chip {
    display: inline-flex;
    align-items: center;
    box-sizing: border-box;
    min-width: 0;
    max-width: 540px;
    height: 20px;
    margin-right: 4px;
    padding: 0 5px;
    border-radius: 6px;
    font: var(--dsw-font-xs-13);
    line-height: 20px;
    color: var(--dsw-alias-label-secondary);
    background: var(--dsw-alias-markdown-tag);
    cursor: pointer;
    transition: background-color 0.2s;

    &:hover {
        background: var(--dsw-alias-interactive-bg-hover);
    }
}

.chip_failed {
    color: var(--dsw-alias-label-caption);
    cursor: not-allowed;
}

.chip_icon {
    display: flex;
    margin-right: 2px;
}

.chip_text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

:deep(.think_content .ds-markdown) {
    font: var(--dsw-font-markdown-small);
    color: var(--dsw-alias-label-secondary);
}

@media (prefers-reduced-motion: reduce) {
    .shimmer {
        animation: none;
        color: var(--dsw-alias-label-secondary);
        background: none;
    }

    .dot_inner {
        animation: none;
    }
}
</style>
