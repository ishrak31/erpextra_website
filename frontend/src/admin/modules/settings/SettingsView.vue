<script setup>
import { computed, onMounted, ref } from 'vue'
import { Image as ImageIcon, RefreshCw, Save, Trash2 } from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'
import { useAdminSession } from '@/admin/composables/useAdminSession'
import { useAdminToast } from '@/admin/composables/useAdminToast'
import { useUnsavedGuard } from '@/admin/composables/useUnsavedGuard'
import AdminField from '@/admin/components/AdminField.vue'
import AdminEmptyState from '@/admin/components/AdminEmptyState.vue'
import MediaPickerModal from '@/admin/components/MediaPickerModal.vue'
import PermissionGate from '@/admin/components/PermissionGate.vue'

const { can } = useAdminSession()
const toast = useAdminToast()

const loading = ref(true)
const saving = ref(false)
const clearing = ref(false)
const error = ref('')
const data = ref(null)
const savedSnapshot = ref('')
const pendingCurrencyChanges = ref(new Map())

const mediaPickerTarget = ref('') // 'favicon' | 'default_meta_image' | ''

const isDirty = computed(() => {
  if (!data.value) return false
  return JSON.stringify({ website: data.value.website, site: data.value.site }) !== savedSnapshot.value || pendingCurrencyChanges.value.size > 0
})
useUnsavedGuard(isDirty)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.getSettings()
    data.value = res
    savedSnapshot.value = JSON.stringify({ website: res.website, site: res.site })
    pendingCurrencyChanges.value = new Map()
  } catch (err) {
    error.value = err.message || 'Could not load settings.'
  } finally {
    loading.value = false
  }
}

function toggleCurrency(cur) {
  cur.enabled = !cur.enabled
  pendingCurrencyChanges.value.set(cur.name, cur.enabled)
}

async function save() {
  if (!data.value) return
  saving.value = true
  try {
    const currency_updates = Array.from(pendingCurrencyChanges.value.entries()).map(([name, enabled]) => ({ name, enabled }))
    const res = await adminApi.saveSettings({
      website: data.value.website,
      site: data.value.site,
      currency_updates,
    })
    data.value = res
    savedSnapshot.value = JSON.stringify({ website: res.website, site: res.site })
    pendingCurrencyChanges.value = new Map()
    toast.success('Settings saved', 'Site configuration updated.')
  } catch (err) {
    toast.error('Failed to save settings', err.message)
  } finally {
    saving.value = false
  }
}

async function clearCache() {
  clearing.value = true
  try {
    await adminApi.clearSiteCache()
    toast.success('Site cache cleared')
  } catch (err) {
    toast.error('Cache clear failed', err.message)
  } finally {
    clearing.value = false
  }
}

function handleMediaPick(url) {
  if (mediaPickerTarget.value === 'favicon') data.value.website.favicon = url
  else if (mediaPickerTarget.value === 'default_meta_image') data.value.site.default_meta_image = url
  mediaPickerTarget.value = ''
}

onMounted(load)
</script>

