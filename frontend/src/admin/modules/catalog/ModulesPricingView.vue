<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { Plus, RefreshCw, Save, Trash2 } from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'
import { useAdminSession } from '@/admin/composables/useAdminSession'
import { useAdminToast } from '@/admin/composables/useAdminToast'
import AdminDialog from '@/admin/components/AdminDialog.vue'
import AdminConfirmDialog from '@/admin/components/AdminConfirmDialog.vue'
import AdminField from '@/admin/components/AdminField.vue'
import AdminEmptyState from '@/admin/components/AdminEmptyState.vue'
import PermissionGate from '@/admin/components/PermissionGate.vue'

const { can } = useAdminSession()
const toast = useAdminToast()

const rows = ref([])
const originalRows = ref([])
const currencies = ref([])
const moduleTypes = ref(['Core Module', 'Operational', 'Industry'])
const loading = ref(true)
const error = ref('')
const savingBulk = ref(false)

// Configurator live simulator
const selectedForSim = ref([])

// Create modal
const createOpen = ref(false)
const creating = ref(false)
const createErrors = ref({})
const createForm = reactive({
  module_name: '',
  module_type: 'Operational',
  implementation_duration: 14,
  module_price: 2500,
  implementation_cost: 800,
  pricing_currency: 'USD',
})

const deleteTarget = ref(null)
const deleting = ref(false)

const dirtyUpdates = computed(() => {
  const origMap = new Map(originalRows.value.map((r) => [r.name, r]))
  return rows.value.filter((r) => {
    const o = origMap.get(r.name)
    if (!o) return false
    return (
      Number(r.module_price) !== Number(o.module_price) ||
      Number(r.implementation_cost) !== Number(o.implementation_cost) ||
      Number(r.implementation_duration) !== Number(o.implementation_duration) ||
      r.pricing_currency !== o.pricing_currency
    )
  })
})

const simTotals = computed(() => {
  const picked = rows.value.filter((r) => selectedForSim.value.includes(r.name))
  const modPrice = picked.reduce((acc, r) => acc + Number(r.module_price || 0), 0)
  const implCost = picked.reduce((acc, r) => acc + Number(r.implementation_cost || 0), 0)
  const days = picked.reduce((acc, r) => acc + Number(r.implementation_duration || 0), 0)
  const currency = picked[0]?.pricing_currency || 'USD'
  const weeks = Math.floor(days / 7)
  const remDays = days % 7
  return { count: picked.length, modPrice, implCost, total: modPrice + implCost, days, weeks, remDays, currency }
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.listModules()
    rows.value = (res.rows || []).map((r) => ({ ...r }))
    originalRows.value = (res.rows || []).map((r) => ({ ...r }))
    currencies.value = res.currencies || [{ name: 'USD', symbol: '$' }]
    if (res.module_types?.length) moduleTypes.value = res.module_types
    if (!selectedForSim.value.length && rows.value.length) {
      selectedForSim.value = rows.value.slice(0, 3).map((r) => r.name)
    }
  } catch (err) {
    error.value = err.message || 'Could not load demo modules.'
  } finally {
    loading.value = false
  }
}

async function saveBulkPricing() {
  if (!dirtyUpdates.value.length) return
  savingBulk.value = true
  try {
    const res = await adminApi.bulkUpdateModules(
      dirtyUpdates.value.map((r) => ({
        name: r.name,
        module_price: Number(r.module_price || 0),
        implementation_cost: Number(r.implementation_cost || 0),
        implementation_duration: Number(r.implementation_duration || 0),
        pricing_currency: r.pricing_currency,
      }))
    )
    toast.success('Pricing updated', `Saved ${res.updated} module(s) and refreshed public configurator cache.`)
    await load()
  } catch (err) {
    toast.error('Failed to save pricing', err.message)
  } finally {
    savingBulk.value = false
  }
}

function applyBulkCurrency(cur) {
  if (!cur) return
  rows.value.forEach((r) => {
    r.pricing_currency = cur
  })
}

async function createModule() {
  creating.value = true
  createErrors.value = {}
  try {
    await adminApi.saveModule(null, { ...createForm })
    toast.success('Module created', createForm.module_name)
    createOpen.value = false
    createForm.module_name = ''
    await load()
  } catch (err) {
    createErrors.value = err.fieldErrors || {}
    toast.error('Could not create module', err.message)
  } finally {
    creating.value = false
  }
}

