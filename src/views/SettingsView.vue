<template>
    <div ref="pageRef" class="settings_page">
        <header class="settings_topbar">
            <IconAction
                icon="chevron-left"
                :label="view === 'main' ? t('settingsBack') : t('settingsBackButton')"
                size="lg"
                :icon-size="20"
                @click="goBack"
            />
            <div class="settings_title">{{ title }}</div>
            <div class="settings_top_action">
                <IconAction
                    :icon="theme === 'dark' ? 'sun' : 'moon'"
                    :label="t('settingsToggleTheme')"
                    size="lg"
                    :icon-size="20"
                    @click="toggleQuickTheme"
                />
            </div>
        </header>

        <main class="settings_main">
            <Transition
                name="settings_view"
                mode="out-in"
                @before-enter="queuePageScroll"
                @enter="restorePageScroll"
            >
                <div v-if="view === 'main'" key="main" class="settings_view_main">
                    <section class="settings_group">
                        <div class="settings_group_label">{{ t('settingsGroupConnection') }}</div>
                        <div class="settings_group_card">
                            <SettingsRow
                                icon="key"
                                :label="t('settingsApi')"
                                :value="apiLabel"
                                @click="router.push({ name: 'settings-api' })"
                            />
                            <SettingsRow
                                icon="link"
                                :label="t('settingsProxy')"
                                :value="proxyLabel"
                                :chevron="false"
                                @click="openDialog('proxy')"
                            />
                        </div>
                    </section>

                    <section class="settings_group">
                        <div class="settings_group_label">{{ t('settingsGroupApp') }}</div>
                        <div class="settings_group_card">
                            <SettingsRow
                                icon="globe"
                                :label="t('settingsLanguage')"
                                :value="localeLabel"
                                :chevron="false"
                                @click="openDialog('language')"
                            />
                            <SettingsRow
                                icon="sun"
                                :label="t('settingsAppearance')"
                                :value="themeLabel"
                                :chevron="false"
                                @click="openDialog('appearance')"
                            />
                            <SettingsRow
                                icon="type"
                                :label="t('settingsFontSize')"
                                :value="fontLabel"
                                @click="router.push({ name: 'settings-font' })"
                            />
                            <SettingsRow
                                icon="code"
                                :label="t('settingsCodeBlockHeight')"
                                :value="codeBlockHeightLabel"
                                :chevron="false"
                                @click="openDialog('codeBlock')"
                            />
                            <SettingsRow
                                icon="activity"
                                :label="t('settingsThinkingHeight')"
                                :value="thinkingHeightLabel"
                                :chevron="false"
                                @click="openDialog('thinking')"
                            />
                            <SettingsRow
                                icon="star"
                                :label="t('settingsPersonalization')"
                                :value="accentLabel"
                                :chevron="false"
                                @click="openDialog('personalization')"
                            />
                        </div>
                    </section>

                    <section class="settings_group">
                        <div class="settings_group_label">{{ t('settingsGroupData') }}</div>
                        <div class="settings_group_card">
                            <SettingsRow
                                icon="database"
                                :label="t('settingsDataManagement')"
                                @click="router.push({ name: 'settings-data' })"
                            />
                        </div>
                    </section>

                    <section class="settings_group">
                        <div class="settings_group_label">{{ t('settingsGroupVoice') }}</div>
                        <div class="settings_group_card">
                            <SettingsRow
                                icon="volume"
                                :label="t('settingsTtsVoice')"
                                :value="voiceLabel"
                                :chevron="false"
                                @click="openDialog('voice')"
                            />
                        </div>
                    </section>

                    <section class="settings_group">
                        <div class="settings_group_label">{{ t('settingsGroupAbout') }}</div>
                        <div class="settings_group_card">
                            <SettingsRow
                                icon="info"
                                :label="t('settingsCheckUpdate')"
                                :value="APP_VERSION"
                                :chevron="false"
                                @click="openDialog('update')"
                            />
                        </div>
                    </section>

                    <div class="settings_footer">
                        <a
                            class="settings_footer_link"
                            href="https://hugstars.top"
                            target="_blank"
                            rel="noopener noreferrer"
                        >✨ By HugStars.</a>
                        <span v-if="Visits.state.count !== null">
                            {{ t('settingsVisitCount', { count: visitLabel }) }}
                        </span>
                        <span v-else>
                            {{ Visits.state.failed ? t('settingsVisitUnavailable') : t('settingsVisitLoading') }}
                        </span>
                        <span v-if="deployTimeLabel">
                            {{ t('settingsDeployTime', { time: deployTimeLabel }) }}
                        </span>
                        <span class="settings_footer_disclaimer">
                            {{ t('settingsAiDisclaimer') }}
                        </span>
                    </div>
                </div>

                <div v-else-if="view === 'font'" key="font" class="settings_view_sub">
                    <div class="font_preview_card">
                        <div class="font_preview_user">{{ t('settingsFontPreviewUser') }}</div>
                        <p class="font_preview_text">{{ t('settingsFontPreviewText') }}</p>
                        <p class="font_preview_text">{{ t('settingsFontPreviewHint') }}</p>
                    </div>

                    <div class="font_controls_card">
                        <div class="font_switch_row">
                            <span class="font_switch_label">{{ t('settingsFollowSystem') }}</span>
                            <AppSwitch
                                :model-value="Settings.state.fontFollowSystem"
                                :label="t('settingsFollowSystem')"
                                hide-label
                                @update:model-value="Settings.setFontFollowSystem"
                            />
                        </div>
                        <div class="font_slider_block">
                            <div class="font_slider_legend">
                                <span>A</span>
                                <span>{{ fontLabel }}</span>
                                <span>A</span>
                            </div>
                            <AppSlider
                                v-model="fontSize"
                                :min="0"
                                :max="4"
                                :step="1"
                                size="md"
                                value-display="none"
                                :disabled="Settings.state.fontFollowSystem"
                                :aria-label="t('settingsFontSize')"
                            />
                            <div class="font_slider_ticks" aria-hidden="true">
                                <span v-for="index in 5" :key="index" />
                            </div>
                        </div>
                        <p class="font_controls_hint">{{ t('settingsFontSizeHint') }}</p>
                    </div>
                </div>

                <div v-else-if="view === 'data'" key="data" class="settings_view_sub">
                    <div class="data_summary_card">
                        <div class="data_summary_head">
                            <div class="data_summary_title">{{ t('settingsStorageTitle') }}</div>
                            <div class="data_summary_desc">{{ t('settingsStorageDescription') }}</div>
                        </div>
                        <div class="data_summary_stats">
                            <div><strong>{{ usage.sessions }}</strong><span>{{ t('settingsStorageSessions') }}</span></div>
                            <div><strong>{{ usage.messages }}</strong><span>{{ t('settingsStorageMessages') }}</span></div>
                            <div><strong>{{ usage.files }}</strong><span>{{ t('settingsStorageFiles') }}</span></div>
                        </div>
                        <AppProgress :value="usagePercent" :max="100" tone="accent" size="sm" />
                        <div class="data_summary_hint">
                            {{ t('settingsStorageHint', {
                                percent: Math.round(usagePercent),
                                used: formatSize(usage.usedBytes),
                                total: formatStorageTotal(quotaBytes)
                            }) }}
                        </div>
                    </div>

                    <SettingsDataSection />
                </div>

                <div v-else-if="view === 'api'" key="api" class="settings_view_sub">
                    <section class="api_page_card">
                        <header class="api_page_head api_page_head_row">
                            <div class="api_page_head_text">
                                <div class="api_page_title">{{ t('settingsApiSavedList') }}</div>
                                <div class="api_page_desc">{{ t('settingsApiSavedDescription') }}</div>
                            </div>
                            <IconAction
                                icon="plus"
                                :label="t('settingsApiNew')"
                                size="md"
                                :icon-size="18"
                                @click="startNewApiConnection"
                            />
                        </header>
                        <div v-if="apiConnections.length === 0" class="api_empty">
                            {{ t('settingsApiEmpty') }}
                        </div>
                        <div v-else class="api_connections api_connections_page">
                            <div
                                v-for="connection in apiConnections"
                                :key="connection.id"
                                class="api_connection"
                                :class="{
                                    active: connection.id === Settings.state.api.activeId,
                                    editing: connection.id === editingApiId
                                }"
                            >
                                <button
                                    type="button"
                                    class="api_connection_main"
                                    @click="activateApiConnection(connection)"
                                >
                                    <span class="api_connection_name">
                                        {{ API_PROVIDERS[connection.provider]?.name }} · {{ connection.model }}
                                    </span>
                                    <span class="api_connection_key">{{ maskKey(connection.key) }}</span>
                                </button>
                                <div class="api_connection_actions">
                                    <IconAction
                                        icon="edit"
                                        :label="t('edit')"
                                        size="sm"
                                        :icon-size="14"
                                        @click="editApiConnection(connection)"
                                    />
                                    <IconAction
                                        icon="trash"
                                        :label="t('delete')"
                                        size="sm"
                                        :icon-size="14"
                                        @click="removeApiConnection(connection)"
                                    />
                                </div>
                            </div>
                        </div>
                        <div v-if="activeApiBase" class="dialog_hint api_page_hint">
                            {{ t('settingsApiHint', { base: activeApiBase }) }}
                        </div>
                    </section>
                </div>
            </Transition>
        </main>

        <AppDialog
            :open="dialog !== null"
            :title="dialogTitle"
            :width="isMobile ? undefined : (dialog === 'terms' ? 520 : 400)"
            @update:open="onDialogUpdate"
            @close="closeDialog"
        >
            <template v-if="dialog === 'appearance'">
                <AppRadioGroup
                    v-model="appearanceValue"
                    class="settings_radio_group"
                    direction="vertical"
                    :options="appearanceOptions"
                    :aria-label="t('settingsAppearance')"
                />
            </template>

            <template v-else-if="dialog === 'language'">
                <AppRadioGroup
                    v-model="languageValue"
                    class="settings_radio_group"
                    direction="vertical"
                    :options="languageOptions"
                    :aria-label="t('settingsLanguage')"
                />
            </template>

            <template v-else-if="dialog === 'voice'">
                <AppSelect
                    v-model="voiceValue"
                    :label="t('settingsTtsVoice')"
                    :options="voiceOptions"
                    :placeholder="t('settingsTtsVoiceUnavailable')"
                    :empty-text="t('settingsTtsVoiceUnavailable')"
                    :disabled="voiceOptions.length === 0"
                    size="md"
                    :aria-label="t('settingsTtsVoice')"
                />
                <p class="voice_hint">{{ t('settingsTtsVoiceHint') }}</p>
                <div class="voice_tuning">
                    <div class="voice_tuning_row">
                        <div class="voice_tuning_head">
                            <span>{{ t('settingsTtsRate') }}</span>
                            <span class="voice_tuning_value">{{ ttsRateLabel }}</span>
                        </div>
                        <AppSlider
                            v-model="ttsRate"
                            class="voice_slider"
                            :min="0.5"
                            :max="3"
                            :step="0.1"
                            size="md"
                            value-display="none"
                            :aria-label="t('settingsTtsRate')"
                        />
                    </div>
                    <div class="voice_tuning_row">
                        <div class="voice_tuning_head">
                            <span>{{ t('settingsTtsPitch') }}</span>
                            <span class="voice_tuning_value">{{ ttsPitchLabel }}</span>
                        </div>
                        <AppSlider
                            v-model="ttsPitch"
                            class="voice_slider"
                            :min="0.5"
                            :max="1.5"
                            :step="0.1"
                            size="md"
                            value-display="none"
                            :aria-label="t('settingsTtsPitch')"
                        />
                    </div>
                    <div class="voice_tuning_row">
                        <div class="voice_tuning_head">
                            <span>{{ t('settingsTtsVolume') }}</span>
                            <span class="voice_tuning_value">{{ ttsVolumeLabel }}</span>
                        </div>
                        <AppSlider
                            v-model="ttsVolume"
                            class="voice_slider"
                            :min="0"
                            :max="1"
                            :step="0.1"
                            size="md"
                            value-display="none"
                            :aria-label="t('settingsTtsVolume')"
                        />
                    </div>
                </div>
                <div class="voice_preview">
                    <AppButton variant="line" size="sm" @click="resetTtsSettings">
                        {{ t('settingsTtsReset') }}
                    </AppButton>
                    <AppButton variant="line" size="sm" @click="previewTtsVoice">
                        <AppIcon :name="voicePreviewing ? 'pause' : 'play'" :size="15" />
                        {{ t(voicePreviewing ? 'settingsTtsPreviewStop' : 'settingsTtsPreview') }}
                    </AppButton>
                </div>
            </template>

            <template v-else-if="dialog === 'personalization'">
                <p class="dialog_hint">{{ t('settingsPersonalizationHint') }}</p>
                <div class="accent_options" role="radiogroup" :aria-label="t('settingsPersonalization')">
                    <button
                        v-for="item in accentOptions"
                        :key="item.value"
                        type="button"
                        role="radio"
                        :aria-checked="Settings.state.accent === item.value"
                        class="accent_option"
                        :class="{ active: Settings.state.accent === item.value }"
                        @click="selectAccent(item.value)"
                    >
                        <span class="accent_swatch" :style="{ background: item.color }">
                            <AppIcon v-if="Settings.state.accent === item.value" name="check" :size="15" />
                        </span>
                        <span>{{ t(item.label) }}</span>
                    </button>
                </div>
            </template>

            <template v-else-if="dialog === 'codeBlock'">
                <p class="dialog_hint">{{ t('settingsCodeBlockDescription') }}</p>
                <AppSlider
                    v-model="codeBlockValue"
                    class="height_slider"
                    :min="0"
                    :max="5"
                    :step="1"
                    size="md"
                    value-display="none"
                    :aria-label="t('settingsCodeBlockHeight')"
                />
                <div class="height_legend">
                    <span
                        v-for="label in codeBlockStepLabels"
                        :key="label"
                    >{{ label }}</span>
                </div>
                <div class="height_current">{{ codeBlockDraftLabel }}</div>
            </template>

            <template v-else-if="dialog === 'thinking'">
                <p class="dialog_hint">{{ t('settingsThinkingHeightDescription') }}</p>
                <AppSlider
                    v-model="thinkingValue"
                    class="height_slider"
                    :min="0"
                    :max="5"
                    :step="1"
                    size="md"
                    value-display="none"
                    :aria-label="t('settingsThinkingHeight')"
                />
                <div class="height_legend">
                    <span
                        v-for="label in thinkingStepLabels"
                        :key="label"
                    >{{ label }}</span>
                </div>
                <div class="height_current">{{ thinkingDraftLabel }}</div>
            </template>

            <template v-else-if="dialog === 'proxy'">
                <div class="proxy_enable_row">
                    <div class="proxy_enable_text">
                        <div class="proxy_enable_label">{{ t('settingsProxyEnable') }}</div>
                        <div class="proxy_enable_hint">{{ t('settingsProxyDescription') }}</div>
                    </div>
                    <AppSwitch
                        :model-value="proxyDraft.enabled"
                        :label="t('settingsProxyEnable')"
                        hide-label
                        @update:model-value="proxyDraft.enabled = $event"
                    />
                </div>

                <div class="proxy_form">
                    <AppInput
                        v-model="proxyDraft.base"
                        :label="t('settingsProxyBase')"
                        :placeholder="t('settingsProxyBasePlaceholder')"
                        size="md"
                        autocomplete="off"
                        spellcheck="false"
                    />
                    <AppSelect
                        v-model="proxyDraft.mode"
                        :label="t('settingsProxyMode')"
                        :options="proxyModeOptions"
                        size="md"
                        :aria-label="t('settingsProxyMode')"
                    />
                    <AppInput
                        v-if="proxyDraft.mode === 'query'"
                        v-model="proxyDraft.param"
                        :label="t('settingsProxyParam')"
                        size="md"
                        autocomplete="off"
                        spellcheck="false"
                    />
                    <div class="proxy_encode_row">
                        <span>{{ t('settingsProxyEncode') }}</span>
                        <AppSwitch
                            :model-value="proxyDraft.encode"
                            :label="t('settingsProxyEncode')"
                            hide-label
                            @update:model-value="proxyDraft.encode = $event"
                        />
                    </div>
                </div>

                <div v-if="proxyDraft.mode === 'template'" class="dialog_hint">
                    {{ t('settingsProxyTemplateHint') }}
                </div>

                <div class="proxy_preview">
                    <div class="proxy_preview_label">{{ t('settingsProxyPreview') }}</div>
                    <code>{{ proxyPreview }}</code>
                </div>
            </template>

            <template v-else-if="dialog === 'update'">
                <div class="dialog_status">
                    <span class="dialog_status_icon" :class="updateMeta.tone">
                        <AppIcon :name="updateMeta.icon" :size="20" />
                    </span>
                    <div>
                        <div class="dialog_status_title">{{ updateMeta.title }}</div>
                        <div class="dialog_status_desc">{{ updateMeta.description }}</div>
                    </div>
                </div>
                <div class="update_meta">
                    <span>{{ t('settingsOfflineCache') }}</span>
                    <span :class="{ ready: offlineReady }">{{ offlineLabel }}</span>
                </div>
            </template>

            <template v-if="dialogHasFooter" #footer>
                <AppButton variant="line" size="sm" @click="closeDialog">{{ t('close') }}</AppButton>
                <AppButton
                    v-if="updateMeta.reload"
                    variant="primary"
                    size="sm"
                    @click="reloadPage"
                >{{ t('settingsReloadUpdate') }}</AppButton>
            </template>
        </AppDialog>

        <AppDialog
            :open="apiDialogOpen"
            :title="apiDialogTitle"
            :width="isMobile ? undefined : 460"
            :close-on-mask="false"
            @update:open="onApiDialogUpdate"
            @close="closeApiDialog"
        >
            <form
                id="api_config_form"
                class="api_dialog_form"
                @submit.prevent="saveApiConnections"
            >
                <AppSelect
                    :model-value="apiForm.provider"
                    :label="t('settingsApiProvider')"
                    :options="providerOptions"
                    size="md"
                    :aria-label="t('settingsApiProvider')"
                    @update:model-value="onApiProviderChange"
                />
                <AppInput
                    v-model="apiForm.baseUrl"
                    :label="t('settingsApiBase')"
                    :placeholder="t('settingsApiBasePlaceholder')"
                    size="md"
                    autocomplete="off"
                    spellcheck="false"
                />
                <AppInput
                    v-model="apiForm.key"
                    type="password"
                    :label="t('settingsApiKey')"
                    :placeholder="t('settingsApiKeyPlaceholder')"
                    size="md"
                    autocomplete="off"
                    spellcheck="false"
                />
                <div class="api_model_row">
                    <AppSelect
                        :model-value="apiForm.selectedModels"
                        multiple
                        class="api_model_select"
                        :label="t('settingsApiModel')"
                        :options="modelOptions"
                        size="md"
                        :aria-label="t('settingsApiModel')"
                        @update:model-value="apiForm.selectedModels = $event"
                    />
                    <AppButton
                        type="button"
                        variant="line"
                        size="md"
                        :loading="fetchingModels"
                        :disabled="fetchingModels || !apiForm.key.trim()"
                        @click="fetchModels"
                    >{{ fetchingModels ? t('settingsApiFetching') : t('settingsApiFetchModels') }}</AppButton>
                </div>
                <div class="api_models_hint">{{ t('settingsApiModelsHint') }}</div>
            </form>
            <template #footer>
                <AppButton variant="line" size="sm" @click="closeApiDialog">{{ t('cancel') }}</AppButton>
                <AppButton
                    type="submit"
                    form="api_config_form"
                    variant="primary"
                    size="sm"
                >{{ t('settingsApiSave') }}</AppButton>
            </template>
        </AppDialog>
    </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import {
    AppButton,
    AppDialog,
    AppIcon,
    AppInput,
    AppProgress,
    AppRadioGroup,
    AppSelect,
    AppSlider,
    AppSwitch,
    toast,
    useTheme
} from 'wash-ui'
import { useRoute, useRouter } from 'vue-router'
import SettingsRow from '../components/settings/SettingsRow.vue'
import SettingsDataSection from '../components/settings/SettingsDataSection.vue'
import IconAction from '../components/base/IconAction.vue'
import { useTranslate } from '../i18n/index.js'
import { useSettingsStore } from '../stores/settings.js'
import { useChatStore } from '../stores/chat.js'
import { useIsMobile } from '../composables/useViewport.js'
import { buildProxyUrl, PROXY_SAMPLE_TARGET } from '../services/proxy.js'
import { checkForUpdate, isOfflineReady } from '../services/update.js'
import { API_PROVIDERS } from '../services/providers.js'
import { useVisitsStore } from '../stores/visits.js'
import {
    filterUsableVoices,
    getVoiceId,
    getVoicePitch,
    loadVoices,
    pickVoice
} from '../utils/speech.js'
import { formatSize } from '../utils/format.js'

