<script setup>
import { computed, ref } from 'vue'
import { Check, Download, EyeOff, Lock, Plus, Unlock, X } from 'lucide-vue-next'

const props = defineProps({
  demoId: { type: String, required: true },
})

/* ── 1. Custom Print Formats ── */
const printPaper = ref('a4')
const printBlocks = ref({
  header: true,
  tax: true,
  qr: true,
  signatory: true,
})
const printSubtotal = 4200
const printTaxAmount = computed(() => (printBlocks.value.tax ? 630 : 0))
const printTotal = computed(() => printSubtotal + printTaxAmount.value)

/* ── 2. Report Designer ── */
const groupBy = ref('branch')
const showSubtotals = ref(true)
const showMargin = ref(true)

const REPORT_ROWS = [
  { branch: 'Dhaka HQ', category: 'Hardware', rev: 48000, cost: 31200 },
  { branch: 'Dhaka HQ', category: 'Services', rev: 26500, cost: 11900 },
  { branch: 'Chittagong', category: 'Hardware', rev: 34000, cost: 22800 },
  { branch: 'Chittagong', category: 'Services', rev: 19200, cost: 8900 },
]

const groupedReport = computed(() => {
  const key = groupBy.value
  const map = new Map()
  for (const row of REPORT_ROWS) {
    const g = row[key]
    if (!map.has(g)) map.set(g, [])
    map.get(g).push(row)
  }
  return Array.from(map.entries()).map(([group, items]) => {
    const rev = items.reduce((s, r) => s + r.rev, 0)
    const cost = items.reduce((s, r) => s + r.cost, 0)
    const margin = Math.round(((rev - cost) / rev) * 100)
    return { group, items, rev, cost, margin }
  })
})

const reportGrandTotal = computed(() => {
  const rev = REPORT_ROWS.reduce((s, r) => s + r.rev, 0)
  const cost = REPORT_ROWS.reduce((s, r) => s + r.cost, 0)
  return { rev, cost, margin: Math.round(((rev - cost) / rev) * 100) }
})

/* ── 3. Custom Dashboards ── */
const dashRole = ref('cfo')
const ROLE_DEFAULT_WIDGETS = {
  cfo: ['cashflow', 'openPos'],
  sales: ['cashflow', 'pipeline'],
  warehouse: ['openPos', 'stockAging'],
}
const activeWidgets = ref([...ROLE_DEFAULT_WIDGETS.cfo])
const dashDragKey = ref('')
const dashDropOver = ref(false)
const selectedDrillKey = ref('')

const ALL_WIDGETS = [
  { key: 'cashflow', label: 'Cashflow' },
  { key: 'openPos', label: 'Open POs' },
  { key: 'stockAging', label: 'Stock Aging' },
  { key: 'pipeline', label: 'Pipeline' },
]

const DRILL_ROWS = {
  cashflow: [
    { ref: 'REC-2026-884', entity: 'Apex Steel', amt: '$34,500', note: 'Cleared today' },
    { ref: 'REC-2026-879', entity: 'Metro Foods', amt: '$21,800', note: 'Wire settled' },
  ],
  openPos: [
    { ref: 'PO-2026-089', entity: 'Vertex Hardware', amt: '$18,400', note: 'Awaiting CFO' },
    { ref: 'PO-2026-091', entity: 'Delta Cables', amt: '$9,200', note: 'Receiving' },
  ],
  stockAging: [
    { ref: 'SKU-402', entity: 'Steel Flange 4"', amt: '112d idle', note: 'Sylhet WH' },
    { ref: 'SKU-118', entity: 'Seal Gasket', amt: '96d idle', note: 'Chittagong' },
  ],
  pipeline: [
    { ref: 'QTN-2026-304', entity: 'Apex Steel', amt: '$18,400', note: '80% prob.' },
    { ref: 'QTN-2026-309', entity: 'Delta Logistics', amt: '$24,200', note: '65% prob.' },
  ],
}

const ROLE_METRICS = {
  cfo: {
    cashflow: { title: 'Net Cashflow', value: '$142.8K', delta: '+12.4%', bars: [42, 58, 52, 74, 88] },
    openPos: { title: 'Pending PO Spend', value: '$38.4K', delta: '7 awaiting', bars: [65, 50, 44, 58, 38] },
    stockAging: { title: 'Slow Stock (>90d)', value: '4.2%', delta: '-1.1% MoM', bars: [70, 62, 54, 46, 35] },
    pipeline: { title: 'Q4 Forecast', value: '$410K', delta: '94% target', bars: [35, 48, 66, 78, 92] },
  },
  sales: {
    cashflow: { title: 'Collected AR', value: '$96.2K', delta: '+8.9%', bars: [45, 52, 64, 72, 84] },
    openPos: { title: 'Backorder Value', value: '$12.1K', delta: '3 orders', bars: [30, 40, 28, 36, 24] },
    stockAging: { title: 'Fast-Moving SKUs', value: '91.6%', delta: 'In stock', bars: [76, 80, 84, 88, 92] },
    pipeline: { title: 'Open Deals', value: '$284K', delta: '18 qualified', bars: [44, 56, 62, 82, 95] },
  },
  warehouse: {
    cashflow: { title: 'Freight Cost / Order', value: '$14.60', delta: '-6.2%', bars: [68, 60, 54, 48, 42] },
    openPos: { title: 'Inbound POs Today', value: '14 GRNs', delta: '430 units', bars: [48, 72, 60, 84, 78] },
    stockAging: { title: 'Cycle Count Acc.', value: '99.2%', delta: '4 WH synced', bars: [86, 88, 90, 94, 98] },
    pipeline: { title: 'Ready to Dispatch', value: '27 Orders', delta: 'On schedule', bars: [52, 64, 70, 76, 88] },
  },
}