<template>
  <div class="adm-page">
    <PermissionGate module="settings" action="read" fallback>
      <header class="adm-page-header">
        <div>
          <h1 class="adm-page-title">Site Settings</h1>
          <p class="adm-page-subtitle">Global toggles, brand metadata, social profiles, currencies, and cache controls.</p>
        </div>
        <div class="adm-actions">
          <button v-if="can('settings', 'write')" type="button" class="adm-btn" :disabled="clearing" @click="clearCache">
            <Trash2 :size="14" aria-hidden="true" />
            <span>{{ clearing ? 'Clearing…' : 'Clear Site Cache' }}</span>
          </button>
          <button type="button" class="adm-btn" @click="load">
            <RefreshCw :size="14" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            v-if="can('settings', 'write')"
            type="button"
            class="adm-btn adm-btn--primary"
            :disabled="saving || !isDirty"
            @click="save"
          >
            <Save :size="14" aria-hidden="true" />
            <span>{{ saving ? 'Saving…' : isDirty ? 'Save Settings' : 'Saved' }}</span>
          </button>
        </div>
      </header>

      <div v-if="loading" class="adm-panel adm-panel-body">Loading settings…</div>
      <div v-else-if="error" class="adm-panel">
        <AdminEmptyState tone="error" title="Could not load settings" :description="error">
          <template #actions>
            <button type="button" class="adm-btn adm-btn--primary" @click="load">Retry</button>
          </template>
        </AdminEmptyState>
      </div>

      <div v-else-if="data" class="adm-set-grid">
        <!-- Brand & Behavior -->
        <section class="adm-panel">
          <header class="adm-panel-header"><h2 class="adm-panel-title">General &amp; Features</h2></header>
          <div class="adm-panel-body adm-form-stack">
            <AdminField label="Site Title Prefix">
              <template #default="{ inputId }"><input :id="inputId" v-model="data.website.title_prefix" class="adm-input" placeholder="ERPExtra" /></template>
            </AdminField>

            <AdminField label="Favicon">
              <template #default="{ inputId }">
                <div class="adm-pick-row">
                  <input :id="inputId" v-model="data.website.favicon" class="adm-input adm-mono" />
                  <button type="button" class="adm-btn adm-btn--sm" @click="mediaPickerTarget = 'favicon'"><ImageIcon :size="13" /></button>
                </div>
              </template>
            </AdminField>

            <AdminField label="Default Meta / Social Image">
              <template #default="{ inputId }">
                <div class="adm-pick-row">
                  <input :id="inputId" v-model="data.site.default_meta_image" class="adm-input adm-mono" />
                  <button type="button" class="adm-btn adm-btn--sm" @click="mediaPickerTarget = 'default_meta_image'"><ImageIcon :size="13" /></button>
                </div>
              </template>
            </AdminField>

            <label class="adm-check-row">
              <input v-model="data.site.enable_chatbot" type="checkbox" />
              <span>Show ERPExtra assistant chatbot widget on public pages</span>
            </label>

            <label class="adm-check-row">
              <input v-model="data.website.disable_signup" type="checkbox" />
              <span>Disable public user self-signup on /login</span>
            </label>
          </div>
        </section>

        <!-- Social & Integrations -->
        <section class="adm-panel">
          <header class="adm-panel-header"><h2 class="adm-panel-title">Social Links &amp; Integrations</h2></header>
          <div class="adm-panel-body adm-form-stack">
            <AdminField label="LinkedIn URL"><template #default="{ inputId }"><input :id="inputId" v-model="data.site.social_linkedin" type="url" class="adm-input adm-mono" placeholder="https://linkedin.com/company/..." /></template></AdminField>
            <AdminField label="X / Twitter URL"><template #default="{ inputId }"><input :id="inputId" v-model="data.site.social_twitter" type="url" class="adm-input adm-mono" /></template></AdminField>
            <AdminField label="YouTube URL"><template #default="{ inputId }"><input :id="inputId" v-model="data.site.social_youtube" type="url" class="adm-input adm-mono" /></template></AdminField>
            <AdminField label="Facebook URL"><template #default="{ inputId }"><input :id="inputId" v-model="data.site.social_facebook" type="url" class="adm-input adm-mono" /></template></AdminField>
            <AdminField label="GitHub URL"><template #default="{ inputId }"><input :id="inputId" v-model="data.site.social_github" type="url" class="adm-input adm-mono" /></template></AdminField>

            <div class="adm-int-row">
              <div>
                <strong>YouTube Data API Key</strong>
                <p>Managed in <code>site_config.json</code> (never exposed in the browser).</p>
              </div>
              <span class="adm-badge" :class="data.integrations.youtube_api_configured ? 'adm-badge--success' : 'adm-badge--warning'">
                {{ data.integrations.youtube_api_configured ? 'Configured' : 'Not configured' }}
              </span>
            </div>
          </div>
        </section>

        <!-- Currencies -->
        <section class="adm-panel adm-set-full">
          <header class="adm-panel-header">
            <h2 class="adm-panel-title">Enabled Currencies (Build Your ERP)</h2>
            <span class="adm-muted">System Manager only to toggle</span>
          </header>
          <div class="adm-panel-body adm-cur-grid">
            <label v-for="cur in data.currencies.slice(0, 36)" :key="cur.name" class="adm-cur-chip" :class="{ 'is-on': cur.enabled }">
              <input
                type="checkbox"
                :checked="cur.enabled"
                :disabled="!can('settings', 'manage_currencies')"
                @change="toggleCurrency(cur)"
              />
              <span class="adm-mono"><strong>{{ cur.name }}</strong> {{ cur.symbol }}</span>
            </label>
          </div>
        </section>
      </div>

      <MediaPickerModal :open="Boolean(mediaPickerTarget)" @close="mediaPickerTarget = ''" @select="handleMediaPick" />
    </PermissionGate>
  </div>
</template>

<style scoped>
.adm-set-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(380px, 100%), 1fr)); gap: 16px; }
.adm-set-full { grid-column: 1 / -1; }
.adm-form-stack { display: flex; flex-direction: column; gap: 12px; }
.adm-pick-row { display: flex; gap: 6px; }
.adm-check-row { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; font-size: 13.5px; }

.adm-int-row {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  margin-top: 6px; padding: 10px 12px; border: 1px solid var(--adm-border); border-radius: var(--adm-radius); background: var(--adm-surface-subtle);
}
.adm-int-row p { margin: 2px 0 0; font-size: 12px; color: var(--adm-ink-soft); }
.adm-muted { font-size: 12px; color: var(--adm-ink-faint); }

.adm-cur-grid { display: flex; flex-wrap: wrap; gap: 8px; }
.adm-cur-chip {
  display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px;
  border: 1px solid var(--adm-border); border-radius: var(--adm-radius); font-size: 12.5px; cursor: pointer;
}
.adm-cur-chip.is-on { border-color: var(--adm-accent-border); background: var(--adm-accent-subtle); }
</style>
