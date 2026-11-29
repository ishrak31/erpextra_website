<script setup>
import { onMounted, ref, watch } from 'vue'
import { ChevronDown, ChevronRight, RefreshCw, RotateCcw } from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'
import { useAdminSession } from '@/admin/composables/useAdminSession'
import { useAdminToast } from '@/admin/composables/useAdminToast'
import AdminConfirmDialog from '@/admin/components/AdminConfirmDialog.vue'
import AdminEmptyState from '@/admin/components/AdminEmptyState.vue'
import PermissionGate from '@/admin/components/PermissionGate.vue'

const { can } = useAdminSession()
const toast = useAdminToast()

const rows = ref([])
const doctypes = ref([])
const total = ref(0)
const page = ref(1)
const loading = ref(true)
const error = ref('')
const doctypeFilter = ref('')
const docnameFilter = ref('')
const expanded = ref(new Set())

const restoreTarget = ref(null)
const restoring = ref(false)

function formatDate(raw) {
  if (!raw) return '—'
  const d = new Date(raw.replace(' ', 'T'))
  if (Number.isNaN(d.getTime())) return raw
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function summarizeVal(v) {
  if (v === null || v === undefined || v === '') return '(empty)'
  const str = typeof v === 'string' ? v : JSON.stringify(v)
  return str.length > 140 ? `${str.slice(0, 140)}…` : str
}

function toggleExpand(name) {
  const next = new Set(expanded.value)
  if (next.has(name)) next.delete(name)
  else next.add(name)
  expanded.value = next
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.listVersions({
      doctype: doctypeFilter.value,
      docname: docnameFilter.value.trim(),
      page: page.value,
      page_size: 25,
    })
    rows.value = res.rows || []
    total.value = res.total || 0
    if (res.doctypes?.length) doctypes.value = res.doctypes
  } catch (err) {
    error.value = err.message || 'Could not load activity log.'
  } finally {
    loading.value = false
  }
}

async function confirmRestore() {
  if (!restoreTarget.value) return
  restoring.value = true
  try {
    const res = await adminApi.restoreVersion(restoreTarget.value.name)
    toast.success('Version restored', `Reverted ${res.restored_doctype} '${res.restored_docname}' (${res.reverted_versions} edit(s) rolled back).`)
    restoreTarget.value = null
    await load()
  } catch (err) {
    toast.error('Restore failed', err.message)
  } finally {
    restoring.value = false
  }
}

watch(doctypeFilter, () => {
  page.value = 1
  load()
})

onMounted(load)
</script>