const APP_VERSION = '0.1.0'
const FONT_LABELS = [
    'settingsFontSizeXs',
    'settingsFontSizeSm',
    'settingsFontSizeMd',
    'settingsFontSizeLg',
    'settingsFontSizeXl'
]

const t = useTranslate()
const router = useRouter()
const route = useRoute()
const Settings = useSettingsStore()
const Chat = useChatStore()
const isMobile = useIsMobile()
const { theme } = useTheme()
const view = computed(() => {
    if (route.name === 'settings-font') {
        return 'font'
    }
    if (route.name === 'settings-data') {
        return 'data'
    }
    if (route.name === 'settings-api') {
        return 'api'
    }
    return 'main'
})
const pageRef = ref(null)
const scrollPositions = new Map()

// * 每个设置视图保存自己的滚动位置，切换页面时不会互相继承
watch(view, (next, prev) => {
    if (pageRef.value) {
        scrollPositions.set(prev, pageRef.value.scrollTop)
    }
})

/** 在视图插入后、下一帧绘制前恢复滚动位置 */
const queuePageScroll = () => {
    nextTick(restorePageScroll)
}

/** 视图切换时恢复目标视图的滚动位置 */
const restorePageScroll = () => {
    const page = pageRef.value
    if (!page) {
        return
    }
    const top = scrollPositions.get(view.value) ?? 0
    // 目标已经是当前位置时不再触发滚动，避免滚动条闪动
    if (Math.abs(page.scrollTop - top) > 1) {
        page.scrollTop = top
    }
}
const dialog = ref(null)
const CODE_BLOCK_STEPS = [200, 320, 400, 480, 600, 0]
const THINKING_STEPS = [200, 320, 400, 480, 600, 0]
const appearanceValue = computed({
    get: () => Settings.state.themePreference,
    set: (value) => Settings.setThemePreference(value)
})
const languageValue = computed({
    get: () => Settings.state.locale,
    set: (value) => Settings.setLocale(value)
})
const voiceValue = computed({
    get: () => Settings.state.ttsVoice,
    set: (value) => {
        Settings.setTtsVoice(value)
        stopVoicePreview()
    }
})
const ttsRate = computed({
    get: () => Settings.state.ttsRate,
    set: (value) => {
        Settings.setTtsRate(value)
        stopVoicePreview()
    }
})
const ttsPitch = computed({
    get: () => Settings.state.ttsPitch,
    set: (value) => {
        Settings.setTtsPitch(value)
        stopVoicePreview()
    }
})
const ttsVolume = computed({
    get: () => Settings.state.ttsVolume,
    set: (value) => {
        Settings.setTtsVolume(value)
        stopVoicePreview()
    }
})
const ttsRateLabel = computed(() => `${Settings.state.ttsRate.toFixed(1)}x`)
const ttsPitchLabel = computed(() => `${Settings.state.ttsPitch.toFixed(1)}x`)
const ttsVolumeLabel = computed(() => `${Math.round(Settings.state.ttsVolume * 100)}%`)
const availableVoices = ref([])
const voicePreviewing = ref(false)
let voicePreviewToken = 0
let previewStartTimer = null

