<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Download, Mail, MessageCircle, RefreshCw, Search, Trash2 } from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'
import { useAdminSession } from '@/admin/composables/useAdminSession'
import { useAdminToast } from '@/admin/composables/useAdminToast'
import AdminDataTable from '@/admin/components/AdminDataTable.vue'
import AdminDrawer from '@/admin/components/AdminDrawer.vue'
import AdminConfirmDialog from '@/admin/components/AdminConfirmDialog.vue'
import AdminField from '@/admin/components/AdminField.vue'
import AdminEmptyState from '@/admin/components/AdminEmptyState.vue'
import PermissionGate from '@/admin/components/PermissionGate.vue'

const route = useRoute()
const router = useRouter()
const { can } = useAdminSession()
const toast = useAdminToast()

const rows = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 25
const loading = ref(true)
const error = ref('')
const staff = ref([])
const statuses = ref(['New', 'Contacted', 'Qualified', 'Won', 'Lost', 'Spam'])
const selectedKeys = ref([])

const filters = reactive({
  lead_type: 'all',
  status: '',
  assigned_to: '',
  date_from: '',
  date_to: '',
})
const search = ref('')
const sortKey = ref('creation')
const sortDir = ref('desc')

const bulkStatus = ref('')
const bulkAssignee = ref('')
const bulkBusy = ref(false)
const exporting = ref(false)

// Detail drawer
const activeLead = ref(null)
const drawerOpen = ref(false)
const drawerLoading = ref(false)
const savingLead = ref(false)
const conflictError = ref('')
const editForm = reactive({
  status: 'New',
  assigned_to: '',
  next_follow_up: '',
  internal_notes: '',
})
const originalSnapshot = ref('')

// Delete confirmation
const deleteTarget = ref(null)
const deleting = ref(false)

const isDirty = computed(() => {
  if (!activeLead.value) return false
  return JSON.stringify(editForm) !== originalSnapshot.value
})

const columns = [
  { key: 'contact_name', label: 'Lead', sortable: true },
  { key: 'lead_type', label: 'Source', sortable: true, width: '110px' },
  { key: 'category', label: 'Topic / Industry' },
  { key: 'estimate', label: 'Estimate', align: 'right', mono: true, width: '115px' },
  { key: 'status', label: 'Status', sortable: true, width: '110px' },
  { key: 'assigned_to', label: 'Owner', width: '140px' },
  { key: 'next_follow_up', label: 'Follow-up', sortable: true, mono: true, width: '110px' },
  { key: 'creation', label: 'Received', sortable: true, mono: true, width: '135px' },
]

function rowCompositeKey(row) {
  return `${row.lead_type}:${row.name}`
}

const keyedRows = computed(() => rows.value.map((r) => ({ ...r, _key: rowCompositeKey(r) })))

function statusBadgeClass(status) {
  if (status === 'Won') return 'adm-badge--success'
  if (status === 'Qualified') return 'adm-badge--accent'
  if (status === 'New') return 'adm-badge--warning'
  if (status === 'Spam' || status === 'Lost') return 'adm-badge--error'
  return ''
}

function formatDate(raw) {
  if (!raw) return '—'
  const d = new Date(raw.replace(' ', 'T'))
  if (Number.isNaN(d.getTime())) return raw
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

async function fetchLeads() {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.listLeads({
      filters: { ...filters },
      search: search.value,
      order_by: `${sortKey.value} ${sortDir.value}`,
      page: page.value,
      page_size: pageSize,
    })
    rows.value = res.rows || []
    total.value = res.total || 0
    staff.value = res.staff || []
    if (res.statuses?.length) statuses.value = res.statuses
    selectedKeys.value = []
  } catch (err) {
    error.value = err.message || 'Could not load leads.'
  } finally {
    loading.value = false
  }
}

async function openLead(leadType, name) {
  drawerOpen.value = true
  drawerLoading.value = true
  conflictError.value = ''
  try {
    const detail = await adminApi.getLead(leadType, name)
    activeLead.value = detail
    editForm.status = detail.status || 'New'
    editForm.assigned_to = detail.assigned_to || ''
    editForm.next_follow_up = detail.next_follow_up || ''
    editForm.internal_notes = detail.internal_notes || ''
    originalSnapshot.value = JSON.stringify(editForm)
  } catch (err) {
    toast.error('Could not load lead', err.message)
    drawerOpen.value = false
  } finally {
    drawerLoading.value = false
  }
}

function handleRowClick(row) {
  openLead(row.lead_type, row.name)
}