function switchDashRole(role) {
  dashRole.value = role
  activeWidgets.value = [...ROLE_DEFAULT_WIDGETS[role]]
  selectedDrillKey.value = ''
}

function toggleWidget(key) {
  const idx = activeWidgets.value.indexOf(key)
  if (idx >= 0) {
    activeWidgets.value.splice(idx, 1)
    if (selectedDrillKey.value === key) selectedDrillKey.value = ''
  } else {
    activeWidgets.value.push(key)
  }
}

function onDashChipDragStart(e, key) {
  dashDragKey.value = key
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'copy'
    e.dataTransfer.setData('text/plain', key)
  }
}

function onDashGridDrop(e) {
  dashDropOver.value = false
  const key = dashDragKey.value || e.dataTransfer?.getData('text/plain')
  if (key && ALL_WIDGETS.some((w) => w.key === key) && !activeWidgets.value.includes(key)) {
    activeWidgets.value.push(key)
  }
  dashDragKey.value = ''
}

function toggleDrill(key) {
  selectedDrillKey.value = selectedDrillKey.value === key ? '' : key
}

const visibleDashCards = computed(() =>
  ALL_WIDGETS.filter((w) => activeWidgets.value.includes(w.key)).map((w) => ({
    key: w.key,
    ...ROLE_METRICS[dashRole.value][w.key],
  }))
)

const activeDrillCard = computed(
  () => visibleDashCards.value.find((c) => c.key === selectedDrillKey.value) || null
)

/* ── 4. Granular Authorization ── */
const authRole = ref('finance')
const ROLE_ACL_PRESETS = {
  finance: {
    unitCost: { read: true, write: true, export: true },
    discount: { read: true, write: true, export: true },
    glAccount: { read: true, write: true, export: true },
  },
  sales: {
    unitCost: { read: false, write: false, export: false },
    discount: { read: true, write: true, export: false },
    glAccount: { read: true, write: false, export: false },
  },
  auditor: {
    unitCost: { read: true, write: false, export: true },
    discount: { read: true, write: false, export: true },
    glAccount: { read: true, write: false, export: true },
  },
}

const aclMatrix = ref(JSON.parse(JSON.stringify(ROLE_ACL_PRESETS.finance)))
const previewFields = ref({
  unitCost: '142.50',
  discount: '5.0%',
  glAccount: '5100 · Cost of Goods',
})
const exportNotice = ref('')

const ACL_FIELDS = [
  { key: 'unitCost', label: 'Unit Cost' },
  { key: 'discount', label: 'Discount %' },
  { key: 'glAccount', label: 'GL Account' },
]

function selectAuthRole(role) {
  authRole.value = role
  aclMatrix.value = JSON.parse(JSON.stringify(ROLE_ACL_PRESETS[role]))
  exportNotice.value = ''
}

function toggleAcl(fieldKey, perm) {
  const row = aclMatrix.value[fieldKey]
  row[perm] = !row[perm]
  if (perm === 'read' && !row.read) {
    row.write = false
    row.export = false
  }
  if ((perm === 'write' || perm === 'export') && row[perm]) {
    row.read = true
  }
  exportNotice.value = ''
}

const canExportAny = computed(() => ACL_FIELDS.some((f) => aclMatrix.value[f.key].export))

function triggerAclExport() {
  const exported = ACL_FIELDS.filter((f) => aclMatrix.value[f.key].export).map((f) => f.label)
  exportNotice.value = exported.length
    ? `Exported CSV columns: ${exported.join(', ')}`
    : 'No exportable fields granted.'
}

/* ── 5. Form Builder & Custom Fields ── */
const AVAILABLE_CUSTOM_FIELDS = [
  { key: 'warranty', label: 'Warranty Date', type: 'Date', value: '2027-11-22' },
  { key: 'inspection', label: 'Inspection Note', type: 'Text', value: 'Passed visual & seal check' },
  { key: 'cert', label: 'Vendor Cert', type: 'Link', value: 'ISO-9001-CERT-88' },
  { key: 'batch', label: 'Batch Code', type: 'Data', value: 'BCH-2026-11A' },
]
const requireNewField = ref(true)
const addedFields = ref([
  { key: 'warranty', label: 'Warranty Date', type: 'Date', value: '2027-11-22', required: true },
])
const fieldDragKey = ref('')
const fieldDropOver = ref(false)

function isFieldAdded(key) {
  return addedFields.value.some((f) => f.key === key)
}

function ensureCustomFieldAdded(key, required = requireNewField.value) {
  const tpl = AVAILABLE_CUSTOM_FIELDS.find((t) => t.key === key)
  if (!tpl || isFieldAdded(key)) return
  addedFields.value.push({ ...tpl, required })
}

function toggleCustomField(tpl) {
  const idx = addedFields.value.findIndex((f) => f.key === tpl.key)
  if (idx >= 0) {
    addedFields.value.splice(idx, 1)
  } else {
    addedFields.value.push({ ...tpl, required: requireNewField.value })
  }
}

function onFieldChipDragStart(e, key) {
  fieldDragKey.value = key
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'copy'
    e.dataTransfer.setData('text/plain', key)
  }
}

function onFormCanvasDrop(e) {
  fieldDropOver.value = false
  const key = fieldDragKey.value || e.dataTransfer?.getData('text/plain')
  if (key) ensureCustomFieldAdded(key, requireNewField.value)
  fieldDragKey.value = ''
}

function onDropZoneLeave(e, setter) {
  if (!e.currentTarget?.contains(e.relatedTarget)) {
    setter(false)
  }
}

function removeCustomField(key) {
  addedFields.value = addedFields.value.filter((f) => f.key !== key)
}