async function confirmDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await adminApi.deleteModule(deleteTarget.value.name)
    toast.success('Module deleted', deleteTarget.value.module_name)
    deleteTarget.value = null
    await load()
  } catch (err) {
    toast.error('Cannot delete module', err.message)
  } finally {
    deleting.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="adm-page">
    <PermissionGate module="catalog" action="read" fallback>
      <header class="adm-page-header">
        <div>
          <h1 class="adm-page-title">Demo Modules &amp; Pricing</h1>
          <p class="adm-page-subtitle">Inline price, implementation cost, and go-live duration editor for the public Build Your ERP configurator.</p>
        </div>
        <div class="adm-actions">
          <button type="button" class="adm-btn" @click="load">
            <RefreshCw :size="14" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            v-if="can('catalog', 'write') && dirtyUpdates.length"
            type="button"
            class="adm-btn adm-btn--primary"
            :disabled="savingBulk"
            @click="saveBulkPricing"
          >
            <Save :size="14" aria-hidden="true" />
            <span>{{ savingBulk ? 'Saving…' : `Save ${dirtyUpdates.length} Change${dirtyUpdates.length === 1 ? '' : 's'}` }}</span>
          </button>
          <button
            v-if="can('catalog', 'create')"
            type="button"
            class="adm-btn"
            :class="dirtyUpdates.length ? '' : 'adm-btn--primary'"
            @click="createOpen = true"
          >
            <Plus :size="14" aria-hidden="true" />
            <span>New Module</span>
          </button>
        </div>
      </header>

      <div class="adm-panel">
        <div class="adm-toolbar">
          <span class="adm-muted">Edit prices directly in the grid. Tick rows on the left to test configurator totals below.</span>
          <div v-if="can('catalog', 'write')" class="adm-toolbar-group">
            <label for="bulk-cur-sel" class="adm-muted">Set all currency:</label>
            <select id="bulk-cur-sel" class="adm-select" style="width: auto" @change="applyBulkCurrency($event.target.value); $event.target.value = ''">
              <option value="">Choose…</option>
              <option v-for="c in currencies" :key="c.name" :value="c.name">{{ c.name }} ({{ c.symbol }})</option>
            </select>
          </div>
        </div>

        <AdminEmptyState v-if="error" tone="error" title="Could not load modules" :description="error">
          <template #actions>
            <button type="button" class="adm-btn adm-btn--primary" @click="load">Retry</button>
          </template>
        </AdminEmptyState>

        <div v-else class="adm-grid-wrap" tabindex="0" role="region" aria-label="Demo modules pricing table">
          <table class="adm-price-table">
            <thead>
              <tr>
                <th scope="col" style="width: 38px">Sim</th>
                <th scope="col">Module</th>
                <th scope="col" style="width: 130px">Type</th>
                <th scope="col" style="width: 130px" class="is-right">Module Price</th>
                <th scope="col" style="width: 140px" class="is-right">Implementation</th>
                <th scope="col" style="width: 115px" class="is-right">Days</th>
                <th scope="col" style="width: 115px">Currency</th>
                <th scope="col" style="width: 90px" class="is-right">Industries</th>
                <th scope="col" style="width: 56px" />
              </tr>
            </thead>
            <tbody v-if="loading">
              <tr v-for="n in 6" :key="n"><td colspan="9" class="adm-muted">Loading…</td></tr>
            </tbody>
            <tbody v-else>
              <tr v-for="r in rows" :key="r.name">
                <td>
                  <input
                    v-model="selectedForSim"
                    type="checkbox"
                    :value="r.name"
                    :aria-label="`Include ${r.module_name} in preview`"
                  />
                </td>
                <td><strong>{{ r.module_name }}</strong></td>
                <td><span class="adm-badge">{{ r.module_type }}</span></td>
                <td>
                  <input
                    v-model.number="r.module_price"
                    type="number"
                    min="0"
                    step="50"
                    class="adm-input adm-num is-right"
                    :disabled="!can('catalog', 'write')"
                    :aria-label="`${r.module_name} module price`"
                  />
                </td>
                <td>
                  <input
                    v-model.number="r.implementation_cost"
                    type="number"
                    min="0"
                    step="50"
                    class="adm-input adm-num is-right"
                    :disabled="!can('catalog', 'write')"
                    :aria-label="`${r.module_name} implementation cost`"
                  />
                </td>
                <td>
                  <input
                    v-model.number="r.implementation_duration"
                    type="number"
                    min="0"
                    class="adm-input adm-num is-right"
                    :disabled="!can('catalog', 'write')"
                    :aria-label="`${r.module_name} duration in days`"
                  />
                </td>
                <td>
                  <select
                    v-model="r.pricing_currency"
                    class="adm-select adm-mono"
                    :disabled="!can('catalog', 'write')"
                    :aria-label="`${r.module_name} currency`"
                  >
                    <option v-for="c in currencies" :key="c.name" :value="c.name">{{ c.name }}</option>
                  </select>
                </td>
                <td class="is-right adm-num">{{ r.industries_count }}</td>
                <td class="is-right">
                  <button
                    v-if="can('catalog', 'delete')"
                    type="button"
                    class="adm-btn adm-btn--sm adm-btn--danger-ghost"
                    :disabled="r.industries_count > 0"
                    :title="r.industries_count > 0 ? 'Unlink from industries first' : 'Delete module'"
                    @click="deleteTarget = r"
                  >
                    <Trash2 :size="13" aria-hidden="true" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Live Configurator Preview -->
      <section class="adm-panel">
        <header class="adm-panel-header">
          <h2 class="adm-panel-title">Configurator Estimate Preview</h2>
          <span class="adm-badge adm-num">{{ simTotals.count }} module(s) selected</span>
        </header>
        <div class="adm-sim-strip">
          <div>
            <span class="adm-sim-lbl">Modules Subtotal</span>
            <strong class="adm-mono">{{ simTotals.currency }} {{ simTotals.modPrice.toLocaleString() }}</strong>
          </div>
          <div>
            <span class="adm-sim-lbl">Implementation Subtotal</span>
            <strong class="adm-mono">{{ simTotals.currency }} {{ simTotals.implCost.toLocaleString() }}</strong>
          </div>
          <div>
            <span class="adm-sim-lbl">Grand Total</span>
            <strong class="adm-mono">{{ simTotals.currency }} {{ simTotals.total.toLocaleString() }}</strong>
          </div>
          <div>
            <span class="adm-sim-lbl">Estimated Go-Live</span>
            <strong class="adm-num">
              {{ simTotals.weeks }} wk{{ simTotals.weeks === 1 ? '' : 's' }}
              <template v-if="simTotals.remDays"> {{ simTotals.remDays }}d</template>
              ({{ simTotals.days }}d)
            </strong>
          </div>
        </div>
      </section>

      <AdminDialog :open="createOpen" title="New Demo Module" @close="createOpen = false">
        <form id="create-mod-form" class="adm-form-stack" @submit.prevent="createModule">
          <AdminField label="Module Name" required :error="createErrors.module_name">
            <template #default="{ inputId }"><input :id="inputId" v-model="createForm.module_name" required class="adm-input" placeholder="e.g. Fleet Management" /></template>
          </AdminField>
          <div class="adm-grid-2">
            <AdminField label="Module Type">
              <template #default="{ inputId }">
                <select :id="inputId" v-model="createForm.module_type" class="adm-select">
                  <option v-for="t in moduleTypes" :key="t" :value="t">{{ t }}</option>
                </select>
              </template>
            </AdminField>
            <AdminField label="Currency">
              <template #default="{ inputId }">
                <select :id="inputId" v-model="createForm.pricing_currency" class="adm-select adm-mono">
                  <option v-for="c in currencies" :key="c.name" :value="c.name">{{ c.name }}</option>
                </select>
              </template>
            </AdminField>
          </div>
          <div class="adm-grid-3">
            <AdminField label="Module Price"><template #default="{ inputId }"><input :id="inputId" v-model.number="createForm.module_price" type="number" min="0" class="adm-input adm-num" /></template></AdminField>
            <AdminField label="Implementation Cost"><template #default="{ inputId }"><input :id="inputId" v-model.number="createForm.implementation_cost" type="number" min="0" class="adm-input adm-num" /></template></AdminField>
            <AdminField label="Duration (Days)"><template #default="{ inputId }"><input :id="inputId" v-model.number="createForm.implementation_duration" type="number" min="0" class="adm-input adm-num" /></template></AdminField>
          </div>
        </form>
        <template #footer>
          <button type="button" class="adm-btn" @click="createOpen = false">Cancel</button>
          <button type="submit" form="create-mod-form" class="adm-btn adm-btn--primary" :disabled="creating">
            {{ creating ? 'Creating…' : 'Create Module' }}
          </button>
        </template>
      </AdminDialog>

      <AdminConfirmDialog
        :open="Boolean(deleteTarget)"
        title="Delete demo module?"
        :message="`Delete '${deleteTarget?.module_name}'?`"
        confirm-label="Delete"
        destructive
        :busy="deleting"
        @confirm="confirmDelete"
        @cancel="deleteTarget = null"
      />
    </PermissionGate>
  </div>
</template>

<style scoped>
.adm-grid-wrap { overflow-x: auto; }
.adm-price-table { width: 100%; min-width: 760px; border-collapse: separate; border-spacing: 0; }
.adm-price-table th {
  padding: 9px 10px; border-bottom: 1px solid var(--adm-border); background: var(--adm-surface-subtle);
  font-size: 11.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; color: var(--adm-ink-soft); text-align: left;
}
.adm-price-table td { padding: 7px 10px; border-bottom: 1px solid var(--adm-border); vertical-align: middle; }
.adm-price-table tr:last-child td { border-bottom: 0; }
.is-right { text-align: right; }

.adm-sim-strip {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; padding: 14px 16px;
}
.adm-sim-lbl { display: block; font-size: 12px; color: var(--adm-ink-soft); margin-bottom: 3px; }
.adm-sim-strip strong { font-size: 18px; font-weight: 600; }

.adm-form-stack { display: flex; flex-direction: column; gap: 12px; }
.adm-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.adm-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.adm-muted { font-size: 12.5px; color: var(--adm-ink-soft); }
</style>