const clearPreviewStartTimer = () => {
    clearTimeout(previewStartTimer)
    previewStartTimer = null
}
const actualVoice = computed(() => pickVoice(
    Settings.state.ttsVoice,
    availableVoices.value,
    Settings.state.locale
))

/** 读取系统语音列表，并在保存的音色失效时回退到可用语音 */
const refreshVoices = async () => {
    const voices = await loadVoices()
    availableVoices.value = voices
    if (voices.length === 0) {
        return
    }
    const voice = pickVoice(Settings.state.ttsVoice, voices, Settings.state.locale)
    const id = getVoiceId(voice)
    if (id && id !== Settings.state.ttsVoice) {
        Settings.setTtsVoice(id)
    }
}

/** 停止试听并重置按钮状态 */
const stopVoicePreview = () => {
    voicePreviewToken += 1
    clearPreviewStartTimer()
    if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel()
    }
    voicePreviewing.value = false
}

/** 重置朗读音色、语速、音调和音量 */
const resetTtsSettings = () => {
    stopVoicePreview()
    Settings.resetTtsSettings()
    refreshVoices()
}

/** 试听当前选择的系统音色，再次点击停止 */
const previewTtsVoice = async () => {
    if (voicePreviewing.value) {
        stopVoicePreview()
        return
    }
    if (typeof window === 'undefined' || !window.speechSynthesis) {
        toast.danger(t('ttsUnavailable'))
        return
    }
    const token = (voicePreviewToken += 1)
    voicePreviewing.value = true
    window.speechSynthesis.cancel()
    const voices = await loadVoices()
    if (token !== voicePreviewToken) {
        return
    }
    availableVoices.value = voices
    const voice = pickVoice(Settings.state.ttsVoice, voices, Settings.state.locale)
    const instance = new SpeechSynthesisUtterance(t('settingsTtsPreviewText'))
    if (voice) {
        instance.voice = voice
        instance.lang = voice.lang
    } else {
        instance.lang = Settings.state.locale === 'en-US' ? 'en-US' : 'zh-CN'
    }
    instance.rate = Settings.state.ttsRate
    instance.pitch = getVoicePitch(Settings.state.ttsPitch)
    instance.volume = Settings.state.ttsVolume
    instance.onstart = () => {
        if (token === voicePreviewToken) {
            clearPreviewStartTimer()
        }
    }
    instance.onend = () => {
        if (token === voicePreviewToken) {
            clearPreviewStartTimer()
            voicePreviewing.value = false
        }
    }
    instance.onerror = (event) => {
        if (token !== voicePreviewToken) {
            return
        }
        clearPreviewStartTimer()
        voicePreviewing.value = false
        if (event.error !== 'canceled' && event.error !== 'interrupted') {
            toast.danger(t('ttsFailed'))
        }
    }
    window.speechSynthesis.speak(instance)
    clearPreviewStartTimer()
    previewStartTimer = setTimeout(() => {
        if (token !== voicePreviewToken || !voicePreviewing.value) {
            return
        }
        stopVoicePreview()
        toast.danger(t('ttsVoiceFailed'))
    }, 5000)
}
const codeBlockValue = computed({
    get: () => {
        const index = CODE_BLOCK_STEPS.indexOf(Settings.state.codeBlockHeight)
        return index >= 0 ? index : 3
    },
    set: (index) => Settings.setCodeBlockHeight(CODE_BLOCK_STEPS[index] ?? 480)
})
const thinkingValue = computed({
    get: () => {
        const index = THINKING_STEPS.indexOf(Settings.state.thinkingHeight)
        return index >= 0 ? index : 3
    },
    set: (index) => Settings.setThinkingHeight(THINKING_STEPS[index] ?? 480)
})
const dialogHasFooter = computed(() => dialog.value === 'update')
const proxyDraft = ref({ ...Settings.state.proxy })

