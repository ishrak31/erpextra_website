<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowDown, ArrowLeft, ArrowUp, ExternalLink, Plus, Save, Trash2 } from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'
import { useAdminSession } from '@/admin/composables/useAdminSession'
import { useAdminToast } from '@/admin/composables/useAdminToast'
import { useUnsavedGuard } from '@/admin/composables/useUnsavedGuard'
import AdminField from '@/admin/components/AdminField.vue'
import AdminConfirmDialog from '@/admin/components/AdminConfirmDialog.vue'
import AdminEmptyState from '@/admin/components/AdminEmptyState.vue'

const route = useRoute()
const router = useRouter()
const { can } = useAdminSession()
const toast = useAdminToast()

const loading = ref(true)
const saving = ref(false)
const deleting = ref(false)
const deleteOpen = ref(false)
const error = ref('')
const conflictError = ref('')
const fieldErrors = ref({})

const form = ref(null)
const savedSnapshot = ref('')
const groups = ref([])
const demoModules = ref([])
const activeTab = ref('overview') // overview | challenges | modules | flow | kpis | faqs | seo

const isDirty = computed(() => form.value && JSON.stringify(form.value) !== savedSnapshot.value)
useUnsavedGuard(isDirty)

async function loadAll() {
  loading.value = true
  error.value = ''
  conflictError.value = ''
  try {
    const [detail, grpRes, modRes] = await Promise.all([
      adminApi.getIndustry(String(route.params.name)),
      adminApi.listGroups(),
      adminApi.listModules(),
    ])
    form.value = detail
    savedSnapshot.value = JSON.stringify(detail)
    groups.value = grpRes.rows || []
    demoModules.value = modRes.rows || []
  } catch (err) {
    error.value = err.message || 'Could not load industry.'
  } finally {
    loading.value = false
  }
}

async function save() {
  if (!form.value) return
  saving.value = true
  fieldErrors.value = {}
  conflictError.value = ''
  try {
    const updated = await adminApi.saveIndustry(form.value.name, form.value, form.value.modified)
    form.value = updated
    savedSnapshot.value = JSON.stringify(updated)
    toast.success('Industry saved', `${updated.title} updated and public cache refreshed.`)
  } catch (err) {
    if (err.code === 'conflict') {
      conflictError.value = err.message
    } else {
      fieldErrors.value = err.fieldErrors || {}
      toast.error('Could not save industry', err.message)
    }
  } finally {
    saving.value = false
  }
}

async function confirmDelete() {
  deleting.value = true
  try {
    await adminApi.deleteIndustry(form.value.name)
    savedSnapshot.value = JSON.stringify(form.value)
    toast.success('Industry deleted', form.value.title)
    router.push('/admin/catalog/industries')
  } catch (err) {
    toast.error('Delete failed', err.message)
  } finally {
    deleting.value = false
    deleteOpen.value = false
  }
}

function moveRow(list, idx, delta) {
  const next = idx + delta
  if (next < 0 || next >= list.length) return
  const copy = [...list]
  const [item] = copy.splice(idx, 1)
  copy.splice(next, 0, item)
  return copy
}

onMounted(loadAll)
</script>