/* ── 6. Saved & Shared Filters ── */
const INVOICE_LIST = [
  { id: 'INV-412', customer: 'Apex Steel', branch: 'HQ', amount: 8400, status: 'Overdue' },
  { id: 'INV-415', customer: 'Metro Foods', branch: 'West', amount: 6200, status: 'Overdue' },
  { id: 'INV-419', customer: 'Zenith Retail', branch: 'HQ', amount: 2150, status: 'Paid' },
  { id: 'INV-422', customer: 'Delta Logistics', branch: 'HQ', amount: 11800, status: 'Overdue' },
  { id: 'INV-427', customer: 'Nordic Pharma', branch: 'East', amount: 4600, status: 'Pending' },
]
const activeConditions = ref(['overdue'])
const activePresetName = ref('Urgent AR')
const newPresetName = ref('')
const savedPresets = ref([
  { name: 'All', conditions: [] },
  { name: 'Urgent AR', conditions: ['overdue'] },
])

const CONDITION_DEFS = [
  { key: 'overdue', label: 'Status: Overdue' },
  { key: 'gt5k', label: 'Amount > $5k' },
  { key: 'hq', label: 'Branch: HQ' },
]

function toggleCondition(key) {
  activePresetName.value = ''
  const idx = activeConditions.value.indexOf(key)
  if (idx >= 0) activeConditions.value.splice(idx, 1)
  else activeConditions.value.push(key)
}

function applyPreset(preset) {
  activeConditions.value = [...preset.conditions]
  activePresetName.value = preset.name
}

function saveNewPreset() {
  const name = newPresetName.value.trim()
  if (!name) return
  const existing = savedPresets.value.find((p) => p.name.toLowerCase() === name.toLowerCase())
  if (existing) {
    existing.conditions = [...activeConditions.value]
    activePresetName.value = existing.name
  } else {
    savedPresets.value.push({ name, conditions: [...activeConditions.value] })
    activePresetName.value = name
  }
  newPresetName.value = ''
}

const filteredInvoices = computed(() =>
  INVOICE_LIST.filter((inv) => {
    if (activeConditions.value.includes('overdue') && inv.status !== 'Overdue') return false
    if (activeConditions.value.includes('gt5k') && inv.amount <= 5000) return false
    if (activeConditions.value.includes('hq') && inv.branch !== 'HQ') return false
    return true
  })
)

function runTourAction(actionKey) {
  switch (actionKey) {
    case 'cd-add-pipeline':
      if (!activeWidgets.value.includes('pipeline')) activeWidgets.value.push('pipeline')
      break
    case 'cd-drill-pipeline':
      if (!activeWidgets.value.includes('pipeline')) activeWidgets.value.push('pipeline')
      selectedDrillKey.value = 'pipeline'
      break
    case 'cd-role-sales':
      switchDashRole('sales')
      break
    case 'ga-role-sales':
      selectAuthRole('sales')
      break
    case 'ga-enable-discount-export':
      aclMatrix.value.discount.read = true
      aclMatrix.value.discount.export = true
      exportNotice.value = ''
      break
    case 'ga-export':
      triggerAclExport()
      break
    case 'fb-drop-cert':
      ensureCustomFieldAdded('cert', true)
      break
    case 'fb-toggle-req-cert': {
      ensureCustomFieldAdded('cert', true)
      const certField = addedFields.value.find((f) => f.key === 'cert')
      if (certField) certField.required = !certField.required
      break
    }
    case 'fb-add-batch':
      ensureCustomFieldAdded('batch', requireNewField.value)
      break
    case 'sf-toggle-gt5k':
      activePresetName.value = ''
      if (!activeConditions.value.includes('gt5k')) activeConditions.value.push('gt5k')
      break
    case 'sf-toggle-hq':
      activePresetName.value = ''
      if (!activeConditions.value.includes('hq')) activeConditions.value.push('hq')
      break
    case 'sf-save-preset':
      newPresetName.value = 'HQ Priority'
      saveNewPreset()
      break
    case 'finish':
    default:
      break
  }
}

defineExpose({ runTourAction })
</script>