function closeDrawer() {
  drawerOpen.value = false
  activeLead.value = null
  if (route.query.id) {
    router.replace({ query: {} })
  }
}

async function saveLead() {
  if (!activeLead.value) return
  savingLead.value = true
  conflictError.value = ''
  try {
    const updated = await adminApi.updateLead(
      activeLead.value.lead_type,
      activeLead.value.name,
      { ...editForm },
      activeLead.value.modified
    )
    activeLead.value = updated
    editForm.status = updated.status || 'New'
    editForm.assigned_to = updated.assigned_to || ''
    editForm.next_follow_up = updated.next_follow_up || ''
    editForm.internal_notes = updated.internal_notes || ''
    originalSnapshot.value = JSON.stringify(editForm)
    toast.success('Lead updated', `${updated.contact_name} is now ${updated.status}.`)
    fetchLeads()
  } catch (err) {
    if (err.code === 'conflict') {
      conflictError.value = err.message
    } else {
      toast.error('Could not save lead', err.message)
    }
  } finally {
    savingLead.value = false
  }
}

async function applyBulkAction() {
  if (!selectedKeys.value.length || (!bulkStatus.value && !bulkAssignee.value)) return
  bulkBusy.value = true
  try {
    const items = selectedKeys.value.map((k) => {
      const idx = k.indexOf(':')
      return { lead_type: k.slice(0, idx), name: k.slice(idx + 1) }
    })
    const res = await adminApi.bulkUpdateLeads(items, bulkStatus.value, bulkAssignee.value || null)
    toast.success('Leads updated', `Updated ${res.updated} lead(s).`)
    bulkStatus.value = ''
    bulkAssignee.value = ''
    await fetchLeads()
  } catch (err) {
    toast.error('Bulk update failed', err.message)
  } finally {
    bulkBusy.value = false
  }
}

async function confirmDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await adminApi.deleteLead(deleteTarget.value.lead_type, deleteTarget.value.name)
    toast.success('Lead deleted', deleteTarget.value.contact_name)
    deleteTarget.value = null
    closeDrawer()
    await fetchLeads()
  } catch (err) {
    toast.error('Delete failed', err.message)
  } finally {
    deleting.value = false
  }
}