<template>
  <div class="adm-page">
    <div v-if="loading" class="adm-panel adm-panel-body">Loading industry editor…</div>
    <div v-else-if="error" class="adm-panel">
      <AdminEmptyState tone="error" title="Could not load industry" :description="error">
        <template #actions>
          <button type="button" class="adm-btn" @click="router.push('/admin/catalog/industries')">Back to catalog</button>
          <button type="button" class="adm-btn adm-btn--primary" @click="loadAll">Retry</button>
        </template>
      </AdminEmptyState>
    </div>

    <template v-else-if="form">
      <header class="adm-page-header">
        <div>
          <div class="adm-crumb">
            <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" @click="router.push('/admin/catalog/industries')">
              <ArrowLeft :size="14" aria-hidden="true" />
              <span>Industries</span>
            </button>
            <span class="adm-mono adm-slug-tag">/industries/{{ form.slug }}</span>
          </div>
          <h1 class="adm-page-title">{{ form.title }}</h1>
        </div>
        <div class="adm-actions">
          <a
            v-if="form.published"
            :href="`/industries/${form.slug}`"
            target="_blank"
            rel="noopener"
            class="adm-btn"
          >
            <span>View Live</span>
            <ExternalLink :size="13" aria-hidden="true" />
          </a>
          <button
            v-if="can('catalog', 'delete')"
            type="button"
            class="adm-btn adm-btn--danger-ghost"
            @click="deleteOpen = true"
          >
            <Trash2 :size="14" aria-hidden="true" />
            <span>Delete</span>
          </button>
          <button
            v-if="can('catalog', 'write')"
            type="button"
            class="adm-btn adm-btn--primary"
            :disabled="saving || !isDirty"
            @click="save"
          >
            <Save :size="14" aria-hidden="true" />
            <span>{{ saving ? 'Saving…' : isDirty ? 'Save Changes' : 'Saved' }}</span>
          </button>
        </div>
      </header>

      <div v-if="conflictError" class="adm-conflict" role="alert">
        <span>{{ conflictError }}</span>
        <button type="button" class="adm-btn adm-btn--sm" @click="loadAll">Reload latest</button>
      </div>

      <div class="adm-panel">
        <div class="adm-tabs" role="tablist">
          <button
            v-for="tab in [
              { id: 'overview', label: 'Overview' },
              { id: 'challenges', label: `Challenges (${form.challenges.length})` },
              { id: 'modules', label: `Modules (${form.modules.length})` },
              { id: 'flow', label: `Value Chain (${form.flow_steps.length})` },
              { id: 'kpis', label: `KPIs (${form.kpis.length})` },
              { id: 'faqs', label: `FAQs (${form.faqs.length})` },
              { id: 'seo', label: 'SEO' },
            ]"
            :key="tab.id"
            type="button"
            role="tab"
            class="adm-tab"
            :aria-selected="activeTab === tab.id"
            @click="activeTab = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>

        <div class="adm-panel-body">
          <!-- Overview -->
          <div v-if="activeTab === 'overview'" class="adm-form-stack">
            <div class="adm-grid-3">
              <AdminField label="Title" required :error="fieldErrors.title">
                <template #default="{ inputId }">
                  <input :id="inputId" v-model="form.title" required class="adm-input" />
                </template>
              </AdminField>
              <AdminField label="Industry Group" required :error="fieldErrors.industry_group">
                <template #default="{ inputId }">
                  <select :id="inputId" v-model="form.industry_group" class="adm-select">
                    <option v-for="g in groups" :key="g.name" :value="g.name">{{ g.title }}</option>
                  </select>
                </template>
              </AdminField>
              <AdminField label="Coverage Level">
                <template #default="{ inputId }">
                  <select :id="inputId" v-model="form.coverage" class="adm-select">
                    <option value="Flagship">Flagship</option>
                    <option value="Configured">Configured</option>
                    <option value="Directory">Directory</option>
                  </select>
                </template>
              </AdminField>
            </div>

            <div class="adm-grid-3">
              <AdminField label="Sort Order">
                <template #default="{ inputId }">
                  <input :id="inputId" v-model.number="form.sort_order" type="number" class="adm-input adm-num" />
                </template>
              </AdminField>
              <AdminField label="Visibility">
                <template #default>
                  <label class="adm-check-row">
                    <input v-model="form.published" type="checkbox" />
                    <span>Published on public website</span>
                  </label>
                </template>
              </AdminField>
            </div>

            <AdminField label="Tagline" hint="One line shown in the Industries mega menu and directory (max 160 chars).">
              <template #default="{ inputId }">
                <input :id="inputId" v-model="form.tagline" maxlength="160" class="adm-input" />
              </template>
            </AdminField>

            <AdminField label="Hero Summary">
              <template #default="{ inputId }">
                <textarea :id="inputId" v-model="form.summary" rows="4" class="adm-textarea" />
              </template>
            </AdminField>

            <AdminField label="Search Synonyms" hint="Comma-separated buyer keywords (e.g. garments, knitwear, apparel).">
              <template #default="{ inputId }">
                <input :id="inputId" v-model="form.synonyms" class="adm-input" />
              </template>
            </AdminField>
          </div>

          <!-- Challenges -->
          <div v-else-if="activeTab === 'challenges'" class="adm-rep-wrap">
            <div class="adm-rep-head">
              <p class="adm-muted">Operational pain points and how ERPExtra resolves them.</p>
              <button type="button" class="adm-btn adm-btn--sm" @click="form.challenges.push({ challenge: '', solution: '' })">
                <Plus :size="13" aria-hidden="true" />
                <span>Add Challenge</span>
              </button>
            </div>
            <div v-for="(row, idx) in form.challenges" :key="idx" class="adm-rep-card">
              <div class="adm-rep-card-top">
                <span class="adm-badge adm-num">#{{ idx + 1 }}</span>
                <div class="adm-actions">
                  <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" :disabled="idx === 0" aria-label="Move up" @click="form.challenges = moveRow(form.challenges, idx, -1)">
                    <ArrowUp :size="13" />
                  </button>
                  <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" :disabled="idx === form.challenges.length - 1" aria-label="Move down" @click="form.challenges = moveRow(form.challenges, idx, 1)">
                    <ArrowDown :size="13" />
                  </button>
                  <button type="button" class="adm-btn adm-btn--sm adm-btn--danger-ghost" aria-label="Remove row" @click="form.challenges.splice(idx, 1)">
                    <Trash2 :size="13" />
                  </button>
                </div>
              </div>
              <div class="adm-grid-2">
                <AdminField label="Challenge">
                  <template #default="{ inputId }">
                    <input :id="inputId" v-model="row.challenge" class="adm-input" />
                  </template>
                </AdminField>
                <AdminField label="ERPExtra Solution">
                  <template #default="{ inputId }">
                    <textarea :id="inputId" v-model="row.solution" rows="2" class="adm-textarea" />
                  </template>
                </AdminField>
              </div>
            </div>
          </div>

          <!-- Modules -->
          <div v-else-if="activeTab === 'modules'" class="adm-rep-wrap">
            <div class="adm-rep-head">
              <p class="adm-muted">Modules recommended for this industry (each module may only appear once).</p>
              <button type="button" class="adm-btn adm-btn--sm" @click="form.modules.push({ module: demoModules[0]?.name || '', relevance: 'Recommended', why: '' })">
                <Plus :size="13" aria-hidden="true" />
                <span>Add Module</span>
              </button>
            </div>
            <div v-for="(row, idx) in form.modules" :key="idx" class="adm-rep-card">
              <div class="adm-rep-card-top">
                <span class="adm-badge adm-num">#{{ idx + 1 }}</span>
                <button type="button" class="adm-btn adm-btn--sm adm-btn--danger-ghost" aria-label="Remove module" @click="form.modules.splice(idx, 1)">
                  <Trash2 :size="13" />
                </button>
              </div>
              <div class="adm-grid-3">
                <AdminField label="Module">
                  <template #default="{ inputId }">
                    <select :id="inputId" v-model="row.module" class="adm-select">
                      <option value="">Select module…</option>
                      <option v-for="m in demoModules" :key="m.name" :value="m.name">{{ m.module_name }}</option>
                    </select>
                  </template>
                </AdminField>
                <AdminField label="Relevance">
                  <template #default="{ inputId }">
                    <select :id="inputId" v-model="row.relevance" class="adm-select">
                      <option value="Core">Core</option>
                      <option value="Recommended">Recommended</option>
                      <option value="Optional">Optional</option>
                    </select>
                  </template>
                </AdminField>
                <AdminField label="Why it matters">
                  <template #default="{ inputId }">
                    <input :id="inputId" v-model="row.why" class="adm-input" />
                  </template>
                </AdminField>
              </div>
            </div>
          </div>

          <!-- Value Chain Flow Steps -->
          <div v-else-if="activeTab === 'flow'" class="adm-rep-wrap">
            <div class="adm-rep-card">
              <div class="adm-rep-card-top">
                <span class="adm-badge">Walkthrough Video</span>
              </div>
              <div class="adm-grid-2">
                <AdminField
                  label="End-to-End Video URL (optional)"
                  hint="Single YouTube, Vimeo, or direct MP4/WebM video displayed above the value chain stages."
                  :error="fieldErrors.flow_video_url"
                >
                  <template #default="{ inputId }">
                    <input
                      :id="inputId"
                      v-model="form.flow_video_url"
                      class="adm-input adm-mono"
                      placeholder="https://youtube.com/watch?v=…"
                    />
                  </template>
                </AdminField>
                <AdminField label="Video Duration" hint="Optional duration badge, e.g. 3:20.">
                  <template #default="{ inputId }">
                    <input
                      :id="inputId"
                      v-model="form.flow_video_duration"
                      class="adm-input adm-mono"
                      placeholder="3:20"
                    />
                  </template>
                </AdminField>
              </div>
            </div>

            <div class="adm-rep-head">
              <p class="adm-muted">Sequential operational stages listed line by line beneath the walkthrough video.</p>
              <button
                type="button"
                class="adm-btn adm-btn--sm"
                @click="form.flow_steps.push({ step_title: '', module: '', documents: '', detail: '', video_url: '', video_duration: '' })"
              >
                <Plus :size="13" aria-hidden="true" />
                <span>Add Stage</span>
              </button>
            </div>
            <div v-for="(row, idx) in form.flow_steps" :key="idx" class="adm-rep-card">
              <div class="adm-rep-card-top">
                <span class="adm-badge adm-num">Stage {{ String(idx + 1).padStart(2, '0') }}</span>
                <div class="adm-actions">
                  <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" :disabled="idx === 0" aria-label="Move stage up" @click="form.flow_steps = moveRow(form.flow_steps, idx, -1)"><ArrowUp :size="13" /></button>
                  <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" :disabled="idx === form.flow_steps.length - 1" aria-label="Move stage down" @click="form.flow_steps = moveRow(form.flow_steps, idx, 1)"><ArrowDown :size="13" /></button>
                  <button type="button" class="adm-btn adm-btn--sm adm-btn--danger-ghost" aria-label="Remove stage" @click="form.flow_steps.splice(idx, 1)"><Trash2 :size="13" /></button>
                </div>
              </div>
              <div class="adm-grid-2">
                <AdminField label="Stage Title">
                  <template #default="{ inputId }"><input :id="inputId" v-model="row.step_title" class="adm-input" /></template>
                </AdminField>
                <AdminField label="Short Description">
                  <template #default="{ inputId }"><input :id="inputId" v-model="row.detail" class="adm-input" /></template>
                </AdminField>
              </div>
            </div>
          </div>

          <!-- KPIs -->
          <div v-else-if="activeTab === 'kpis'" class="adm-rep-wrap">
            <div class="adm-rep-head">
              <p class="adm-muted">Sample industry KPIs showcased on Flagship blueprints.</p>
              <button type="button" class="adm-btn adm-btn--sm" @click="form.kpis.push({ kpi_label: '', sample_value: '', unit: '', description: '' })">
                <Plus :size="13" aria-hidden="true" />
                <span>Add KPI</span>
              </button>
            </div>
            <div v-for="(row, idx) in form.kpis" :key="idx" class="adm-rep-card">
              <div class="adm-rep-card-top">
                <span class="adm-badge adm-num">#{{ idx + 1 }}</span>
                <button type="button" class="adm-btn adm-btn--sm adm-btn--danger-ghost" @click="form.kpis.splice(idx, 1)"><Trash2 :size="13" /></button>
              </div>
              <div class="adm-grid-3">
                <AdminField label="KPI Label"><template #default="{ inputId }"><input :id="inputId" v-model="row.kpi_label" class="adm-input" /></template></AdminField>
                <AdminField label="Sample Value"><template #default="{ inputId }"><input :id="inputId" v-model="row.sample_value" class="adm-input adm-mono" /></template></AdminField>
                <AdminField label="Unit"><template #default="{ inputId }"><input :id="inputId" v-model="row.unit" class="adm-input" /></template></AdminField>
              </div>
              <AdminField label="Description"><template #default="{ inputId }"><input :id="inputId" v-model="row.description" class="adm-input" /></template></AdminField>
            </div>
          </div>

          <!-- FAQs -->
          <div v-else-if="activeTab === 'faqs'" class="adm-rep-wrap">
            <div class="adm-rep-head">
              <p class="adm-muted">Industry-specific frequently asked questions.</p>
              <button type="button" class="adm-btn adm-btn--sm" @click="form.faqs.push({ question: '', answer: '' })">
                <Plus :size="13" aria-hidden="true" />
                <span>Add FAQ</span>
              </button>
            </div>
            <div v-for="(row, idx) in form.faqs" :key="idx" class="adm-rep-card">
              <div class="adm-rep-card-top">
                <span class="adm-badge adm-num">#{{ idx + 1 }}</span>
                <button type="button" class="adm-btn adm-btn--sm adm-btn--danger-ghost" @click="form.faqs.splice(idx, 1)"><Trash2 :size="13" /></button>
              </div>
              <AdminField label="Question"><template #default="{ inputId }"><input :id="inputId" v-model="row.question" class="adm-input" /></template></AdminField>
              <AdminField label="Answer"><template #default="{ inputId }"><textarea :id="inputId" v-model="row.answer" rows="2" class="adm-textarea" /></template></AdminField>
            </div>
          </div>

          <!-- SEO -->
          <div v-else class="adm-form-stack">
            <AdminField label="Meta Title" :hint="`${(form.meta_title || '').length}/70 characters`">
              <template #default="{ inputId }"><input :id="inputId" v-model="form.meta_title" maxlength="70" class="adm-input" /></template>
            </AdminField>
            <AdminField label="Meta Description" :hint="`${(form.meta_description || '').length}/160 recommended characters`">
              <template #default="{ inputId }"><textarea :id="inputId" v-model="form.meta_description" rows="3" class="adm-textarea" /></template>
            </AdminField>
          </div>
        </div>
      </div>

      <AdminConfirmDialog
        :open="deleteOpen"
        title="Delete industry?"
        :message="`Delete '${form.title}' permanently? This removes /industries/${form.slug} from the website.`"
        confirm-label="Delete Industry"
        destructive
        :busy="deleting"
        @confirm="confirmDelete"
        @cancel="deleteOpen = false"
      />
    </template>
  </div>
</template>

<style scoped>
.adm-crumb { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.adm-slug-tag { font-size: 12px; color: var(--adm-ink-faint); }
.adm-conflict {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 10px 14px; border: 1px solid var(--erp-error); border-radius: var(--adm-radius);
  background: var(--erp-error-bg); color: var(--erp-error); font-size: 13px;
}
.adm-form-stack { display: flex; flex-direction: column; gap: 14px; max-width: 960px; }
.adm-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
.adm-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
.adm-check-row { display: inline-flex; align-items: center; gap: 8px; min-height: 34px; cursor: pointer; }
.adm-rep-wrap { display: flex; flex-direction: column; gap: 12px; }
.adm-rep-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.adm-rep-card {
  display: flex; flex-direction: column; gap: 10px;
  padding: 12px 14px; border: 1px solid var(--adm-border); border-radius: var(--adm-radius);
  background: var(--adm-surface-subtle);
}
.adm-rep-card-top { display: flex; align-items: center; justify-content: space-between; }
.adm-muted { margin: 0; font-size: 13px; color: var(--adm-ink-soft); }
</style>