<template>
  <div class="erp-dm-root">
    <!-- 1. Custom Print Formats -->
    <div v-if="demoId === 'print-formats'" class="erp-dm-stack">
      <div class="erp-dm-toolbar">
        <div class="erp-dm-pills" role="group" aria-label="Block toggles">
          <button
            v-for="(label, key) in { header: 'Header', tax: 'Tax', qr: 'Pay QR', signatory: 'Signatory' }"
            :key="key"
            type="button"
            class="erp-dm-chip"
            :class="{ active: printBlocks[key] }"
            :aria-pressed="printBlocks[key]"
            @click="printBlocks[key] = !printBlocks[key]"
          >
            <Check v-if="printBlocks[key]" :size="12" aria-hidden="true" />
            <span>{{ label }}</span>
          </button>
        </div>

        <div class="erp-dm-seg" role="group" aria-label="Paper size">
          <button
            type="button"
            class="erp-dm-seg-btn"
            :class="{ active: printPaper === 'a4' }"
            @click="printPaper = 'a4'"
          >
            A4
          </button>
          <button
            type="button"
            class="erp-dm-seg-btn"
            :class="{ active: printPaper === 'thermal' }"
            @click="printPaper = 'thermal'"
          >
            Thermal
          </button>
        </div>
      </div>

      <div class="erp-dm-paper-stage">
        <div class="erp-dm-paper" :class="`is-${printPaper}`">
          <div v-if="printBlocks.header" class="erp-dm-paper-head">
            <div>
              <strong>ERPEXTRA CORP</strong>
              <small>INV-2026-0412 · Net 15</small>
            </div>
            <span class="erp-dm-badge">TAX INVOICE</span>
          </div>

          <div class="erp-dm-paper-lines">
            <div class="erp-dm-paper-row">
              <span>Enterprise License (x12)</span>
              <span class="erp-dm-mono">$3,600.00</span>
            </div>
            <div class="erp-dm-paper-row">
              <span>Implementation Onboarding</span>
              <span class="erp-dm-mono">$600.00</span>
            </div>
            <div v-if="printBlocks.tax" class="erp-dm-paper-row is-muted">
              <span>VAT (15%)</span>
              <span class="erp-dm-mono">$630.00</span>
            </div>
            <div class="erp-dm-paper-total">
              <span>Total Due</span>
              <span class="erp-dm-mono">${{ printTotal.toLocaleString() }}.00</span>
            </div>
          </div>

          <div v-if="printBlocks.qr || printBlocks.signatory" class="erp-dm-paper-foot">
            <div v-if="printBlocks.qr" class="erp-dm-qr" aria-label="Payment QR preview">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="currentColor" aria-hidden="true">
                <rect x="2" y="2" width="9" height="9" rx="1" fill="none" stroke="currentColor" stroke-width="2" />
                <rect x="5" y="5" width="3" height="3" />
                <rect x="17" y="2" width="9" height="9" rx="1" fill="none" stroke="currentColor" stroke-width="2" />
                <rect x="20" y="5" width="3" height="3" />
                <rect x="2" y="17" width="9" height="9" rx="1" fill="none" stroke="currentColor" stroke-width="2" />
                <rect x="5" y="20" width="3" height="3" />
                <rect x="15" y="15" width="4" height="4" />
                <rect x="21" y="17" width="5" height="3" />
                <rect x="16" y="22" width="9" height="4" />
              </svg>
              <small>Scan to pay</small>
            </div>
            <div v-if="printBlocks.signatory" class="erp-dm-sign">
              <span class="erp-dm-sign-line"></span>
              <small>Authorized Signatory</small>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 2. Drag-and-Drop Report Designer -->
    <div v-else-if="demoId === 'report-designer'" class="erp-dm-stack">
      <div class="erp-dm-toolbar">
        <div class="erp-dm-seg" role="group" aria-label="Group report rows by">
          <button
            type="button"
            class="erp-dm-seg-btn"
            :class="{ active: groupBy === 'branch' }"
            @click="groupBy = 'branch'"
          >
            Group: Branch
          </button>
          <button
            type="button"
            class="erp-dm-seg-btn"
            :class="{ active: groupBy === 'category' }"
            @click="groupBy = 'category'"
          >
            Group: Category
          </button>
        </div>

        <div class="erp-dm-pills">
          <button
            type="button"
            class="erp-dm-chip"
            :class="{ active: showSubtotals }"
            :aria-pressed="showSubtotals"
            @click="showSubtotals = !showSubtotals"
          >
            <Check v-if="showSubtotals" :size="12" aria-hidden="true" />
            <span>Subtotals</span>
          </button>
          <button
            type="button"
            class="erp-dm-chip"
            :class="{ active: showMargin }"
            :aria-pressed="showMargin"
            @click="showMargin = !showMargin"
          >
            <Check v-if="showMargin" :size="12" aria-hidden="true" />
            <span>Margin %</span>
          </button>
        </div>
      </div>

      <div class="erp-dm-table-wrap">
        <table class="erp-dm-table">
          <thead>
            <tr>
              <th>{{ groupBy === 'branch' ? 'Branch / Category' : 'Category / Branch' }}</th>
              <th class="num">Revenue</th>
              <th class="num">Cost</th>
              <th v-if="showMargin" class="num">Margin</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="grp in groupedReport" :key="grp.group">
              <tr v-for="(item, idx) in grp.items" :key="`${grp.group}-${idx}`">
                <td>
                  <span class="erp-dm-strong">{{ item[groupBy] }}</span>
                  <span class="erp-dm-sub"> · {{ groupBy === 'branch' ? item.category : item.branch }}</span>
                </td>
                <td class="num erp-dm-mono">${{ item.rev.toLocaleString() }}</td>
                <td class="num erp-dm-mono">${{ item.cost.toLocaleString() }}</td>
                <td v-if="showMargin" class="num erp-dm-mono">
                  {{ Math.round(((item.rev - item.cost) / item.rev) * 100) }}%
                </td>
              </tr>
              <tr v-if="showSubtotals" class="erp-dm-subtotal">
                <td>{{ grp.group }} Subtotal</td>
                <td class="num erp-dm-mono">${{ grp.rev.toLocaleString() }}</td>
                <td class="num erp-dm-mono">${{ grp.cost.toLocaleString() }}</td>
                <td v-if="showMargin" class="num erp-dm-mono">{{ grp.margin }}%</td>
              </tr>
            </template>
          </tbody>
          <tfoot>
            <tr class="erp-dm-grandtotal">
              <td>Grand Total</td>
              <td class="num erp-dm-mono">${{ reportGrandTotal.rev.toLocaleString() }}</td>
              <td class="num erp-dm-mono">${{ reportGrandTotal.cost.toLocaleString() }}</td>
              <td v-if="showMargin" class="num erp-dm-mono">{{ reportGrandTotal.margin }}%</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <!-- 3. Custom Dashboards -->
    <div v-else-if="demoId === 'custom-dashboards'" class="erp-dm-stack">
      <div class="erp-dm-toolbar" data-tour="cd-toolbar">
        <div class="erp-dm-seg" role="group" aria-label="Role preset">
          <button
            v-for="(label, r) in { cfo: 'CFO', sales: 'Sales', warehouse: 'Warehouse' }"
            :key="r"
            type="button"
            class="erp-dm-seg-btn"
            :class="{ active: dashRole === r }"
            :data-tour-action="r === 'sales' ? 'cd-role-sales' : undefined"
            @click="switchDashRole(r)"
          >
            {{ label }}
          </button>
        </div>

        <div class="erp-dm-pills">
          <button
            v-for="w in ALL_WIDGETS"
            :key="w.key"
            type="button"
            class="erp-dm-chip"
            draggable="true"
            :class="{ active: activeWidgets.includes(w.key) }"
            :data-tour-action="w.key === 'pipeline' ? 'cd-widget-pipeline' : undefined"
            :aria-pressed="activeWidgets.includes(w.key)"
            @dragstart="onDashChipDragStart($event, w.key)"
            @dragend="dashDragKey = ''; dashDropOver = false"
            @click="toggleWidget(w.key)"
          >
            <Check v-if="activeWidgets.includes(w.key)" :size="12" aria-hidden="true" />
            <span>{{ w.label }}</span>
          </button>
        </div>
      </div>

      <div
        v-if="visibleDashCards.length"
        class="erp-dm-kpi-grid"
        data-tour="cd-grid"
        data-tour-drop="cd-grid"
        :class="{ 'is-drop-over': dashDropOver }"
        @dragover.prevent="dashDropOver = true"
        @dragleave="dashDropOver = false"
        @drop.prevent="onDashGridDrop"
      >
        <button
          v-for="kpi in visibleDashCards"
          :key="kpi.key"
          type="button"
          class="erp-dm-kpi-card"
          :class="{ active: selectedDrillKey === kpi.key }"
          :data-tour-action="kpi.key === 'pipeline' ? 'cd-card-pipeline' : (kpi.key === 'cashflow' ? 'cd-card-cashflow' : undefined)"
          @click="toggleDrill(kpi.key)"
        >
          <div class="erp-dm-kpi-top">
            <span class="erp-dm-kpi-label">{{ kpi.title }}</span>
            <span class="erp-dm-kpi-delta">{{ kpi.delta }}</span>
          </div>
          <strong class="erp-dm-kpi-val erp-dm-mono">{{ kpi.value }}</strong>
          <div class="erp-dm-sparks" aria-hidden="true">
            <span v-for="(h, i) in kpi.bars" :key="i" :style="{ height: `${h}%` }"></span>
          </div>
        </button>
      </div>

      <div
        v-else
        class="erp-dm-empty"
        data-tour-drop="cd-grid"
        :class="{ 'is-drop-over': dashDropOver }"
        @dragover.prevent="dashDropOver = true"
        @dragleave="dashDropOver = false"
        @drop.prevent="onDashGridDrop"
      >
        <p>No KPI widgets pinned. Drag a widget here or restore defaults.</p>
        <button type="button" class="erp-dm-btn-sm" @click="switchDashRole(dashRole)">
          Restore Role Defaults
        </button>
      </div>

      <div v-if="activeDrillCard" class="erp-dm-drill-panel" data-tour="cd-drill">
        <div class="erp-dm-drill-head">
          <span>Drill-Down · {{ activeDrillCard.title }}</span>
          <button
            type="button"
            class="erp-dm-icon-x"
            aria-label="Close drill-down"
            @click="selectedDrillKey = ''"
          >
            <X :size="12" />
          </button>
        </div>
        <div class="erp-dm-drill-rows">
          <div v-for="row in DRILL_ROWS[activeDrillCard.key] || []" :key="row.ref" class="erp-dm-drill-row">
            <span class="erp-dm-mono erp-dm-drill-ref">{{ row.ref }}</span>
            <span class="erp-dm-drill-entity">{{ row.entity }}</span>
            <strong class="erp-dm-mono">{{ row.amt }}</strong>
            <small>{{ row.note }}</small>
          </div>
        </div>
      </div>
    </div>

    <!-- 4. Granular Authorization -->
    <div v-else-if="demoId === 'granular-auth'" class="erp-dm-stack">
      <div class="erp-dm-toolbar">
        <div class="erp-dm-seg" data-tour="ga-roles" role="group" aria-label="Role perspective">
          <button
            v-for="(label, r) in { finance: 'Finance Mgr', sales: 'Sales Rep', auditor: 'Auditor' }"
            :key="r"
            type="button"
            class="erp-dm-seg-btn"
            :class="{ active: authRole === r }"
            :data-tour-action="r === 'sales' ? 'ga-role-sales' : undefined"
            @click="selectAuthRole(r)"
          >
            {{ label }}
          </button>
        </div>

        <button
          type="button"
          class="erp-dm-btn-sm"
          data-tour-action="ga-export-btn"
          :disabled="!canExportAny"
          @click="triggerAclExport"
        >
          <Download :size="12" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      <div class="erp-dm-table-wrap" data-tour="ga-matrix">
        <table class="erp-dm-table">
          <thead>
            <tr>
              <th>Field</th>
              <th class="center">Read</th>
              <th class="center">Write</th>
              <th class="center">Export</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="f in ACL_FIELDS" :key="f.key">
              <td class="erp-dm-strong">{{ f.label }}</td>
              <td v-for="perm in ['read', 'write', 'export']" :key="perm" class="center">
                <button
                  type="button"
                  class="erp-dm-acl-box"
                  :class="{ checked: aclMatrix[f.key][perm] }"
                  :data-tour-action="f.key === 'discount' && perm === 'export' ? 'ga-discount-export' : undefined"
                  :aria-label="`${f.label} ${perm} permission`"
                  :aria-pressed="aclMatrix[f.key][perm]"
                  @click="toggleAcl(f.key, perm)"
                >
                  <Check v-if="aclMatrix[f.key][perm]" :size="11" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="erp-dm-preview-card" data-tour="ga-preview">
        <div class="erp-dm-preview-head">
          <span>Live Record Preview (PO-2026-089)</span>
          <span v-if="exportNotice" class="erp-dm-toast">{{ exportNotice }}</span>
        </div>
        <div class="erp-dm-acl-fields">
          <div v-for="f in ACL_FIELDS" :key="f.key" class="erp-dm-acl-field">
            <label :for="`acl-${f.key}`">{{ f.label }}</label>
            <div v-if="!aclMatrix[f.key].read" class="erp-dm-masked">
              <EyeOff :size="12" aria-hidden="true" />
              <span class="erp-dm-mono">••••••</span>
              <small>Hidden</small>
            </div>
            <div v-else-if="!aclMatrix[f.key].write" class="erp-dm-readonly">
              <Lock :size="12" aria-hidden="true" />
              <span class="erp-dm-mono">{{ previewFields[f.key] }}</span>
              <small>Read-only</small>
            </div>
            <div v-else class="erp-dm-editable">
              <Unlock :size="12" aria-hidden="true" />
              <input :id="`acl-${f.key}`" v-model="previewFields[f.key]" type="text" class="erp-dm-inline-input" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 5. Form Builder & Custom Fields -->
    <div v-else-if="demoId === 'form-builder'" class="erp-dm-stack">
      <div class="erp-dm-toolbar" data-tour="fb-palette">
        <div class="erp-dm-pills">
          <button
            v-for="tpl in AVAILABLE_CUSTOM_FIELDS"
            :key="tpl.key"
            type="button"
            class="erp-dm-chip"
            draggable="true"
            :class="{ active: isFieldAdded(tpl.key) }"
            :data-tour-action="tpl.key === 'cert' ? 'fb-chip-cert' : (tpl.key === 'batch' ? 'fb-chip-batch' : undefined)"
            @dragstart="onFieldChipDragStart($event, tpl.key)"
            @dragend="fieldDragKey = ''; fieldDropOver = false"
            @click="toggleCustomField(tpl)"
          >
            <Check v-if="isFieldAdded(tpl.key)" :size="12" aria-hidden="true" />
            <Plus v-else :size="12" aria-hidden="true" />
            <span>{{ tpl.label }}</span>
          </button>
        </div>

        <button
          type="button"
          class="erp-dm-chip"
          :class="{ active: requireNewField }"
          :aria-pressed="requireNewField"
          @click="requireNewField = !requireNewField"
        >
          <span>New = Required *</span>
        </button>
      </div>

      <div
        class="erp-dm-preview-card"
        data-tour="fb-canvas"
        data-tour-drop="fb-canvas"
        :class="{ 'is-drop-over': fieldDropOver }"
        @dragover.prevent="fieldDropOver = true"
        @dragleave="fieldDropOver = false"
        @drop.prevent="onFormCanvasDrop"
      >
        <div class="erp-dm-preview-head">
          <span>Purchase Receipt · Form Canvas</span>
          <span class="erp-dm-mono">{{ 2 + addedFields.length }} fields</span>
        </div>

        <div class="erp-dm-form-grid">
          <div class="erp-dm-form-item is-core">
            <label>Supplier Name <b>*</b></label>
            <input type="text" value="Vertex Industrial Ltd." readonly />
          </div>
          <div class="erp-dm-form-item is-core">
            <label>Posting Date <b>*</b></label>
            <input type="text" value="2026-11-22" readonly class="erp-dm-mono" />
          </div>

          <div v-for="field in addedFields" :key="field.key" class="erp-dm-form-item is-custom">
            <div class="erp-dm-form-label-row">
              <label>
                {{ field.label }}
                <b v-if="field.required">*</b>
              </label>
              <div class="erp-dm-form-actions">
                <button
                  type="button"
                  class="erp-dm-mini-pill"
                  :class="{ active: field.required }"
                  :data-tour-action="field.key === 'cert' ? 'fb-req-cert' : undefined"
                  @click="field.required = !field.required"
                >
                  Req
                </button>
                <button
                  type="button"
                  class="erp-dm-icon-x"
                  :aria-label="`Remove ${field.label}`"
                  @click="removeCustomField(field.key)"
                >
                  <X :size="12" />
                </button>
              </div>
            </div>
            <input v-model="field.value" type="text" />
          </div>
        </div>
      </div>
    </div>

    <!-- 6. Saved & Shared Filters -->
    <div v-else class="erp-dm-stack">
      <div class="erp-dm-toolbar" data-tour="sf-conditions">
        <div class="erp-dm-pills">
          <button
            v-for="cond in CONDITION_DEFS"
            :key="cond.key"
            type="button"
            class="erp-dm-chip"
            :class="{ active: activeConditions.includes(cond.key) }"
            :data-tour-action="cond.key === 'gt5k' ? 'sf-cond-gt5k' : (cond.key === 'hq' ? 'sf-cond-hq' : undefined)"
            :aria-pressed="activeConditions.includes(cond.key)"
            @click="toggleCondition(cond.key)"
          >
            <Check v-if="activeConditions.includes(cond.key)" :size="12" aria-hidden="true" />
            <span>{{ cond.label }}</span>
          </button>
        </div>
      </div>

      <div class="erp-dm-save-row" data-tour="sf-save">
        <div class="erp-dm-presets">
          <span class="erp-dm-sub">Saved Views:</span>
          <button
            v-for="preset in savedPresets"
            :key="preset.name"
            type="button"
            class="erp-dm-preset-pill"
            :class="{ active: activePresetName === preset.name }"
            @click="applyPreset(preset)"
          >
            {{ preset.name }}
          </button>
        </div>

        <form class="erp-dm-preset-form" @submit.prevent="saveNewPreset">
          <input
            v-model="newPresetName"
            type="text"
            placeholder="Preset name..."
            aria-label="New filter preset name"
          />
          <button
            type="submit"
            class="erp-dm-btn-sm"
            data-tour-action="sf-save-btn"
            :disabled="!newPresetName.trim()"
          >
            Save
          </button>
        </form>
      </div>

      <div class="erp-dm-table-wrap" data-tour="sf-table">
        <table class="erp-dm-table">
          <thead>
            <tr>
              <th>Invoice</th>
              <th>Customer</th>
              <th>Branch</th>
              <th class="num">Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="inv in filteredInvoices" :key="inv.id">
              <td class="erp-dm-mono">{{ inv.id }}</td>
              <td>{{ inv.customer }}</td>
              <td>{{ inv.branch }}</td>
              <td class="num erp-dm-mono">${{ inv.amount.toLocaleString() }}</td>
              <td>
                <span class="erp-dm-status" :class="`is-${inv.status.toLowerCase()}`">{{ inv.status }}</span>
              </td>
            </tr>
            <tr v-if="!filteredInvoices.length">
              <td colspan="5" class="erp-dm-empty-cell">No invoices match current filters.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.erp-dm-root {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.erp-dm-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.erp-dm-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.erp-dm-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.erp-dm-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-pill);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.erp-dm-chip:hover {
  border-color: var(--erp-border-2);
  color: var(--erp-text);
}

