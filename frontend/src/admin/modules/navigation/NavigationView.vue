<script setup>
import { computed, onMounted, ref } from 'vue'
import { ArrowDown, ArrowUp, Plus, RefreshCw, Save, Trash2 } from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'
import { useAdminSession } from '@/admin/composables/useAdminSession'
import { useAdminToast } from '@/admin/composables/useAdminToast'
import { useUnsavedGuard } from '@/admin/composables/useUnsavedGuard'
import AdminField from '@/admin/components/AdminField.vue'
import AdminEmptyState from '@/admin/components/AdminEmptyState.vue'
import PermissionGate from '@/admin/components/PermissionGate.vue'

const { can } = useAdminSession()
const toast = useAdminToast()

const loading = ref(true)
const saving = ref(false)
const error = ref('')
const conflictError = ref('')
const form = ref(null)
const savedSnapshot = ref('')

const isDirty = computed(() => form.value && JSON.stringify(form.value) !== savedSnapshot.value)
useUnsavedGuard(isDirty)

const groupedFooterPreview = computed(() => {
  const groups = {}
  for (const item of form.value?.footer_items || []) {
    const key = item.parent_label || 'Links'
    groups[key] = groups[key] || []
    groups[key].push(item)
  }
  return groups
})

async function load() {
  loading.value = true
  error.value = ''
  conflictError.value = ''
  try {
    const data = await adminApi.getNavigation()
    form.value = data
    savedSnapshot.value = JSON.stringify(data)
  } catch (err) {
    error.value = err.message || 'Could not load navigation settings.'
  } finally {
    loading.value = false
  }
}

async function save() {
  if (!form.value) return
  saving.value = true
  conflictError.value = ''
  try {
    const updated = await adminApi.saveNavigation(form.value, form.value.modified)
    form.value = updated
    savedSnapshot.value = JSON.stringify(updated)
    toast.success('Navigation saved', 'Live header and footer shell updated.')
  } catch (err) {
    if (err.code === 'conflict') conflictError.value = err.message
    else toast.error('Save failed', err.message)
  } finally {
    saving.value = false
  }
}

function move(list, idx, delta) {
  const next = idx + delta
  if (next < 0 || next >= list.length) return
  const [item] = list.splice(idx, 1)
  list.splice(next, 0, item)
}

onMounted(load)
</script>