// 代理设置修改后立即生效并持久化
watch(
    proxyDraft,
    (value) => {
        Settings.setProxy(value)
    },
    { deep: true }
)

/**
 * 创建一条空白 API 配置表单
 * @param {string} provider 供应商 id
 * @returns {object} 表单数据
 */
const createApiForm = (provider = 'deepseek') => ({
    id: '',
    provider,
    baseUrl: API_PROVIDERS[provider].baseUrl,
    key: '',
    models: [...API_PROVIDERS[provider].models],
    selectedModels: [API_PROVIDERS[provider].models[0] ?? ''].filter(Boolean)
})

const apiForm = ref(createApiForm())
const apiDialogOpen = ref(false)
const editingApiId = ref('')
const fetchingModels = ref(false)
const updateStatus = ref('idle')
const offlineReady = ref(false)
const Visits = useVisitsStore()

const title = computed(() => {
    if (view.value === 'font') {
        return t('settingsFontSize')
    }
    if (view.value === 'data') {
        return t('settingsDataManagement')
    }
    if (view.value === 'api') {
        return t('settingsApi')
    }
    return t('settings')
})

const themeOptions = [
    { value: 'system', label: 'avatarMenuSettingsDialogThemeSelectSystemOption', icon: 'monitor' },
    { value: 'light', label: 'avatarMenuSettingsDialogThemeSelectLightOption', icon: 'sun' },
    { value: 'dark', label: 'avatarMenuSettingsDialogThemeSelectDarkOption', icon: 'moon' }
]