.erp-dm-chip.active {
  border-color: var(--erp-tag-border);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-dm-seg {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
}

.erp-dm-seg-btn {
  padding: 4px 9px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--erp-text-soft);
  font-size: 0.71rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-dm-seg-btn.active {
  background: var(--erp-accent);
  color: var(--erp-on-accent);
}

.erp-dm-mono {
  font-family: var(--erp-font-mono);
  font-variant-numeric: tabular-nums;
}

.erp-dm-strong {
  color: var(--erp-text);
  font-weight: 600;
}

.erp-dm-sub {
  color: var(--erp-text-faint);
  font-size: 0.71rem;
}

/* Print preview */
.erp-dm-paper-stage {
  display: flex;
  justify-content: center;
  padding: 10px;
  border: 1px dashed var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
}

.erp-dm-paper {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  transition: max-width 0.2s ease;
}

.erp-dm-paper.is-thermal {
  max-width: 245px;
  font-size: 0.74rem;
}

.erp-dm-paper-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 8px;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--erp-border);
}

.erp-dm-paper-head strong,
.erp-dm-paper-head small {
  display: block;
}

.erp-dm-paper-head strong {
  color: var(--erp-text);
  font-size: 0.78rem;
}

.erp-dm-paper-head small {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.67rem;
}