<template>
  <div class="adm-page">
    <PermissionGate module="audit" action="read" fallback>
      <header class="adm-page-header">
        <div>
          <h1 class="adm-page-title">Activity &amp; Version History</h1>
          <p class="adm-page-subtitle">Field-level audit trail backed by Frappe Versions, with reversible restore for Pages and Industries.</p>
        </div>
        <button type="button" class="adm-btn" @click="load">
          <RefreshCw :size="14" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </header>

      <div class="adm-panel">
        <div class="adm-toolbar">
          <div class="adm-toolbar-group" style="flex: 1">
            <select v-model="doctypeFilter" class="adm-select" style="width: auto" aria-label="Filter by document type">
              <option value="">All tracked doctypes</option>
              <option v-for="dt in doctypes" :key="dt" :value="dt">{{ dt }}</option>
            </select>
            <input
              v-model="docnameFilter"
              type="search"
              class="adm-input"
              style="max-width: 260px"
              placeholder="Filter exact document name…"
              @keyup.enter="page = 1; load()"
            />
          </div>
          <span class="adm-muted adm-num">{{ total }} revision{{ total === 1 ? '' : 's' }}</span>
        </div>

        <AdminEmptyState v-if="error" tone="error" title="Could not load version history" :description="error">
          <template #actions><button type="button" class="adm-btn adm-btn--primary" @click="load">Retry</button></template>
        </AdminEmptyState>

        <div v-else-if="loading" class="adm-panel-body adm-muted">Loading revisions…</div>

        <AdminEmptyState
          v-else-if="!rows.length"
          title="No tracked versions yet"
          description="Edits to Pages, Industries, Demo Modules, Leads, and Settings are automatically logged here."
        />

        <div v-else class="adm-ver-list">
          <article v-for="v in rows" :key="v.name" class="adm-ver-item">
            <div class="adm-ver-head">
              <button
                type="button"
                class="adm-ver-toggle"
                :aria-expanded="expanded.has(v.name) ? 'true' : 'false'"
                @click="toggleExpand(v.name)"
              >
                <ChevronDown v-if="expanded.has(v.name)" :size="15" aria-hidden="true" />
                <ChevronRight v-else :size="15" aria-hidden="true" />
                <span class="adm-badge">{{ v.doctype }}</span>
                <strong>{{ v.docname }}</strong>
                <span class="adm-ver-summary">
                  {{ v.changed.length }} field{{ v.changed.length === 1 ? '' : 's' }}
                  <template v-if="v.added_count || v.removed_count || v.row_changed_count">
                    · +{{ v.added_count }} / -{{ v.removed_count }} / ~{{ v.row_changed_count }} child rows
                  </template>
                </span>
              </button>

              <div class="adm-ver-right">
                <span class="adm-ver-meta adm-num">{{ v.user }} · {{ formatDate(v.creation) }}</span>
                <button
                  v-if="v.can_restore && can('audit', 'restore')"
                  type="button"
                  class="adm-btn adm-btn--sm"
                  @click="restoreTarget = v"
                >
                  <RotateCcw :size="12" aria-hidden="true" />
                  <span>Restore Prior</span>
                </button>
              </div>
            </div>

            <div v-if="expanded.has(v.name)" class="adm-ver-diff">
              <p v-if="!v.changed.length" class="adm-muted">Only child-table rows changed in this revision.</p>
              <table v-else class="adm-diff-table">
                <thead>
                  <tr>
                    <th scope="col">Field</th>
                    <th scope="col">Before</th>
                    <th scope="col">After</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(c, i) in v.changed" :key="i">
                    <td class="adm-mono">{{ c.field }}</td>
                    <td class="adm-diff-old">{{ summarizeVal(c.old) }}</td>
                    <td class="adm-diff-new">{{ summarizeVal(c.new) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </article>
        </div>

        <div v-if="total > 25" class="adm-pager">
          <button type="button" class="adm-btn adm-btn--sm" :disabled="page <= 1" @click="page--; load()">Previous</button>
          <span class="adm-muted adm-num">Page {{ page }}</span>
          <button type="button" class="adm-btn adm-btn--sm" :disabled="page * 25 >= total" @click="page++; load()">Next</button>
        </div>
      </div>

      <AdminConfirmDialog
        :open="Boolean(restoreTarget)"
        title="Restore previous version?"
        :message="`Roll back ${restoreTarget?.doctype} '${restoreTarget?.docname}' to its state immediately before the edit on ${formatDate(restoreTarget?.creation)}? The restore itself is recorded as a new version.`"
        confirm-label="Restore Version"
        :busy="restoring"
        @confirm="confirmRestore"
        @cancel="restoreTarget = null"
      />
    </PermissionGate>
  </div>
</template>

<style scoped>
.adm-muted { font-size: 13px; color: var(--adm-ink-soft); margin: 0; }
.adm-ver-list { display: flex; flex-direction: column; }
.adm-ver-item { border-bottom: 1px solid var(--adm-border); }
.adm-ver-item:last-child { border-bottom: 0; }
.adm-ver-head {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 10px 14px;
}
.adm-ver-toggle {
  display: inline-flex; align-items: center; gap: 8px; border: 0; background: transparent;
  padding: 0; color: var(--adm-ink); font: inherit; cursor: pointer; text-align: left;
}
.adm-ver-summary { font-size: 12.5px; color: var(--adm-ink-soft); }
.adm-ver-right { display: flex; align-items: center; gap: 10px; }
.adm-ver-meta { font-size: 12px; color: var(--adm-ink-faint); }

.adm-ver-diff { padding: 0 14px 12px 36px; }
.adm-diff-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.adm-diff-table th, .adm-diff-table td {
  padding: 6px 8px; border: 1px solid var(--adm-border); text-align: left; vertical-align: top;
}
.adm-diff-table th { background: var(--adm-surface-subtle); font-weight: 600; color: var(--adm-ink-soft); }
.adm-diff-old { background: var(--erp-error-bg); color: var(--adm-ink); word-break: break-word; }
.adm-diff-new { background: var(--erp-success-bg); color: var(--adm-ink); word-break: break-word; }

.adm-pager { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 10px 14px; border-top: 1px solid var(--adm-border); }
</style>