const appearanceOptions = computed(() => themeOptions.map((item) => ({
    value: item.value,
    label: t(item.label)
})))
const languageOptions = computed(() => [
    { value: 'zh-CN', label: t('settingsLocaleZhCN') },
    { value: 'en-US', label: t('settingsLocaleEnUS') }
])
/** 精简系统语音名称，去掉品牌前缀与地区长描述 */
const formatVoiceLabel = (voice) => {
    const raw = String(voice.name || '')
    const base = raw
        .replace(/^Microsoft\s+/i, '')
        .replace(/\s+-\s+.*$/, '')
        .trim() || raw
    return voice.lang ? `${base} (${voice.lang})` : base
}

const voiceOptions = computed(() => {
    const locale = Settings.state.locale
    const target = /^en/i.test(locale) ? 'en' : 'zh'
    const list = filterUsableVoices(availableVoices.value)
        .sort((a, b) => {
            const aMatch = String(a.lang || '').toLowerCase().startsWith(target) ? 0 : 1
            const bMatch = String(b.lang || '').toLowerCase().startsWith(target) ? 0 : 1
            if (aMatch !== bMatch) {
                return aMatch - bMatch
            }
            return String(a.name || '').localeCompare(String(b.name || ''))
        })
    const seen = new Set()
    const options = []
    for (const voice of list) {
        const id = getVoiceId(voice)
        if (seen.has(id)) {
            continue
        }
        seen.add(id)
        options.push({
            value: id,
            label: formatVoiceLabel(voice)
        })
    }
    return options
})
const accentOptions = [
    { value: 'blue', label: 'settingsAccentBlue', color: '#3964fe' },
    { value: 'teal', label: 'settingsAccentTeal', color: '#0aa693' },
    { value: 'green', label: 'settingsAccentGreen', color: '#14a85f' },
    { value: 'purple', label: 'settingsAccentPurple', color: '#7c55f0' },
    { value: 'indigo', label: 'settingsAccentIndigo', color: '#5565f2' },
    { value: 'pink', label: 'settingsAccentPink', color: '#e33f92' },
    { value: 'orange', label: 'settingsAccentOrange', color: '#f5750d' },
    { value: 'red', label: 'settingsAccentRed', color: '#cf3636' }
]
const codeBlockStepLabels = computed(() => [
    '200',
    '320',
    '400',
    '480',
    '600',
    t('settingsCodeBlockHeightAuto')
])
const thinkingStepLabels = computed(() => [
    '200',
    '320',
    '400',
    '480',
    '600',
    t('settingsThinkingHeightAuto')
])
const proxyModeOptions = computed(() => [
    { value: 'query', label: t('settingsProxyModeQuery') },
    { value: 'path', label: t('settingsProxyModePath') },
    { value: 'template', label: t('settingsProxyModeTemplate') }
])

const localeLabel = computed(() => t(
    Settings.state.locale === 'zh-CN' ? 'settingsLocaleZhCN' : 'settingsLocaleEnUS'
))
const themeLabel = computed(() => {
    const option = themeOptions.find((item) => item.value === Settings.state.themePreference)
    return t(option?.label ?? 'avatarMenuSettingsDialogThemeSelectSystemOption')
})
const voiceLabel = computed(() => {
    const voice = actualVoice.value
    if (voice?.name) {
        return formatVoiceLabel(voice)
    }
    if (Settings.state.ttsVoice) {
        return Settings.state.ttsVoice
    }
    return t('settingsTtsVoiceUnavailable')
})
const accentLabel = computed(() => {
    const option = accentOptions.find((item) => item.value === Settings.state.accent)
    return t(option?.label ?? 'settingsAccentBlue')
})
const proxyLabel = computed(() => {
    if (!Settings.state.proxy.enabled) {
        return t('settingsProxyOff')
    }
    try {
        return new URL(Settings.state.proxy.base).host || t('settingsProxyOn')
    } catch {
        return t('settingsProxyOn')
    }
})
const proxyPreview = computed(() => buildProxyUrl(
    PROXY_SAMPLE_TARGET,
    { ...proxyDraft.value, enabled: true }
))
const fontLabel = computed(() => t(FONT_LABELS[Settings.state.fontSize] ?? 'settingsFontSizeMd'))
const codeBlockHeightLabel = computed(() => (
    Settings.state.codeBlockHeight > 0
        ? `${Settings.state.codeBlockHeight} px`
        : t('settingsCodeBlockHeightAuto')
))
const codeBlockDraftLabel = computed(() => {
    const height = CODE_BLOCK_STEPS[codeBlockValue.value] ?? 0
    return height > 0 ? `${height} px` : t('settingsCodeBlockHeightAuto')
})
const thinkingHeightLabel = computed(() => (
    Settings.state.thinkingHeight > 0
        ? `${Settings.state.thinkingHeight} px`
        : t('settingsThinkingHeightAuto')
))
const thinkingDraftLabel = computed(() => {
    const height = THINKING_STEPS[thinkingValue.value] ?? 0
    return height > 0 ? `${height} px` : t('settingsThinkingHeightAuto')
})
const fontSize = computed({
    get: () => Settings.state.fontSize,
    set: (value) => Settings.setFontSize(value)
})

const providerOptions = computed(() => Object.values(API_PROVIDERS).map((provider) => ({
    value: provider.id,
    label: provider.name
})))
const apiConnections = computed(() => Settings.state.api.connections)
const activeConnection = computed(() => apiConnections.value.find(
    (item) => item.id === Settings.state.api.activeId
) ?? null)
const apiLabel = computed(() => {
    const connection = activeConnection.value
    if (!connection) {
        return t('settingsNotSet')
    }
    const name = API_PROVIDERS[connection.provider]?.name ?? connection.provider
    return `${name} · ${connection.model}`
})
const modelOptions = computed(() => {
    const models = apiForm.value.models?.length
        ? apiForm.value.models
        : API_PROVIDERS[apiForm.value.provider].models
    return models.map((model) => ({ value: model, label: model }))
})
const activeApiBase = computed(() => activeConnection.value?.baseUrl ?? '')

/**
 * 生成 Key 的掩码展示
 * @param {string} key API Key
 * @returns {string} 掩码
 */
const maskKey = (key) => {
    if (!key) {
        return t('settingsApiNoKey')
    }
    if (key.length <= 8) {
        return `${key.slice(0, 2)}••••`
    }
    return `${key.slice(0, 4)}••••${key.slice(-4)}`
}