.erp-dm-badge {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-family: var(--erp-font-mono);
  font-size: 0.62rem;
  font-weight: 700;
}

.erp-dm-paper-lines {
  display: grid;
  gap: 5px;
}

.erp-dm-paper-row,
.erp-dm-paper-total {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 0.75rem;
  color: var(--erp-text-soft);
}

.erp-dm-paper-row.is-muted {
  color: var(--erp-text-faint);
}

.erp-dm-paper-total {
  margin-top: 4px;
  padding-top: 6px;
  border-top: 1px solid var(--erp-border);
  color: var(--erp-text);
  font-weight: 700;
}

.erp-dm-paper-foot {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed var(--erp-border);
}

.erp-dm-qr {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--erp-text);
}

.erp-dm-qr small,
.erp-dm-sign small {
  color: var(--erp-text-faint);
  font-size: 0.66rem;
}

.erp-dm-sign {
  margin-left: auto;
  text-align: right;
}

.erp-dm-sign-line {
  display: block;
  width: 96px;
  height: 1px;
  margin-bottom: 3px;
  background: var(--erp-border-2);
}

/* Tables */
.erp-dm-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-dm-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.74rem;
}

.erp-dm-table th,
.erp-dm-table td {
  padding: 7px 10px;
  border-bottom: 1px solid var(--erp-border);
  text-align: left;
  color: var(--erp-text-soft);
}