async function exportCsv() {
  exporting.value = true
  try {
    const res = await adminApi.exportLeadsCsv({ ...filters }, search.value)
    const blob = new Blob([res.content], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = res.filename || 'erpextra-leads.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    toast.success('Export ready', `Downloaded ${res.row_count} lead(s).`)
  } catch (err) {
    toast.error('Export failed', err.message)
  } finally {
    exporting.value = false
  }
}

function handleSort({ key, dir }) {
  sortKey.value = key
  sortDir.value = dir
  page.value = 1
  fetchLeads()
}

function whatsappHref(num) {
  const digits = String(num || '').replace(/[^0-9]/g, '')
  return digits ? `https://wa.me/${digits}` : ''
}

watch(
  () => [filters.lead_type, filters.status, filters.assigned_to, filters.date_from, filters.date_to],
  () => {
    page.value = 1
    fetchLeads()
  }
)

onMounted(async () => {
  await fetchLeads()
  if (route.query.type && route.query.id) {
    openLead(String(route.query.type), String(route.query.id))
  }
})
</script>

<template>
  <div class="adm-page">
    <PermissionGate module="leads" action="read" fallback>
      <header class="adm-page-header">
        <div>
          <h1 class="adm-page-title">Leads Inbox</h1>
          <p class="adm-page-subtitle">Contact inquiries and tailored ERP demo requests in one triage queue.</p>
        </div>
        <div class="adm-actions">
          <button
            v-if="can('leads', 'export')"
            type="button"
            class="adm-btn"
            :disabled="exporting"
            @click="exportCsv"
          >
            <Download :size="14" aria-hidden="true" />
            <span>{{ exporting ? 'Exporting…' : 'Export CSV' }}</span>
          </button>
          <button type="button" class="adm-btn" @click="fetchLeads">
            <RefreshCw :size="14" aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      <div class="adm-panel">
        <!-- Type tabs -->
        <div class="adm-tabs" role="tablist" aria-label="Lead source filter">
          <button
            v-for="tab in [
              { id: 'all', label: 'All Leads' },
              { id: 'demo', label: 'Tailored Demo' },
              { id: 'contact', label: 'Contact Us' },
            ]"
            :key="tab.id"
            type="button"
            role="tab"
            class="adm-tab"
            :aria-selected="filters.lead_type === tab.id"
            @click="filters.lead_type = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- Filters toolbar -->
        <div class="adm-toolbar">
          <div class="adm-toolbar-group" style="flex: 1">
            <div class="adm-search-inline">
              <Search :size="14" aria-hidden="true" />
              <input
                v-model="search"
                type="search"
                class="adm-input"
                placeholder="Search name, company, email, modules…"
                @keyup.enter="page = 1; fetchLeads()"
              />
            </div>

            <select v-model="filters.status" class="adm-select adm-filter-sel" aria-label="Filter by status">
              <option value="">All statuses</option>
              <option v-for="s in statuses" :key="s" :value="s">{{ s }}</option>
            </select>

            <select v-model="filters.assigned_to" class="adm-select adm-filter-sel" aria-label="Filter by owner">
              <option value="">Any owner</option>
              <option value="__unassigned__">Unassigned</option>
              <option v-for="u in staff" :key="u.name" :value="u.name">{{ u.full_name || u.name }}</option>
            </select>
          </div>

          <div v-if="selectedKeys.length && can('leads', 'write')" class="adm-toolbar-group adm-bulk-bar">
            <span class="adm-num">{{ selectedKeys.length }} selected</span>
            <select v-model="bulkStatus" class="adm-select adm-filter-sel" aria-label="Bulk set status">
              <option value="">Set status…</option>
              <option v-for="s in statuses" :key="s" :value="s">{{ s }}</option>
            </select>
            <select v-model="bulkAssignee" class="adm-select adm-filter-sel" aria-label="Bulk assign owner">
              <option value="">Assign to…</option>
              <option value="__clear__">Unassign</option>
              <option v-for="u in staff" :key="u.name" :value="u.name">{{ u.full_name || u.name }}</option>
            </select>
            <button
              type="button"
              class="adm-btn adm-btn--primary adm-btn--sm"
              :disabled="bulkBusy || (!bulkStatus && !bulkAssignee)"
              @click="applyBulkAction"
            >
              Apply
            </button>
          </div>
        </div>

        <AdminEmptyState v-if="error" tone="error" title="Could not load leads" :description="error">
          <template #actions>
            <button type="button" class="adm-btn adm-btn--primary" @click="fetchLeads">Retry</button>
          </template>
        </AdminEmptyState>

        <AdminDataTable
          v-else
          caption="Website leads queue"
          :columns="columns"
          :rows="keyedRows"
          row-key="_key"
          :loading="loading"
          :selectable="can('leads', 'write')"
          v-model:selected-keys="selectedKeys"
          :sort-key="sortKey"
          :sort-dir="sortDir"
          :page="page"
          :page-size="pageSize"
          :total="total"
          clickable-rows
          @sort="handleSort"
          @row-click="handleRowClick"
          @page-change="(p) => { page = p; fetchLeads() }"
        >
          <template #cell-contact_name="{ row }">
            <div class="adm-lead-cell">
              <strong>{{ row.contact_name }}</strong>
              <span class="adm-lead-sub">{{ row.company ? `${row.company} · ` : '' }}{{ row.email }}</span>
            </div>
          </template>

          <template #cell-lead_type="{ row }">
            <span class="adm-badge" :class="row.lead_type === 'demo' ? 'adm-badge--accent' : ''">
              {{ row.lead_type === 'demo' ? 'Demo' : 'Contact' }}
            </span>
          </template>

          <template #cell-category="{ row }">
            <div class="adm-lead-cell">
              <span>{{ row.category }}</span>
              <span v-if="row.summary" class="adm-lead-sub">{{ row.summary }}</span>
            </div>
          </template>

          <template #cell-estimate="{ value }">
            {{ value || '—' }}
          </template>

          <template #cell-status="{ value }">
            <span class="adm-badge" :class="statusBadgeClass(value)">{{ value }}</span>
          </template>

          <template #cell-assigned_to="{ value }">
            <span class="adm-muted-sm">{{ value || 'Unassigned' }}</span>
          </template>

          <template #cell-next_follow_up="{ value }">
            {{ value || '—' }}
          </template>

          <template #cell-creation="{ value }">
            {{ formatDate(value) }}
          </template>

          <template #empty>
            <AdminEmptyState
              title="No leads found"
              description="Inquiries submitted via Contact Us and Build Your ERP appear here automatically."
            />
          </template>
        </AdminDataTable>
      </div>

      <!-- Detail & Triage Drawer -->
      <AdminDrawer
        :open="drawerOpen"
        :title="activeLead?.contact_name || 'Lead Details'"
        :subtitle="activeLead ? `${activeLead.doctype} · ${activeLead.name}` : ''"
        width="600px"
        :dirty="isDirty"
        @close="closeDrawer"
      >
        <div v-if="drawerLoading" class="adm-muted">Loading lead record…</div>
        <div v-else-if="activeLead" class="adm-lead-detail">
          <div v-if="conflictError" class="adm-conflict-banner" role="alert">
            <span>{{ conflictError }}</span>
            <button
              type="button"
              class="adm-btn adm-btn--sm"
              @click="openLead(activeLead.lead_type, activeLead.name)"
            >
              Reload latest
            </button>
          </div>

          <!-- Quick contact bar -->
          <div class="adm-lead-contact-bar">
            <a
              v-if="activeLead.email"
              :href="`mailto:${activeLead.email}?subject=${encodeURIComponent('Re: ERPExtra Inquiry')}`"
              class="adm-btn adm-btn--sm"
            >
              <Mail :size="13" aria-hidden="true" />
              <span>Email {{ activeLead.email }}</span>
            </a>
            <a
              v-if="activeLead.whatsapp_number"
              :href="whatsappHref(activeLead.whatsapp_number)"
              target="_blank"
              rel="noopener"
              class="adm-btn adm-btn--sm"
            >
              <MessageCircle :size="13" aria-hidden="true" />
              <span>{{ activeLead.whatsapp_number }}</span>
            </a>
          </div>

          <!-- Immutable customer submission -->
          <section class="adm-section-box">
            <h2 class="adm-section-heading">
              {{ activeLead.lead_type === 'demo' ? 'Submitted Quote Snapshot (Read-only)' : 'Original Inquiry (Read-only)' }}
            </h2>

            <template v-if="activeLead.lead_type === 'demo'">
              <dl class="adm-meta-grid">
                <div><dt>Company</dt><dd>{{ activeLead.company || '—' }}</dd></div>
                <div><dt>Company Size</dt><dd>{{ activeLead.company_size || '—' }}</dd></div>
                <div><dt>Industry</dt><dd>{{ activeLead.industry_label || activeLead.industry || '—' }}</dd></div>
                <div><dt>Est. Duration</dt><dd class="adm-num">{{ activeLead.estimated_week || '—' }}</dd></div>
                <div><dt>Module Price</dt><dd class="adm-mono">{{ activeLead.estimated_module_price || '—' }}</dd></div>
                <div><dt>Implementation</dt><dd class="adm-mono">{{ activeLead.estimated_implementation_cost || '—' }}</dd></div>
                <div><dt>Grand Total</dt><dd class="adm-mono"><strong>{{ activeLead.total || '—' }}</strong></dd></div>
                <div><dt>Currency</dt><dd class="adm-mono">{{ activeLead.currency }}</dd></div>
              </dl>

              <div v-if="activeLead.items_list?.length" class="adm-chip-group">
                <span class="adm-mini-label">Selected Modules ({{ activeLead.total_items }})</span>
                <div class="adm-chips">
                  <span v-for="mod in activeLead.items_list" :key="mod" class="adm-badge adm-badge--accent">
                    {{ mod }}
                  </span>
                </div>
              </div>

              <div v-if="activeLead.focus_areas_list?.length" class="adm-chip-group">
                <span class="adm-mini-label">Operational Priorities</span>
                <div class="adm-chips">
                  <span v-for="area in activeLead.focus_areas_list" :key="area" class="adm-badge">
                    {{ area }}
                  </span>
                </div>
              </div>
            </template>

            <template v-else>
              <dl class="adm-meta-grid">
                <div><dt>Query Type</dt><dd>{{ activeLead.query_type || '—' }}</dd></div>
                <div><dt>Company</dt><dd>{{ activeLead.company || '—' }}</dd></div>
                <div><dt>Source Page</dt><dd class="adm-mono">{{ activeLead.source_page || '—' }}</dd></div>
                <div><dt>Received</dt><dd class="adm-mono">{{ formatDate(activeLead.creation) }}</dd></div>
              </dl>
              <div v-if="activeLead.subject" class="adm-msg-block">
                <span class="adm-mini-label">Subject</span>
                <p><strong>{{ activeLead.subject }}</strong></p>
              </div>
              <div class="adm-msg-block">
                <span class="adm-mini-label">Message</span>
                <p class="adm-pre-wrap">{{ activeLead.message || '—' }}</p>
              </div>
            </template>
          </section>

          <!-- Editable workflow fields -->
          <form class="adm-workflow-form" @submit.prevent="saveLead">
            <h2 class="adm-section-heading">Triage &amp; Follow-up</h2>

            <div class="adm-form-grid-2">
              <AdminField label="Status">
                <template #default="{ inputId }">
                  <select :id="inputId" v-model="editForm.status" class="adm-select" :disabled="!can('leads', 'write')">
                    <option v-for="s in statuses" :key="s" :value="s">{{ s }}</option>
                  </select>
                </template>
              </AdminField>

              <AdminField label="Assigned To">
                <template #default="{ inputId }">
                  <select :id="inputId" v-model="editForm.assigned_to" class="adm-select" :disabled="!can('leads', 'write')">
                    <option value="">Unassigned</option>
                    <option v-for="u in staff" :key="u.name" :value="u.name">{{ u.full_name || u.name }}</option>
                  </select>
                </template>
              </AdminField>
            </div>

            <AdminField label="Next Follow-up Date">
              <template #default="{ inputId }">
                <input :id="inputId" v-model="editForm.next_follow_up" type="date" class="adm-input" :disabled="!can('leads', 'write')" />
              </template>
            </AdminField>

            <AdminField label="Internal Notes" hint="Visible only to admin panel staff; sanitized on save.">
              <template #default="{ inputId }">
                <textarea
                  :id="inputId"
                  v-model="editForm.internal_notes"
                  rows="5"
                  class="adm-textarea"
                  placeholder="Call notes, qualification details, next steps…"
                  :disabled="!can('leads', 'write')"
                />
              </template>
            </AdminField>
          </form>
        </div>

        <template #footer>
          <button
            v-if="activeLead && can('leads', 'delete')"
            type="button"
            class="adm-btn adm-btn--danger-ghost"
            style="margin-right: auto"
            @click="deleteTarget = activeLead"
          >
            <Trash2 :size="14" aria-hidden="true" />
            <span>Delete</span>
          </button>
          <button type="button" class="adm-btn" @click="closeDrawer">Close</button>
          <button
            v-if="can('leads', 'write')"
            type="button"
            class="adm-btn adm-btn--primary"
            :disabled="savingLead || !isDirty"
            @click="saveLead"
          >
            {{ savingLead ? 'Saving…' : 'Save Changes' }}
          </button>
        </template>
      </AdminDrawer>

      <AdminConfirmDialog
        :open="Boolean(deleteTarget)"
        title="Delete lead record?"
        :message="`Permanently delete ${deleteTarget?.contact_name || ''} (${deleteTarget?.name || ''})? This cannot be undone.`"
        confirm-label="Delete Lead"
        destructive
        :busy="deleting"
        @confirm="confirmDelete"
        @cancel="deleteTarget = null"
      />
    </PermissionGate>
  </div>