const updateMeta = computed(() => {
    const map = {
        checking: {
            icon: 'loader',
            tone: 'checking',
            title: t('settingsCheckingUpdate'),
            description: t('settingsUpdateVersion', { version: APP_VERSION }),
            reload: false
        },
        latest: {
            icon: 'check',
            tone: '',
            title: t('settingsUpdateLatest'),
            description: t('settingsUpdateVersion', { version: APP_VERSION }),
            reload: false
        },
        update: {
            icon: 'refresh',
            tone: 'accent',
            title: t('settingsUpdateFound'),
            description: t('settingsUpdateFoundDescription'),
            reload: true
        },
        offline: {
            icon: 'cloud',
            tone: 'muted',
            title: t('settingsUpdateOffline'),
            description: t('settingsUpdateOfflineDescription'),
            reload: false
        },
        dev: {
            icon: 'info',
            tone: 'muted',
            title: t('settingsUpdateDev'),
            description: t('settingsUpdateDevDescription'),
            reload: false
        }
    }
    return map[updateStatus.value] ?? map.latest
})
const offlineLabel = computed(() => (offlineReady.value
    ? t('settingsOfflineReady')
    : t('settingsOfflineNotReady')))

const visitLabel = computed(() => (
    Visits.state.count === null
        ? ''
        : Visits.state.count.toLocaleString(Settings.state.locale)
))

