<template>
    <section class="settings_card">
        <header class="settings_card_head">
            <div class="settings_card_title">{{ t('settingsStatsTitle') }}</div>
            <div class="settings_card_desc">{{ t('settingsStatsDescription') }}</div>
        </header>
        <SessionStatsView :sessions="Chat.state.sessions" />
    </section>

    <section class="settings_card">
        <header class="settings_card_head">
            <div class="settings_card_title">{{ t('settingsHistoryTitle') }}</div>
            <div class="settings_card_desc">{{ t('settingsDataDescription') }}</div>
        </header>

        <SettingCell
            :label="t('historyImport')"
            :description="t('historyImportDescription')"
            :status="importStatus.text"
            :status-error="importStatus.error"
        >
            <div class="import_action">
                <AppButton
                    variant="line"
                    size="sm"
                    :loading="importing"
                    :disabled="importing"
                    @click="fileInputRef?.click()"
                >
                    <AppIcon name="upload" :size="15" />
                    {{ t('upload') }}
                </AppButton>
                <input
                    ref="fileInputRef"
                    type="file"
                    accept=".zip,application/zip,application/x-zip-compressed"
                    hidden
                    @change="onPickFile"
                />
                <div v-if="importing" class="import_progress">
                    <AppProgress :value="importProgress" :max="100" tone="accent" size="sm" />
                    <span>{{ importProgress }}%</span>
                </div>
            </div>
        </SettingCell>

        <SettingCell
            :label="t('exportAllLabel')"
            :description="t('historyExportDescription')"
            :status="exportStatus.text"
            :status-error="exportStatus.error"
        >
            <AppButton
                variant="line"
                size="sm"
                :disabled="Chat.state.sessions.length === 0"
                @click="exportHistory"
            >
                <AppIcon name="download" :size="15" />
                {{ t('exportAllDownload') }}
            </AppButton>
        </SettingCell>

        <SettingCell
            :label="t('deleteAllSessions')"
            :description="t('deleteAllSessionsModalDescription')"
        >
            <AppButton variant="danger" size="sm" @click="deleteOpen = true">
                {{ t('delete') }}
            </AppButton>
        </SettingCell>
    </section>

    <AppDialog
        :open="importFile !== null"
        :title="t('historyImportConfirmTitle')"
        :width="isMobile ? undefined : 400"
        @update:open="onImportOpenChange"
        @close="cancelImport"
    >
        <div class="confirm_text">{{ t('historyImportConfirmDescription') }}</div>
        <template #footer>
            <AppButton variant="line" size="sm" @click="cancelImport">{{ t('cancel') }}</AppButton>
            <AppButton variant="danger" size="sm" @click="confirmImport">
                {{ t('historyImportConfirm') }}
            </AppButton>
        </template>
    </AppDialog>

    <AppDialog
        :open="deleteOpen"
        :title="t('deleteAllSessionsModalTitle')"
        :width="isMobile ? undefined : 400"
        @update:open="onDeleteOpenChange"
        @close="deleteOpen = false"
    >
        <div class="confirm_text">{{ t('deleteAllSessionsModalDescription') }}</div>
        <template #footer>
            <AppButton variant="line" size="sm" @click="deleteOpen = false">
                {{ t('cancel') }}
            </AppButton>
            <AppButton variant="danger" size="sm" @click="deleteAll">
                {{ t('deleteAllSessions') }}
            </AppButton>
        </template>
    </AppDialog>
</template>

<script setup>
import { ref } from 'vue'
import { AppButton, AppDialog, AppIcon, AppProgress, toast } from 'wash-ui'
import { strFromU8, unzipSync, zipSync } from 'fflate'
import SettingCell from './SettingCell.vue'
import SessionStatsView from './SessionStatsView.vue'
import { useTranslate } from '../../i18n/index.js'
import { useChatStore } from '../../stores/chat.js'
import { useIsMobile } from '../../composables/useViewport.js'
import { formatDate } from '../../utils/format.js'

const t = useTranslate()
const Chat = useChatStore()
const isMobile = useIsMobile()

const fileInputRef = ref(null)
const importFile = ref(null)
const importing = ref(false)
const importProgress = ref(0)
const importStatus = ref({ text: '', error: false })
const exportStatus = ref({ text: '', error: false })

const onPickFile = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) {
        importFile.value = file
        importStatus.value = { text: '', error: false }
    }
}

const cancelImport = () => {
    importFile.value = null
}

const onImportOpenChange = (value) => {
    if (!value) {
        cancelImport()
    }
}

const onDeleteOpenChange = (value) => {
    if (!value) {
        deleteOpen.value = false
    }
}

const confirmImport = async () => {
    const file = importFile.value
    importFile.value = null
    if (!file || importing.value) {
        return
    }
    importing.value = true
    importProgress.value = 18
    importStatus.value = { text: '', error: false }
    try {
        const bytes = new Uint8Array(await file.arrayBuffer())
        importProgress.value = 56
        const files = unzipSync(bytes)
        const raw = files['sessions.json']
        if (!raw) {
            throw new Error('missing sessions.json')
        }
        const payload = JSON.parse(strFromU8(raw))
        importProgress.value = 80
        if (!Array.isArray(payload.sessions)) {
            throw new Error('invalid sessions')
        }
        const result = Chat.mergeSessions(payload.sessions)
        if (!result) {
            throw new Error('invalid session data')
        }
        importProgress.value = 100
        const text = result.added > 0
            ? t('historyImported', { count: result.added })
            : t('historyImportedNone')
        importStatus.value = { text, error: false }
        if (result.added > 0) {
            toast.success(text)
        } else {
            toast(text)
        }
    } catch {
        importStatus.value = { text: t('historyImportFailed'), error: true }
        toast.danger(t('historyImportFailed'))
    } finally {
        setTimeout(() => {
            importing.value = false
            importProgress.value = 0
        }, 700)
    }
}

const exportHistory = () => {
    exportStatus.value = { text: '', error: false }
    try {
        const payload = {
            version: 1,
            exportedAt: new Date().toISOString(),
            sessions: Chat.state.sessions
        }
        const zipped = zipSync({
            'sessions.json': new TextEncoder().encode(JSON.stringify(payload, null, 2))
        })
        const blob = new Blob([zipped], { type: 'application/zip' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `vue-chat-dome-${formatDate(new Date()) ?? 'history'}.zip`
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 10_000)
        exportStatus.value = { text: t('historyExported'), error: false }
        toast.success(t('historyExported'))
    } catch (e) {
        exportStatus.value = {
            text: t('historyExportFailed', { message: e instanceof Error ? e.message : String(e) }),
            error: true
        }
        toast.danger(exportStatus.value.text)
    }
}

// section 删除与恢复

const deleteOpen = ref(false)

const deleteAll = () => {
    Chat.clearAllSessions()
    deleteOpen.value = false
    toast.success(t('historyDeleted'))
}
</script>

<style scoped>
.import_action {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
}

.import_progress {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 220px;
    max-width: 100%;
    color: var(--dsw-alias-label-tertiary);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
}

.import_progress :deep(.wa_progress) {
    flex: 1;
}

.confirm_text {
    color: var(--dsw-alias-label-primary);
    font-size: 14px;
    line-height: 22px;
}

@media not all and (min-width: 768px) {
    .import_progress {
        width: 140px;
    }
}
</style>