.erp-dm-table th {
  background: var(--erp-bg-alt);
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.erp-dm-table th.num,
.erp-dm-table td.num {
  text-align: right;
}

.erp-dm-table th.center,
.erp-dm-table td.center {
  text-align: center;
}

.erp-dm-subtotal td {
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-weight: 600;
}

.erp-dm-grandtotal td {
  border-bottom: 0;
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-weight: 700;
}

/* Dashboard KPIs */
.erp-dm-kpi-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  border-radius: var(--erp-radius-md);
  transition: background-color 0.16s ease, box-shadow 0.16s ease;
}

.erp-dm-kpi-grid.is-drop-over,
.erp-dm-empty.is-drop-over {
  border-color: var(--erp-accent-2);
  background: color-mix(in srgb, var(--erp-accent-2) 6%, var(--erp-surface));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--erp-accent-2) 14%, transparent);
}

.erp-dm-kpi-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.erp-dm-kpi-card:hover {
  border-color: var(--erp-border-2);
}

.erp-dm-kpi-card.active {
  border-color: var(--erp-accent-2);
  background: var(--erp-tag-bg);
}

.erp-dm-drill-panel {
  padding: 8px 10px;
  border: 1px solid var(--erp-tag-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-dm-drill-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  color: var(--erp-accent-2);
  font-family: var(--erp-font-mono);
  font-size: 0.66rem;
  font-weight: 700;
  text-transform: uppercase;
}

.erp-dm-drill-rows {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
}

.erp-dm-drill-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 8px;
  padding: 4px 7px;
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  font-size: 0.71rem;
}

.erp-dm-drill-ref {
  color: var(--erp-accent-2);
  font-size: 0.66rem;
  font-weight: 600;
}