/** 格式化打包时写入的部署时间 */
const formatDeployTime = (value) => {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) {
        return ''
    }
    const pad = (part) => String(part).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} `
        + `${pad(date.getHours())}:${pad(date.getMinutes())}`
}
const deployTimeLabel = formatDeployTime(__BUILD_TIME__)

const storageEstimate = ref(null)

/** 读取浏览器对当前站点实际存储用量与配额的估算 */
const refreshStorageEstimate = async () => {
    try {
        const estimate = await navigator.storage?.estimate?.()
        if (estimate
            && Number.isFinite(estimate.usage)
            && Number.isFinite(estimate.quota)
            && estimate.quota > 0) {
            storageEstimate.value = {
                usage: estimate.usage,
                quota: estimate.quota
            }
        }
    } catch (error) {
        console.warn('[settings] 读取本地存储估算失败', error)
    }
}

onMounted(() => {
    refreshVoices()
    if (view.value === 'data') {
        refreshStorageEstimate()
    }
})

watch(view, (next) => {
    if (next === 'data') {
        refreshStorageEstimate()
    }
})

const usage = computed(() => {
    const sessions = Chat.state.sessions
    const messages = sessions.reduce((total, session) => total + session.messages.length, 0)
    const files = sessions.reduce((total, session) => total + session.messages.reduce(
        (count, message) => count + (message.versions?.[message.versionIndex ?? 0]?.files?.length ?? 0),
        0
    ), 0)
    return {
        sessions: sessions.length,
        messages,
        files,
        usedBytes: storageEstimate.value?.usage ?? storageUsedBytes.value
    }
})

/** 浏览器不支持存储估算时，近似统计 localStorage 与会话 JSON 的字节数 */
const storageUsedBytes = computed(() => {
    let bytes = 0
    try {
        for (let index = 0; index < localStorage.length; index += 1) {
            const key = localStorage.key(index)
            if (!key?.startsWith('vue-chat-dome:')) {
                continue
            }
            const value = localStorage.getItem(key) ?? ''
            bytes += (key.length + value.length) * 2
        }
        // * 会话保存在 IndexedDB，按 UTF-16 长度估算
        bytes += JSON.stringify(Chat.state.sessions).length * 2
    } catch {
        return bytes
    }
    return bytes
})

const quotaBytes = computed(() => storageEstimate.value?.quota ?? 64 * 1024 * 1024)

/** 格式化浏览器存储配额，大容量使用 GB/TB */
const formatStorageTotal = (bytes) => {
    if (!Number.isFinite(bytes) || bytes <= 0) {
        return '0KB'
    }
    const units = ['GB', 'TB']
    let value = bytes / 1024 / 1024 / 1024
    let index = 0
    while (value >= 1024 && index < units.length - 1) {
        value /= 1024
        index += 1
    }
    if (value < 1) {
        return formatSize(bytes)
    }
    return `${value >= 100 ? Math.round(value) : value.toFixed(1)}${units[index]}`
}


const usagePercent = computed(() => Math.min(100, (usage.value.usedBytes / quotaBytes.value) * 100))

const dialogTitle = computed(() => {
    const map = {
        appearance: 'settingsAppearance',
        language: 'settingsLanguage',
        voice: 'settingsTtsVoice',
        personalization: 'settingsPersonalization',
        codeBlock: 'settingsCodeBlockHeight',
        thinking: 'settingsThinkingHeight',
        proxy: 'settingsProxy',
        update: 'settingsCheckUpdate'
    }
    return map[dialog.value] ? t(map[dialog.value]) : ''
})

const apiDialogTitle = computed(() => t(
    editingApiId.value ? 'settingsApiEditTitle' : 'settingsApiAddTitle'
))

const editApiConnection = (connection) => {
    editingApiId.value = connection.id
    const models = connection.models?.length
        ? [...connection.models]
        : [...API_PROVIDERS[connection.provider].models]
    if (!models.includes(connection.model)) {
        models.unshift(connection.model)
    }
    // 同一 Key 下拆出的多个模型属于同一组，编辑时恢复全部选中
    const selectedModels = apiConnections.value
        .filter((item) => (
            item.provider === connection.provider
            && item.baseUrl === connection.baseUrl
            && item.key === connection.key
        ))
        .map((item) => item.model)
    apiForm.value = {
        ...connection,
        models,
        selectedModels: [...new Set([connection.model, ...selectedModels])]
    }
    apiDialogOpen.value = true
}

const startNewApiConnection = () => {
    editingApiId.value = ''
    apiForm.value = createApiForm()
    apiDialogOpen.value = true
}

const closeApiDialog = () => {
    apiDialogOpen.value = false
    editingApiId.value = ''
}

const onApiDialogUpdate = (open) => {
    if (!open) {
        closeApiDialog()
    }
}

const onApiProviderChange = (provider) => {
    const preset = API_PROVIDERS[provider]
    if (!preset) {
        return
    }
    apiForm.value.provider = provider
    apiForm.value.baseUrl = preset.baseUrl
    apiForm.value.models = [...preset.models]
    apiForm.value.selectedModels = [preset.models[0] ?? ''].filter(Boolean)
}

const saveApiConnections = () => {
    const form = apiForm.value
    if (!form.baseUrl.trim()) {
        toast.danger(t('settingsApiBaseRequired'))
        return
    }
    if (!form.key.trim()) {
        toast.danger(t('settingsApiKeyRequired'))
        return
    }
    const models = form.selectedModels.filter(Boolean)
    if (models.length === 0) {
        toast.danger(t('settingsApiModelRequired'))
        return
    }
    const baseUrl = form.baseUrl.trim()
    const key = form.key.trim()
    const saved = models.map((model, index) => {
        const existing = apiConnections.value.find((connection) => (
            connection.provider === form.provider
            && connection.baseUrl === baseUrl
            && connection.key === key
            && connection.model === model
        ))
        const id = index === 0 && editingApiId.value
            ? editingApiId.value
            : existing?.id
        return Settings.upsertConnection({
            id,
            provider: form.provider,
            baseUrl,
            key,
            model,
            models: form.models
        })
    })
    Settings.activateConnection(saved[0].id)
    toast.success(t('settingsApiSaved'))
    closeApiDialog()
}

const removeApiConnection = (connection) => {
    Settings.removeConnection(connection.id)
    if (editingApiId.value === connection.id) {
        closeApiDialog()
    }
    toast.success(t('settingsApiDeleted'))
}

const activateApiConnection = (connection) => {
    Settings.activateConnection(connection.id)
    toast.success(t('settingsApiActivated'))
}

const runUpdateCheck = async () => {
    updateStatus.value = 'checking'
    offlineReady.value = await isOfflineReady()
    updateStatus.value = await checkForUpdate()
}

const openDialog = (name) => {
    if (name === 'proxy') {
        proxyDraft.value = { ...Settings.state.proxy }
    } else if (name === 'voice') {
        refreshVoices()
    } else if (name === 'update') {
        runUpdateCheck()
    }
    dialog.value = name
}

const closeDialog = () => {
    if (dialog.value === 'voice') {
        stopVoicePreview()
    }
    dialog.value = null
}

const selectAccent = (value) => {
    Settings.setAccent(value)
}

const onDialogUpdate = (open) => {
    if (!open) {
        closeDialog()
    }
}

const fetchModels = async () => {
    if (fetchingModels.value) {
        return
    }
    const key = apiForm.value.key.trim()
    if (!key) {
        toast.danger(t('settingsApiKeyRequired'))
        return
    }
    fetchingModels.value = true
    try {
        const base = apiForm.value.baseUrl.trim().replace(/\/+$/, '')
        const url = buildProxyUrl(`${base}/models`, Settings.state.proxy)
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${key}` }
        })
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`)
        }
        const payload = await response.json()
        const models = (payload.data ?? payload.models ?? [])
            .map((item) => (typeof item === 'string' ? item : item.id))
            .filter(Boolean)
        if (models.length === 0) {
            throw new Error('empty model list')
        }
        apiForm.value.models = models
        const selected = apiForm.value.selectedModels.filter((model) => models.includes(model))
        apiForm.value.selectedModels = selected.length > 0 ? selected : [models[0]]
        toast.success(t('settingsApiFetchSuccess', { count: models.length }))
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (error instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(message)) {
            const key = Settings.state.proxy.enabled
                ? 'settingsApiFetchNetworkFailed'
                : 'apiCorsBlocked'
            toast.danger(t(key))
        } else {
            toast.danger(t('settingsApiFetchFailed', { message }))
        }
    } finally {
        fetchingModels.value = false
    }
}

const reloadPage = () => {
    window.location.reload()
}

/** 优先沿浏览器历史返回；直接打开设置页时回退到聊天页或设置主页 */
const goBack = () => {
    const back = router.options.history.state?.back
    if (typeof back === 'string') {
        router.back()
        return
    }
    if (route.name !== 'settings') {
        router.replace({ name: 'settings' })
        return
    }
    const activeId = Chat.state.activeId
    router.replace(activeId
        ? { name: 'chat-session', params: { sessionId: activeId } }
        : { name: 'chat' })
}

const toggleQuickTheme = () => {
    Settings.setThemePreference(theme.value === 'dark' ? 'light' : 'dark')
}
</script>

<style scoped>
.settings_page {
    position: absolute;
    inset: 0;
    overflow-y: auto;
    scrollbar-gutter: stable;
    color: var(--dsw-alias-label-primary);
    background: var(--dsw-specific-sidebar-fill);
}

.settings_page::-webkit-scrollbar-track {
    background: var(--dsw-specific-sidebar-fill);
}

.settings_topbar {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    box-sizing: border-box;
    height: calc(64px + env(safe-area-inset-top));
    padding: env(safe-area-inset-top) 16px 0;
    background: var(--dsw-specific-sidebar-fill);
}

.settings_title {
    font-size: 17px;
    line-height: 24px;
    font-weight: 600;
    text-align: center;
}

.settings_top_action {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    width: 36px;
    height: 36px;
}

.settings_main {
    width: min(640px, calc(100% - 32px));
    margin: 0 auto;
    padding: 8px 0 48px;
}

.settings_view_main,
.settings_view_sub {
    display: flex;
    flex-direction: column;
    gap: 22px;
}

.settings_group {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.settings_group_label {
    padding-left: 16px;
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
}

.settings_group_card {
    overflow: hidden;
    border-radius: 20px;
    background: var(--dsw-alias-bg-layer-2);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
}

.settings_row_icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 24px;
    height: 24px;
    color: var(--dsw-alias-brand-text);
}

.settings_row_label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}

.settings_footer {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 18px 16px 10px;
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-caption);
    text-align: center;
}

.settings_footer_link {
    color: inherit;
    text-decoration: none;
    transition: color var(--wa_duration_fast) var(--wa_ease_out);
}

.settings_footer_link:hover {
    color: var(--dsw-alias-brand-text);
}

.settings_footer_disclaimer {
    max-width: 340px;
    margin-top: 2px;
}

.font_preview_card {
    box-sizing: border-box;
    min-height: 280px;
    padding: 24px 20px;
    border-radius: 20px;
    background: var(--dsw-alias-bg-base);
    box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l2-darkmode-thin);
}

.font_preview_user {
    width: fit-content;
    max-width: 70%;
    margin-left: auto;
    padding: 9px 14px;
    border-radius: 18px;
    background: var(--dsw-specific-bubble);
    color: var(--dsw-alias-label-primary);
    font-size: calc(16px * var(--chat-font-scale, 1));
    line-height: calc(24px * var(--chat-font-scale, 1));
}

.font_preview_text {
    margin: 20px 0 0;
    color: var(--dsw-alias-label-primary);
    font-size: calc(16px * var(--chat-font-scale, 1));
    line-height: calc(28px * var(--chat-font-scale, 1));
}

.font_controls_card {
    padding: 6px 18px 20px;
    border-radius: 20px;
    background: var(--dsw-alias-bg-layer-2);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
}

.font_switch_row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 56px;
    border-bottom: 1px solid var(--dsw-alias-border-l1);
    font-size: 15px;
    line-height: 22px;
}

.font_slider_block {
    padding-top: 20px;
}

.font_slider_legend {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 2px;
    font-size: 15px;
    line-height: 22px;
    color: var(--dsw-alias-label-primary);
}

.font_slider_legend span:nth-child(1) {
    font-size: 14px;
}

.font_slider_legend span:nth-child(3) {
    font-size: 22px;
}

.font_slider_ticks {
    display: flex;
    justify-content: space-between;
    padding: 8px 4px 0;
}

.font_slider_ticks span {
    width: 1px;
    height: 5px;
    background: var(--dsw-alias-label-caption);
}

.font_controls_hint {
    margin: 16px 0 0;
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
}

.data_summary_card {
    padding: 18px 20px;
    border-radius: 20px;
    background: var(--dsw-alias-bg-layer-2);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
}

.data_summary_title {
    font-size: 16px;
    line-height: 24px;
    font-weight: 600;
}

.data_summary_desc {
    margin-top: 4px;
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
}

.data_summary_stats {
    display: flex;
    gap: 20px;
    margin: 16px 0 12px;
}

.data_summary_stats > div {
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.data_summary_stats strong {
    font-size: 20px;
    line-height: 26px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
}

.data_summary_stats span {
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
}

.data_summary_hint {
    margin-top: 8px;
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
}

.dialog_hint {
    margin: 0 0 14px;
    font-size: 13px;
    line-height: 20px;
    color: var(--dsw-alias-label-tertiary);
}

.settings_radio_group :deep(.wa_choice_row) {
    width: 100%;
}

.settings_radio_group {
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.voice_hint {
    margin: 8px 0 0;
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-secondary);
}

.voice_tuning {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin-top: 14px;
}

.voice_tuning_row {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
}

.voice_slider {
    padding: 0 10px;
}

.voice_tuning_head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 13px;
    line-height: 20px;
    color: var(--dsw-alias-label-secondary);
}

.voice_tuning_value {
    color: var(--dsw-alias-label-tertiary);
    font-variant-numeric: tabular-nums;
}

.voice_preview {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
}

.height_slider {
    padding: 0 10px;
}

.height_legend {
    display: flex;
    justify-content: space-between;
    margin-top: 10px;
    padding: 0 12px;
    font-size: 11px;
    line-height: 16px;
    color: var(--dsw-alias-label-tertiary);
}

.height_current {
    margin-top: 12px;
    font-size: 14px;
    line-height: 22px;
    font-weight: 500;
    color: var(--dsw-alias-brand-text);
    text-align: center;
}

.settings_radio_group :deep(.wa_choice_row) {
    min-height: 48px;
    padding: 4px 2px;
}

.settings_radio_group :deep(.wa_field_label) {
    display: none;
}

.accent_options {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
}

.accent_option {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border: 1px solid var(--dsw-alias-border-l2);
    border-radius: 14px;
    background: transparent;
    color: var(--dsw-alias-label-primary);
    font: inherit;
    font-size: 14px;
    cursor: pointer;

    &.active {
        border-color: var(--dsw-alias-brand-primary);
        background: var(--dsw-alias-button-ghost-active-fill);
    }
}

.accent_swatch {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    color: #fff;
}

.api_page_card {
    padding: 18px 20px;
    border-radius: 20px;
    background: var(--dsw-alias-bg-layer-2);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
}

.api_page_head {
    margin-bottom: 14px;
}

.api_page_head_row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
}

.api_page_head_text {
    min-width: 0;
}

.api_page_hint {
    margin-top: 14px;
}

.api_page_title {
    font-size: 16px;
    line-height: 24px;
    font-weight: 600;
}

.api_page_desc {
    margin-top: 4px;
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
}

.api_models_hint {
    margin-top: -4px;
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
}

.api_connections_page {
    max-height: none;
    overflow: visible;
}

.api_saved_list {
    margin-bottom: 16px;
}

.api_saved_head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 8px;
    font-size: 13px;
    line-height: 20px;
    color: var(--dsw-alias-label-tertiary);
}

.api_connections {
    display: flex;
    flex-direction: column;
    gap: 10px;
    max-height: 168px;
    overflow-y: auto;
}

.api_connection {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 8px 10px 14px;
    border-radius: 14px;
    background: var(--dsw-alias-bg-base);
    box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l1);
    transition:
        box-shadow var(--wa_duration_fast) var(--wa_ease_out),
        background-color var(--wa_duration_fast) var(--wa_ease_out);
}

.api_connection.active {
    box-shadow: inset 0 0 0 1px var(--dsw-alias-brand-primary);
}

.api_connection.editing {
    background: var(--dsw-alias-button-ghost-active-fill);
}

.api_connection_main {
    display: flex;
    flex: 1;
    min-width: 0;
    flex-direction: column;
    gap: 2px;
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
}

.api_connection_name {
    overflow: hidden;
    font-size: 13px;
    line-height: 20px;
    color: var(--dsw-alias-label-primary);
    white-space: nowrap;
    text-overflow: ellipsis;
}

.api_connection_key {
    overflow: hidden;
    font-family: var(--ds-font-family-code);
    font-size: 11px;
    line-height: 16px;
    color: var(--dsw-alias-label-tertiary);
    white-space: nowrap;
    text-overflow: ellipsis;
}

.api_connection_actions {
    display: flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
}

.api_empty {
    padding: 14px 12px;
    border-radius: 12px;
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-tertiary);
    font-size: 12px;
    line-height: 18px;
    text-align: center;
}

.api_dialog_form {
    display: flex;
    flex-direction: column;
    gap: 14px;
}

.api_model_row {
    display: flex;
    align-items: flex-end;
    gap: 10px;
}

.api_model_select {
    flex: 1 1 auto;
    width: 100%;
    min-width: 0;
}

.api_model_row :deep(.wa_field) {
    flex: 1;
    width: 100%;
    min-width: 0;
}

.proxy_enable_row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--dsw-alias-border-l1);
}

.proxy_enable_text {
    min-width: 0;
}

.proxy_enable_label {
    font-size: 14px;
    line-height: 22px;
    font-weight: 500;
}

.proxy_enable_hint {
    margin-top: 2px;
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
}

.proxy_form {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding-top: 14px;
}

.proxy_encode_row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 36px;
    font-size: 14px;
    line-height: 22px;
}

.proxy_preview {
    margin-top: 14px;
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--dsw-alias-interactive-bg-hover);
}

.proxy_preview_label {
    margin-bottom: 4px;
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
}

.proxy_preview code {
    display: block;
    overflow-wrap: anywhere;
    font-family: var(--ds-font-family-code);
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-secondary);
}

.dialog_status {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 10px 0;
}

.dialog_status_icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 46px;
    height: 46px;
    border-radius: 50%;
    color: var(--dsw-alias-brand-text);
    background: var(--dsw-alias-button-ghost-active-fill);
}

.dialog_status_title {
    font-size: 15px;
    line-height: 22px;
    font-weight: 600;
}

.dialog_status_desc {
    margin-top: 2px;
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
}

.dialog_status_icon.muted {
    color: var(--dsw-alias-label-tertiary);
    background: var(--dsw-alias-interactive-bg-hover);
}

.dialog_status_icon.checking svg {
    animation: status_spin 1s linear infinite;
}

.update_meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 10px;
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--dsw-alias-interactive-bg-hover);
    font-size: 12px;
    line-height: 18px;
    color: var(--dsw-alias-label-tertiary);
}

.update_meta .ready {
    color: var(--dsw-alias-state-success-primary);
}

@keyframes status_spin {
    to {
        transform: rotate(360deg);
    }
}

.settings_view-enter-active,
.settings_view-leave-active {
    transition:
        opacity 0.2s var(--wa_ease_out),
        transform 0.22s var(--wa_ease_out);
}

.settings_view-enter-from {
    opacity: 0;
    transform: translateY(8px);
}

.settings_view-leave-to {
    opacity: 0;
    transform: translateY(-6px);
}

@media not all and (min-width: 768px) {
    .settings_main {
        width: 100%;
        padding: 4px 12px 36px;
    }

    .settings_topbar {
        padding: env(safe-area-inset-top) 12px 0;
    }

    .settings_group_card,
    .font_preview_card,
    .font_controls_card,
    .data_summary_card {
        border-radius: 18px;
    }

    .settings_group_label {
        padding-left: 14px;
    }

    .accent_options {
        grid-template-columns: 1fr;
    }

    .api_model_row {
        flex-direction: column;
        align-items: stretch;
    }
}

@media (prefers-reduced-motion: reduce) {
    .settings_group_card,
    .font_preview_card,
    .font_controls_card,
    .data_summary_card,
    .settings_view-enter-active,
    .settings_view-leave-active {
        animation: none;
        transition: none;
    }
}
</style>