<template>
  <div class="adm-page">
    <PermissionGate module="navigation" action="read" fallback>
      <header class="adm-page-header">
        <div>
          <h1 class="adm-page-title">Navigation &amp; Footer</h1>
          <p class="adm-page-subtitle">Edit top-bar menu links, CTA buttons, footer columns, and contact copy in Website Settings.</p>
        </div>
        <div class="adm-actions">
          <button type="button" class="adm-btn" @click="load">
            <RefreshCw :size="14" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            v-if="can('navigation', 'write')"
            type="button"
            class="adm-btn adm-btn--primary"
            :disabled="saving || !isDirty"
            @click="save"
          >
            <Save :size="14" aria-hidden="true" />
            <span>{{ saving ? 'Saving…' : isDirty ? 'Save Shell' : 'Saved' }}</span>
          </button>
        </div>
      </header>

      <div v-if="conflictError" class="adm-conflict" role="alert">
        <span>{{ conflictError }}</span>
        <button type="button" class="adm-btn adm-btn--sm" @click="load">Reload latest</button>
      </div>

      <div v-if="loading" class="adm-panel adm-panel-body">Loading navigation settings…</div>
      <div v-else-if="error" class="adm-panel">
        <AdminEmptyState tone="error" title="Could not load navigation" :description="error">
          <template #actions>
            <button type="button" class="adm-btn adm-btn--primary" @click="load">Retry</button>
          </template>
        </AdminEmptyState>
      </div>

      <template v-else-if="form">
        <!-- Live Shell Preview -->
        <section class="adm-panel" aria-label="Live header and footer preview">
          <header class="adm-panel-header">
            <h2 class="adm-panel-title">Live Shell Preview</h2>
            <span class="adm-badge">Reflects unsaved edits</span>
          </header>
          <div class="adm-preview-shell">
            <div class="adm-preview-nav">
              <strong>{{ form.navbar.brand_name || 'ERPEXTRA' }}</strong>
              <nav class="adm-preview-links">
                <span v-for="(l, i) in form.top_bar_items" :key="i">{{ l.label || 'Untitled' }}</span>
              </nav>
              <div class="adm-preview-ctas">
                <span class="adm-badge">{{ form.navbar.contact_text || 'Contact Us' }}</span>
                <span class="adm-badge adm-badge--accent">{{ form.navbar.demo_text || 'Request Demo' }}</span>
              </div>
            </div>
            <div class="adm-preview-foot">
              <div>
                <strong>{{ form.footer.company_name || 'ERPEXTRA' }}</strong>
                <p>{{ form.footer.short_description }}</p>
                <small class="adm-mono">{{ form.footer.company_email }} · {{ form.footer.company_phone_number }}</small>
              </div>
              <div class="adm-preview-foot-cols">
                <div v-for="(items, grp) in groupedFooterPreview" :key="grp">
                  <h4>{{ grp }}</h4>
                  <ul>
                    <li v-for="(it, idx) in items" :key="idx">{{ it.label }}</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div class="adm-nav-grid">
          <!-- Top bar items -->
          <section class="adm-panel">
            <header class="adm-panel-header">
              <h2 class="adm-panel-title">Top Navigation Links ({{ form.top_bar_items.length }})</h2>
              <button
                v-if="can('navigation', 'write')"
                type="button"
                class="adm-btn adm-btn--sm"
                @click="form.top_bar_items.push({ label: '', url: '/', parent_label: '', open_in_new_tab: false, right: false })"
              >
                <Plus :size="13" aria-hidden="true" />
                <span>Add Link</span>
              </button>
            </header>
            <div class="adm-panel-body adm-list-stack">
              <div v-for="(item, idx) in form.top_bar_items" :key="idx" class="adm-link-row">
                <input v-model="item.label" class="adm-input" placeholder="Label" aria-label="Link label" />
                <input v-model="item.url" class="adm-input adm-mono" placeholder="/platform" aria-label="Link URL" />
                <label class="adm-mini-chk" title="Open in new tab">
                  <input v-model="item.open_in_new_tab" type="checkbox" />
                  <span>New tab</span>
                </label>
                <div class="adm-actions">
                  <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" :disabled="idx === 0" @click="move(form.top_bar_items, idx, -1)"><ArrowUp :size="13" /></button>
                  <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" :disabled="idx === form.top_bar_items.length - 1" @click="move(form.top_bar_items, idx, 1)"><ArrowDown :size="13" /></button>
                  <button type="button" class="adm-btn adm-btn--sm adm-btn--danger-ghost" @click="form.top_bar_items.splice(idx, 1)"><Trash2 :size="13" /></button>
                </div>
              </div>
            </div>
          </section>

          <!-- Navbar CTAs -->
          <section class="adm-panel">
            <header class="adm-panel-header"><h2 class="adm-panel-title">Header Brand &amp; CTAs</h2></header>
            <div class="adm-panel-body adm-form-stack">
              <AdminField label="Brand Name">
                <template #default="{ inputId }"><input :id="inputId" v-model="form.navbar.brand_name" class="adm-input" /></template>
              </AdminField>
              <div class="adm-grid-2">
                <AdminField label="Contact Button Text"><template #default="{ inputId }"><input :id="inputId" v-model="form.navbar.contact_text" class="adm-input" /></template></AdminField>
                <AdminField label="Contact Button URL"><template #default="{ inputId }"><input :id="inputId" v-model="form.navbar.contact_url" class="adm-input adm-mono" /></template></AdminField>
              </div>
              <div class="adm-grid-2">
                <AdminField label="Primary Demo CTA Text"><template #default="{ inputId }"><input :id="inputId" v-model="form.navbar.demo_text" class="adm-input" /></template></AdminField>
                <AdminField label="Primary Demo CTA URL"><template #default="{ inputId }"><input :id="inputId" v-model="form.navbar.demo_url" class="adm-input adm-mono" /></template></AdminField>
              </div>
            </div>
          </section>

          <!-- Footer Links -->
          <section class="adm-panel">
            <header class="adm-panel-header">
              <h2 class="adm-panel-title">Footer Links ({{ form.footer_items.length }})</h2>
              <button
                v-if="can('navigation', 'write')"
                type="button"
                class="adm-btn adm-btn--sm"
                @click="form.footer_items.push({ label: '', url: '/', parent_label: 'Company', open_in_new_tab: false })"
              >
                <Plus :size="13" aria-hidden="true" />
                <span>Add Link</span>
              </button>
            </header>
            <div class="adm-panel-body adm-list-stack">
              <div v-for="(item, idx) in form.footer_items" :key="idx" class="adm-link-row adm-link-row--3">
                <input v-model="item.parent_label" class="adm-input" placeholder="Column (e.g. Features)" aria-label="Footer column group" />
                <input v-model="item.label" class="adm-input" placeholder="Label" aria-label="Footer link label" />
                <input v-model="item.url" class="adm-input adm-mono" placeholder="/modules" aria-label="Footer link URL" />
                <div class="adm-actions">
                  <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" :disabled="idx === 0" @click="move(form.footer_items, idx, -1)"><ArrowUp :size="13" /></button>
                  <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" :disabled="idx === form.footer_items.length - 1" @click="move(form.footer_items, idx, 1)"><ArrowDown :size="13" /></button>
                  <button type="button" class="adm-btn adm-btn--sm adm-btn--danger-ghost" @click="form.footer_items.splice(idx, 1)"><Trash2 :size="13" /></button>
                </div>
              </div>
            </div>
          </section>

          <!-- Footer Details -->
          <section class="adm-panel">
            <header class="adm-panel-header"><h2 class="adm-panel-title">Footer Copy &amp; Legal</h2></header>
            <div class="adm-panel-body adm-form-stack">
              <AdminField label="Company Name"><template #default="{ inputId }"><input :id="inputId" v-model="form.footer.company_name" class="adm-input" /></template></AdminField>
              <AdminField label="Short Description"><template #default="{ inputId }"><textarea :id="inputId" v-model="form.footer.short_description" rows="2" class="adm-textarea" /></template></AdminField>
              <div class="adm-grid-2">
                <AdminField label="Company Email"><template #default="{ inputId }"><input :id="inputId" v-model="form.footer.company_email" type="email" class="adm-input" /></template></AdminField>
                <AdminField label="Phone Number"><template #default="{ inputId }"><input :id="inputId" v-model="form.footer.company_phone_number" class="adm-input" /></template></AdminField>
              </div>
              <div class="adm-grid-2">
                <AdminField label="Privacy Policy URL"><template #default="{ inputId }"><input :id="inputId" v-model="form.footer.privacy_policy_url" class="adm-input adm-mono" /></template></AdminField>
                <AdminField label="Terms of Service URL"><template #default="{ inputId }"><input :id="inputId" v-model="form.footer.terms_of_service_url" class="adm-input adm-mono" /></template></AdminField>
              </div>
              <AdminField label="Copyright Line"><template #default="{ inputId }"><input :id="inputId" v-model="form.footer.copyright_message" class="adm-input" /></template></AdminField>
            </div>
          </section>
        </div>
      </template>
    </PermissionGate>
  </div>