.erp-dm-drill-entity {
  overflow: hidden;
  color: var(--erp-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.erp-dm-drill-row strong {
  color: var(--erp-text);
}

.erp-dm-drill-row small {
  color: var(--erp-text-faint);
  font-size: 0.65rem;
}

.erp-dm-kpi-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.erp-dm-kpi-label {
  color: var(--erp-text-faint);
  font-size: 0.7rem;
  font-weight: 600;
}

.erp-dm-kpi-delta {
  color: var(--erp-accent-2);
  font-family: var(--erp-font-mono);
  font-size: 0.66rem;
  font-weight: 600;
}

.erp-dm-kpi-val {
  color: var(--erp-text);
  font-size: 1.08rem;
  font-weight: 700;
}

.erp-dm-sparks {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  height: 22px;
}

.erp-dm-sparks span {
  flex: 1;
  border-radius: 2px;
  background: var(--erp-tag-border);
}

.erp-dm-sparks span:last-child {
  background: var(--erp-accent-2);
}

.erp-dm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 24px 12px;
  border: 1px dashed var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  text-align: center;
}

.erp-dm-empty p {
  margin: 0;
  color: var(--erp-text-faint);
  font-size: 0.78rem;
}

.erp-dm-btn-sm {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: 0.71rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-dm-btn-sm:hover:not(:disabled) {
  border-color: var(--erp-accent-2);
  color: var(--erp-accent-2);
}

.erp-dm-btn-sm:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* Granular ACL */
.erp-dm-acl-box {
  display: inline-grid;
  width: 20px;
  height: 20px;
  place-items: center;
  padding: 0;
  border: 1px solid var(--erp-border-2);
  border-radius: 4px;
  background: var(--erp-bg-alt);
  color: transparent;
  cursor: pointer;
}

.erp-dm-acl-box.checked {
  border-color: var(--erp-accent-2);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-dm-preview-card {
  padding: 10px 12px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;
}

.erp-dm-preview-card.is-drop-over {
  border-style: dashed;
  border-color: var(--erp-accent-2);
  background: color-mix(in srgb, var(--erp-accent-2) 6%, var(--erp-surface));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--erp-accent-2) 14%, transparent);
}

.erp-dm-preview-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 8px;
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.67rem;
  font-weight: 600;
}

.erp-dm-toast {
  color: var(--erp-success);
}

.erp-dm-acl-fields {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 7px;
}

.erp-dm-acl-field {
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr);
  min-width: 0;
  align-items: center;
  gap: 8px;
}

.erp-dm-acl-field label {
  color: var(--erp-text-soft);
  font-size: 0.73rem;
  font-weight: 600;
}

.erp-dm-masked,
.erp-dm-readonly,
.erp-dm-editable {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  font-size: 0.74rem;
}

.erp-dm-masked {
  background: var(--erp-bg-alt);
  color: var(--erp-text-faint);
}

.erp-dm-readonly {
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
}

.erp-dm-editable {
  border-color: var(--erp-tag-border);
  background: var(--erp-surface);
  color: var(--erp-accent-2);
}

.erp-dm-masked small,
.erp-dm-readonly small {
  margin-left: auto;
  font-size: 0.65rem;
  opacity: 0.8;
}

.erp-dm-inline-input {
  width: 100%;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--erp-text);
  font-family: var(--erp-font-mono);
  font-size: 0.74rem;
  outline: none;
}

/* Form builder */
.erp-dm-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.erp-dm-form-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 7px 8px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
}

.erp-dm-form-item.is-custom {
  border-color: var(--erp-tag-border);
  background: var(--erp-tag-bg);
}

.erp-dm-form-item label {
  color: var(--erp-text-soft);
  font-size: 0.69rem;
  font-weight: 600;
}

.erp-dm-form-item label b {
  color: var(--erp-error);
}

.erp-dm-form-item input {
  width: 100%;
  min-width: 0;
  padding: 4px 6px;
  border: 1px solid var(--erp-border);
  border-radius: 4px;
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: 0.73rem;
}

.erp-dm-form-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

.erp-dm-form-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.erp-dm-mini-pill {
  padding: 1px 5px;
  border: 1px solid var(--erp-border-2);
  border-radius: 3px;
  background: var(--erp-surface);
  color: var(--erp-text-faint);
  font-size: 0.6rem;
  font-weight: 700;
  cursor: pointer;
}

.erp-dm-mini-pill.active {
  border-color: var(--erp-accent-2);
  color: var(--erp-accent-2);
}

.erp-dm-icon-x {
  display: grid;
  place-items: center;
  padding: 2px;
  border: 0;
  background: transparent;
  color: var(--erp-text-faint);
  cursor: pointer;
}

.erp-dm-icon-x:hover {
  color: var(--erp-error);
}

/* Saved filters */
.erp-dm-save-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.erp-dm-presets {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}

.erp-dm-preset-pill {
  padding: 3px 8px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-size: 0.7rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-dm-preset-pill.active {
  border-color: var(--erp-accent-2);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-dm-preset-form {
  display: flex;
  gap: 5px;
}

.erp-dm-preset-form input {
  width: 118px;
  padding: 4px 8px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: 0.72rem;
}

.erp-dm-status {
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 0.66rem;
  font-weight: 600;
}

.erp-dm-status.is-overdue {
  background: var(--erp-error-bg);
  color: var(--erp-error);
}

.erp-dm-status.is-paid {
  background: var(--erp-success-bg);
  color: var(--erp-success);
}

.erp-dm-status.is-pending {
  background: var(--erp-warning-bg);
  color: var(--erp-warning);
}

.erp-dm-empty-cell {
  text-align: center !important;
  color: var(--erp-text-faint) !important;
}

@media (max-width: 520px) {
  .erp-dm-form-grid,
  .erp-dm-kpi-grid,
  .erp-dm-acl-field {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-dm-drill-row {
    grid-template-columns: auto minmax(0, 1fr);
    row-gap: 2px;
  }
}
</style>