</template>

<style scoped>
.adm-search-inline {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 220px;
  max-width: 320px;
  flex: 1;
}

.adm-search-inline svg {
  position: absolute;
  left: 10px;
  color: var(--adm-ink-faint);
  pointer-events: none;
}

.adm-search-inline .adm-input {
  padding-left: 30px;
}

.adm-filter-sel {
  width: auto;
  min-width: 132px;
}

.adm-bulk-bar {
  padding: 4px 8px;
  border: 1px solid var(--adm-accent-border);
  border-radius: var(--adm-radius);
  background: var(--adm-accent-subtle);
  font-size: 12.5px;
}

.adm-lead-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.adm-lead-cell strong {
  font-weight: 600;
  color: var(--adm-ink);
}

.adm-lead-sub {
  font-size: 12px;
  color: var(--adm-ink-faint);
  max-width: 280px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.adm-muted-sm {
  font-size: 12.5px;
  color: var(--adm-ink-soft);
}

.adm-lead-detail {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.adm-conflict-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid var(--erp-error);
  border-radius: var(--adm-radius);
  background: var(--erp-error-bg);
  color: var(--erp-error);
  font-size: 12.5px;
}

.adm-lead-contact-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.adm-section-box {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--adm-border);
  border-radius: var(--adm-radius);
  background: var(--adm-surface-subtle);
}

.adm-section-heading {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--adm-ink-faint);
}

.adm-meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 16px;
  margin: 0;
}

.adm-meta-grid dt {
  font-size: 11.5px;
  color: var(--adm-ink-faint);
}

.adm-meta-grid dd {
  margin: 2px 0 0;
  font-size: 13px;
  color: var(--adm-ink);
}

.adm-chip-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.adm-mini-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--adm-ink-soft);
}

.adm-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.adm-msg-block p {
  margin: 4px 0 0;
  font-size: 13.5px;
}

.adm-pre-wrap {
  white-space: pre-wrap;
}

.adm-workflow-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.adm-form-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
</style>