</template>

<style scoped>
.adm-conflict {
  display: flex; align-items: center; justify-content: space-between; padding: 10px 14px;
  border: 1px solid var(--erp-error); border-radius: var(--adm-radius); background: var(--erp-error-bg); color: var(--erp-error); font-size: 13px;
}
.adm-preview-shell { display: flex; flex-direction: column; }
.adm-preview-nav {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 12px 16px; border-bottom: 1px solid var(--adm-border); background: var(--adm-surface);
}
.adm-preview-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12.5px; color: var(--adm-ink-soft); }
.adm-preview-ctas { display: flex; gap: 6px; }
.adm-preview-foot {
  display: flex; justify-content: space-between; gap: 24px; flex-wrap: wrap;
  padding: 14px 16px; background: var(--adm-surface-subtle); font-size: 12.5px;
}
.adm-preview-foot p { margin: 4px 0; color: var(--adm-ink-soft); max-width: 36ch; }
.adm-preview-foot-cols { display: flex; gap: 28px; flex-wrap: wrap; }
.adm-preview-foot-cols h4 { margin: 0 0 4px; font-size: 11.5px; text-transform: uppercase; color: var(--adm-ink-faint); }
.adm-preview-foot-cols ul { list-style: none; margin: 0; padding: 0; color: var(--adm-ink-soft); }

.adm-nav-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(460px, 100%), 1fr)); gap: 16px; }
.adm-list-stack { display: flex; flex-direction: column; gap: 8px; }
.adm-link-row {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr) auto auto; gap: 6px; align-items: center;
}
.adm-link-row--3 { grid-template-columns: minmax(0, 0.9fr) minmax(0, 1fr) minmax(0, 1.1fr) auto; }
.adm-mini-chk { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; white-space: nowrap; color: var(--adm-ink-soft); }
.adm-form-stack { display: flex; flex-direction: column; gap: 12px; }
.adm-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }

@media (max-width: 680px) {
  .adm-nav-grid { grid-template-columns: minmax(0, 1fr); }
  .adm-link-row, .adm-link-row--3 { grid-template-columns: minmax(0, 1fr); }
}
</style>
