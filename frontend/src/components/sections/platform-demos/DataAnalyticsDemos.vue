<script setup>
import { computed, ref } from 'vue'
import { AlertTriangle, Check, Database, RotateCcw } from 'lucide-vue-next'

defineProps({
  demoId: { type: String, required: true },
})

/* ── 1. Bulk Import / Export ── */
const importCols = ref({ sku: true, item: true, uom: true, wh: true })
const importRows = ref([
  { sku: 'SKU-101', item: 'Steel Flange 4"', uom: 'Nos', wh: 'Dhaka-HQ', valid: true, err: '' },
  { sku: 'SKU-102', item: 'Hydraulic Valve', uom: 'Set', wh: 'Dhaka-HQ', valid: true, err: '' },
  { sku: 'SKU-103', item: 'Copper Gasket', uom: '', wh: 'WH-Z9?', valid: false, err: 'Missing UOM & unknown WH' },
  { sku: 'SKU-104', item: 'Bearing Assembly', uom: 'Box', wh: 'Chittagong', valid: true, err: '' },
])
const validatedOnce = ref(false)
const importedDone = ref(false)

const validRowCount = computed(() => importRows.value.filter((r) => r.valid).length)
const allRowsValid = computed(() => validRowCount.value === importRows.value.length)

function validateImport() {
  validatedOnce.value = true
  importedDone.value = false
}

function autoFixImport() {
  importRows.value[2] = {
    sku: 'SKU-103',
    item: 'Copper Gasket',
    uom: 'Nos',
    wh: 'Dhaka-HQ',
    valid: true,
    err: '',
  }
  validatedOnce.value = true
}

function commitImport() {
  if (!allRowsValid.value) return
  importedDone.value = true
}

/* ── 2. Dynamic Data Filters ── */
const STOCK_DATA = [
  { sku: 'SKU-101', item: 'Steel Flange', wh: 'Dhaka HQ', qty: 240, status: 'In Stock' },
  { sku: 'SKU-102', item: 'Hydraulic Valve', wh: 'Chittagong', qty: 14, status: 'Low Stock' },
  { sku: 'SKU-103', item: 'Copper Gasket', wh: 'Dhaka HQ', qty: 85, status: 'In Stock' },
  { sku: 'SKU-104', item: 'Bearing Kit', wh: 'Sylhet', qty: 6, status: 'Low Stock' },
  { sku: 'SKU-105', item: 'Servo Motor', wh: 'Dhaka HQ', qty: 42, status: 'Reserved' },
]

const filterField = ref('wh')
const filterOp = ref('equals')
const filterVal = ref('Dhaka HQ')

const opOptions = computed(() =>
  filterField.value === 'qty'
    ? [
        { value: 'gt', label: 'greater than' },
        { value: 'lt', label: 'less than' },
        { value: 'equals', label: 'equals' },
      ]
    : [
        { value: 'equals', label: 'equals' },
        { value: 'contains', label: 'contains' },
      ]
)

function onFieldChange() {
  if (filterField.value === 'qty') {
    filterOp.value = 'lt'
    filterVal.value = '50'
  } else if (filterField.value === 'status') {
    filterOp.value = 'equals'
    filterVal.value = 'Low Stock'
  } else {
    filterOp.value = 'equals'
    filterVal.value = 'Dhaka HQ'
  }
}

const queriedStock = computed(() => {
  const raw = String(filterVal.value || '').trim().toLowerCase()
  if (!raw) return STOCK_DATA
  return STOCK_DATA.filter((row) => {
    if (filterField.value === 'qty') {
      const target = Number(raw)
      if (Number.isNaN(target)) return true
      if (filterOp.value === 'gt') return row.qty > target
      if (filterOp.value === 'lt') return row.qty < target
      return row.qty === target
    }
    const cell = String(row[filterField.value] || '').toLowerCase()
    return filterOp.value === 'contains' ? cell.includes(raw) : cell === raw
  })
})

/* ── 3. Embedded Chart Builder ── */
const chartType = ref('bar')
const chartMetric = ref('revenue')
const selectedPoint = ref(4)

const CHART_DATASETS = {
  revenue: { unit: '$', suffix: 'K', data: [42, 58, 51, 74, 89, 96] },
  margin: { unit: '', suffix: '%', data: [28, 31, 30, 34, 37, 39] },
  orders: { unit: '', suffix: '', data: [140, 185, 162, 210, 248, 275] },
}
const MONTHS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']

const activeSeries = computed(() => CHART_DATASETS[chartMetric.value])
const maxSeriesVal = computed(() => Math.max(...activeSeries.value.data))
const linePoints = computed(() =>
  activeSeries.value.data
    .map((val, i) => {
      const x = 22 + i * 52
      const y = 96 - (val / maxSeriesVal.value) * 76
      return `${x},${y.toFixed(1)}`
    })
    .join(' ')
)

const donutSegments = computed(() => {
  const total = activeSeries.value.data.reduce((s, v) => s + v, 0)
  const circ = 2 * Math.PI * 36
  let offset = 0
  return activeSeries.value.data.map((val, i) => {
    const len = (val / total) * circ
    const seg = {
      idx: i,
      dash: `${len.toFixed(1)} ${(circ - len).toFixed(1)}`,
      offset: -offset,
    }
    offset += len
    return seg
  })
})

/* ── 4. Full Audit Trail ── */
const actorFilter = ref('All')
const selectedAuditId = ref(1)
const AUDIT_LOGS = [
  {
    id: 1,
    actor: 'A. Rahman',
    action: 'Price List Updated',
    target: 'SKU-101 · Standard Selling',
    field: 'rate',
    before: '$142.00',
    after: '$156.00',
    time: '11:18:42',
    session: '10.42.8.19',
  },
  {
    id: 2,
    actor: 'S. Karim',
    action: 'Role Permission Updated',
    target: 'Sales Rep · Discount %',
    field: 'max_discount',
    before: '5.0%',
    after: '10.0%',
    time: '10:45:10',
    session: '10.42.8.31',
  },
  {
    id: 3,
    actor: 'System',
    action: 'Journal Voucher Posted',
    target: 'JV-2026-0891',
    field: 'docstatus',
    before: '0 (Draft)',
    after: '1 (Submitted)',
    time: '09:00:03',
    session: 'worker-02',
  },
]

const filteredAudits = computed(() =>
  actorFilter.value === 'All'
    ? AUDIT_LOGS
    : AUDIT_LOGS.filter((l) => l.actor === actorFilter.value)
)
const activeAudit = computed(
  () => filteredAudits.value.find((l) => l.id === selectedAuditId.value) || filteredAudits.value[0]
)

/* ── 5. Document Versioning ── */
const activeVersionKey = ref('v1.2')
const restoredVersion = ref('')
const VERSIONS = {
  'v1.0': {
    label: 'v1.0 Initial',
    date: 'Nov 18 · 09:20',
    total: '$14,800',
    rows: [
      { field: 'Hardware Units', val: '100 Nos', changed: false },
      { field: 'Support Term', val: '12 Months', changed: false },
      { field: 'Payment Terms', val: 'Net 30', changed: false },
    ],
  },
  'v1.1': {
    label: 'v1.1 Qty Revised',
    date: 'Nov 20 · 14:12',
    total: '$17,100',
    rows: [
      { field: 'Hardware Units', val: '120 Nos (was 100)', changed: true },
      { field: 'Support Term', val: '12 Months', changed: false },
      { field: 'Payment Terms', val: 'Net 30', changed: false },
    ],
  },
  'v1.2': {
    label: 'v1.2 Final Approved',
    date: 'Nov 22 · 10:05',
    total: '$18,400',
    rows: [
      { field: 'Hardware Units', val: '120 Nos', changed: false },
      { field: 'Support Term', val: '24 Months (was 12)', changed: true },
      { field: 'Payment Terms', val: 'Net 15 (was Net 30)', changed: true },
    ],
  },
}
const activeVersion = computed(() => VERSIONS[activeVersionKey.value])

function restoreCurrentVersion() {
  restoredVersion.value = `Restored ${activeVersion.value.label} as active working copy`
}

/* ── 6. Big Data Performance (Architecture Simulation) ── */
const scaleSize = ref('1M')
const indexedMode = ref(true)
const simStats = computed(() => {
  const base = scaleSize.value === '100K' ? 9 : scaleSize.value === '1M' ? 18 : 34
  const unindexed = scaleSize.value === '100K' ? 280 : scaleSize.value === '1M' ? 1840 : 6400
  const latency = indexedMode.value ? base : unindexed
  return {
    latency,
    barPct: indexedMode.value ? Math.min(18, latency / 2) : 94,
    scanned: indexedMode.value ? '420 rows (Index Seek)' : `${scaleSize.value} rows (Full Scan)`,
    cache: indexedMode.value ? 'Redis Hit (99.4%)' : 'Bypassed',
  }
})

function runTourAction(actionKey) {
  switch (actionKey) {
    case 'bi-validate':
      validateImport()
      break
    case 'bi-autofix':
      autoFixImport()
      break
    case 'bi-commit':
      if (!allRowsValid.value) autoFixImport()
      commitImport()
      break
    case 'df-qty-lt50':
      filterField.value = 'qty'
      onFieldChange()
      break
    case 'df-status-low':
      filterField.value = 'status'
      onFieldChange()
      break
    case 'cb-line':
      chartType.value = 'line'
      break
    case 'cb-margin':
      chartMetric.value = 'margin'
      break
    case 'cb-donut':
      chartType.value = 'donut'
      selectedPoint.value = 5
      break
    case 'at-filter-karim':
      actorFilter.value = 'S. Karim'
      selectedAuditId.value = 2
      break
    case 'at-show-jv':
      actorFilter.value = 'All'
      selectedAuditId.value = 3
      break
    case 'dv-select-v11':
      activeVersionKey.value = 'v1.1'
      restoredVersion.value = ''
      break
    case 'dv-select-v12':
      activeVersionKey.value = 'v1.2'
      restoredVersion.value = ''
      break
    case 'dv-restore':
      restoreCurrentVersion()
      break
    case 'bd-5m':
      scaleSize.value = '5M'
      indexedMode.value = true
      break
    case 'bd-unindexed':
      indexedMode.value = false
      break
    case 'bd-indexed':
      indexedMode.value = true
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
    <!-- 1. Bulk Import / Export -->
    <div v-if="demoId === 'bulk-import'" class="erp-dm-stack">
      <div class="erp-dm-toolbar">
        <div class="erp-dm-pills">
          <button
            v-for="(label, k) in { sku: 'SKU', item: 'Item', uom: 'UOM', wh: 'Warehouse' }"
            :key="k"
            type="button"
            class="erp-dm-chip"
            :class="{ active: importCols[k] }"
            @click="importCols[k] = !importCols[k]"
          >
            <Check v-if="importCols[k]" :size="11" />
            <span>{{ label }}</span>
          </button>
        </div>

        <span class="erp-dm-mono erp-dm-count">{{ validRowCount }}/{{ importRows.length }} valid</span>
      </div>

      <div class="erp-dm-table-wrap" data-tour="bi-table">
        <table class="erp-dm-table">
          <thead>
            <tr>
              <th v-if="importCols.sku">SKU</th>
              <th v-if="importCols.item">Item</th>
              <th v-if="importCols.uom">UOM</th>
              <th v-if="importCols.wh">Warehouse</th>
              <th>Check</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in importRows" :key="r.sku" :class="{ 'is-err': validatedOnce && !r.valid }">
              <td v-if="importCols.sku" class="erp-dm-mono">{{ r.sku }}</td>
              <td v-if="importCols.item">{{ r.item }}</td>
              <td v-if="importCols.uom">{{ r.uom || '—' }}</td>
              <td v-if="importCols.wh">{{ r.wh }}</td>
              <td>
                <span v-if="!validatedOnce" class="erp-dm-sub">Pending</span>
                <span v-else-if="r.valid" class="erp-dm-ok">Valid</span>
                <span v-else class="erp-dm-bad" :title="r.err">
                  <AlertTriangle :size="11" /> Error
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="erp-dm-toolbar" data-tour="bi-actions">
        <div class="erp-dm-pills">
          <button type="button" class="erp-dm-btn-sm" data-tour-action="bi-validate" @click="validateImport">
            Validate Sheet
          </button>
          <button
            v-if="!allRowsValid"
            type="button"
            class="erp-dm-btn-sm"
            data-tour-action="bi-autofix"
            @click="autoFixImport"
          >
            Auto-Fix Row 3
          </button>
        </div>
        <button
          type="button"
          class="erp-dm-btn-primary"
          data-tour-action="bi-commit"
          :disabled="!allRowsValid"
          @click="commitImport"
        >
          {{ importedDone ? 'Imported 4 Records ✓' : 'Import 4 Records' }}
        </button>
      </div>
    </div>

    <!-- 2. Dynamic Data Filters -->
    <div v-else-if="demoId === 'dynamic-filters'" class="erp-dm-stack">
      <div class="erp-dm-filter-bar" data-tour="df-bar">
        <select
          v-model="filterField"
          class="erp-dm-select"
          data-tour-action="df-field"
          aria-label="Filter field"
          @change="onFieldChange"
        >
          <option value="wh">Warehouse</option>
          <option value="qty">Stock Qty</option>
          <option value="status">Status</option>
        </select>

        <select v-model="filterOp" class="erp-dm-select" aria-label="Filter operator">
          <option v-for="op in opOptions" :key="op.value" :value="op.value">{{ op.label }}</option>
        </select>

        <input v-model="filterVal" type="text" class="erp-dm-input" data-tour-action="df-val" aria-label="Filter value" />
      </div>

      <div class="erp-dm-toolbar">
        <span class="erp-dm-expr erp-dm-mono">
          {{ filterField }} {{ filterOp }} "{{ filterVal || '*' }}"
        </span>
        <span class="erp-dm-mono erp-dm-count">{{ queriedStock.length }} matches</span>
      </div>

      <div class="erp-dm-table-wrap" data-tour="df-table">
        <table class="erp-dm-table">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Warehouse</th>
              <th class="num">Qty</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in queriedStock" :key="row.sku">
              <td class="erp-dm-mono">{{ row.sku }}</td>
              <td>{{ row.wh }}</td>
              <td class="num erp-dm-mono">{{ row.qty }}</td>
              <td>{{ row.status }}</td>
            </tr>
            <tr v-if="!queriedStock.length">
              <td colspan="4" class="erp-dm-empty-cell">No matching inventory records.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 3. Embedded Chart Builder -->
    <div v-else-if="demoId === 'chart-builder'" class="erp-dm-stack">
      <div class="erp-dm-toolbar" data-tour="cb-controls">
        <div class="erp-dm-seg" role="group" aria-label="Chart type">
          <button
            v-for="t in ['bar', 'line', 'donut']"
            :key="t"
            type="button"
            class="erp-dm-seg-btn"
            :class="{ active: chartType === t }"
            :data-tour-action="`cb-type-${t}`"
            @click="chartType = t"
          >
            {{ t[0].toUpperCase() + t.slice(1) }}
          </button>
        </div>

        <div class="erp-dm-seg" role="group" aria-label="Metric">
          <button
            v-for="(lbl, m) in { revenue: 'Revenue', margin: 'Margin %', orders: 'Orders' }"
            :key="m"
            type="button"
            class="erp-dm-seg-btn"
            :class="{ active: chartMetric === m }"
            :data-tour-action="`cb-metric-${m}`"
            @click="chartMetric = m"
          >
            {{ lbl }}
          </button>
        </div>
      </div>

      <div class="erp-dm-chart-card" data-tour="cb-stage">
        <div class="erp-dm-chart-readout">
          <span>{{ MONTHS[selectedPoint] }} 2026</span>
          <strong class="erp-dm-mono">
            {{ activeSeries.unit }}{{ activeSeries.data[selectedPoint] }}{{ activeSeries.suffix }}
          </strong>
        </div>

        <svg v-if="chartType === 'bar'" viewBox="0 0 320 120" class="erp-dm-svg" role="img" aria-label="Bar chart">
          <g v-for="(val, i) in activeSeries.data" :key="i" @click="selectedPoint = i">
            <rect
              :x="16 + i * 50"
              :y="100 - (val / maxSeriesVal) * 82"
              width="32"
              :height="(val / maxSeriesVal) * 82"
              rx="4"
              :fill="selectedPoint === i ? 'var(--erp-accent)' : 'var(--erp-tag-border)'"
              style="cursor: pointer"
            />
            <text :x="32 + i * 50" y="115" text-anchor="middle" class="erp-dm-svg-lbl">{{ MONTHS[i] }}</text>
          </g>
        </svg>

        <svg v-else-if="chartType === 'line'" viewBox="0 0 320 120" class="erp-dm-svg" role="img" aria-label="Line chart">
          <polyline
            :points="linePoints"
            fill="none"
            stroke="var(--erp-accent-2)"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <g v-for="(val, i) in activeSeries.data" :key="i" @click="selectedPoint = i">
            <circle
              :cx="22 + i * 52"
              :cy="96 - (val / maxSeriesVal) * 76"
              :r="selectedPoint === i ? 6 : 4"
              :fill="selectedPoint === i ? 'var(--erp-accent)' : 'var(--erp-surface)'"
              stroke="var(--erp-accent-2)"
              stroke-width="2"
              style="cursor: pointer"
            />
            <text :x="22 + i * 52" y="115" text-anchor="middle" class="erp-dm-svg-lbl">{{ MONTHS[i] }}</text>
          </g>
        </svg>

        <div v-else class="erp-dm-donut-wrap">
          <svg viewBox="0 0 100 100" class="erp-dm-donut" role="img" aria-label="Donut chart">
            <circle
              v-for="seg in donutSegments"
              :key="seg.idx"
              cx="50"
              cy="50"
              r="36"
              fill="none"
              :stroke="selectedPoint === seg.idx ? 'var(--erp-accent)' : 'var(--erp-tag-border)'"
              stroke-width="12"
              :stroke-dasharray="seg.dash"
              :stroke-dashoffset="seg.offset"
              style="cursor: pointer"
              @click="selectedPoint = seg.idx"
            />
          </svg>
          <div class="erp-dm-donut-legend">
            <button
              v-for="(m, idx) in MONTHS"
              :key="m"
              type="button"
              class="erp-dm-chip"
              :class="{ active: selectedPoint === idx }"
              @click="selectedPoint = idx"
            >
              {{ m }}: {{ activeSeries.unit }}{{ activeSeries.data[idx] }}{{ activeSeries.suffix }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 4. Full Audit Trail -->
    <div v-else-if="demoId === 'audit-trail'" class="erp-dm-stack">
      <div class="erp-dm-pills" data-tour="at-actors">
        <button
          v-for="actor in ['All', 'A. Rahman', 'S. Karim', 'System']"
          :key="actor"
          type="button"
          class="erp-dm-chip"
          :class="{ active: actorFilter === actor }"
          :data-tour-action="actor === 'S. Karim' ? 'at-actor-karim' : (actor === 'All' ? 'at-actor-all' : undefined)"
          @click="actorFilter = actor"
        >
          {{ actor }}
        </button>
      </div>

      <div class="erp-dm-list" data-tour="at-list">
        <button
          v-for="log in filteredAudits"
          :key="log.id"
          type="button"
          class="erp-dm-audit-row"
          :class="{ active: activeAudit?.id === log.id }"
          :data-tour-action="`at-row-${log.id}`"
          @click="selectedAuditId = log.id"
        >
          <div>
            <strong>{{ log.action }}</strong>
            <small>{{ log.target }} · {{ log.actor }}</small>
          </div>
          <span class="erp-dm-mono erp-dm-sub">{{ log.time }}</span>
        </button>
      </div>

      <div v-if="activeAudit" class="erp-dm-diff-box" data-tour="at-diff">
        <div class="erp-dm-diff-head">
          <span class="erp-dm-mono">Field: {{ activeAudit.field }}</span>
          <span class="erp-dm-mono">Host: {{ activeAudit.session }}</span>
        </div>
        <div class="erp-dm-diff-vals">
          <span class="erp-dm-diff-old erp-dm-mono">{{ activeAudit.before }}</span>
          <span>→</span>
          <span class="erp-dm-diff-new erp-dm-mono">{{ activeAudit.after }}</span>
        </div>
      </div>
    </div>

    <!-- 5. Document Versioning -->
    <div v-else-if="demoId === 'doc-versioning'" class="erp-dm-stack">
      <div class="erp-dm-toolbar" data-tour="dv-bar">
        <div class="erp-dm-seg" role="group" aria-label="Document versions">
          <button
            v-for="(ver, key) in VERSIONS"
            :key="key"
            type="button"
            class="erp-dm-seg-btn"
            :class="{ active: activeVersionKey === key }"
            :data-tour-action="`dv-ver-${key}`"
            @click="activeVersionKey = key; restoredVersion = ''"
          >
            {{ key }}
          </button>
        </div>

        <button type="button" class="erp-dm-btn-sm" data-tour-action="dv-restore" @click="restoreCurrentVersion">
          <RotateCcw :size="12" aria-hidden="true" />
          <span>Restore {{ activeVersionKey }}</span>
        </button>
      </div>

      <div class="erp-dm-card" data-tour="dv-card">
        <div class="erp-dm-diff-head">
          <strong>{{ activeVersion.label }}</strong>
          <span class="erp-dm-mono">{{ activeVersion.date }} · {{ activeVersion.total }}</span>
        </div>
        <div class="erp-dm-ver-rows">
          <div
            v-for="row in activeVersion.rows"
            :key="row.field"
            class="erp-dm-ver-row"
            :class="{ changed: row.changed }"
          >
            <span>{{ row.field }}</span>
            <strong class="erp-dm-mono">{{ row.val }}</strong>
          </div>
        </div>
      </div>

      <p v-if="restoredVersion" class="erp-dm-ok">{{ restoredVersion }}</p>
    </div>

    <!-- 6. Big Data Performance -->
    <div v-else class="erp-dm-stack">
      <div class="erp-dm-toolbar" data-tour="bd-bar">
        <div class="erp-dm-seg" role="group" aria-label="Dataset volume">
          <button
            v-for="sz in ['100K', '1M', '5M']"
            :key="sz"
            type="button"
            class="erp-dm-seg-btn"
            :class="{ active: scaleSize === sz }"
            :data-tour-action="`bd-size-${sz}`"
            @click="scaleSize = sz"
          >
            {{ sz }} rows
          </button>
        </div>

        <button
          type="button"
          class="erp-dm-chip"
          :class="{ active: indexedMode }"
          data-tour-action="bd-toggle-index"
          @click="indexedMode = !indexedMode"
        >
          <Database :size="12" />
          <span>{{ indexedMode ? 'Indexed + Cached' : 'Unindexed Scan' }}</span>
        </button>
      </div>

      <div class="erp-dm-card" data-tour="bd-card">
        <div class="erp-dm-diff-head">
          <span>Architecture Simulation</span>
          <strong class="erp-dm-mono" :class="indexedMode ? 'erp-dm-ok' : 'erp-dm-bad'">
            {{ simStats.latency }} ms
          </strong>
        </div>

        <div class="erp-dm-lat-track" aria-hidden="true">
          <span :class="{ slow: !indexedMode }" :style="{ width: `${simStats.barPct}%` }"></span>
        </div>

        <div class="erp-dm-sim-grid">
          <div>
            <small>Query Path</small>
            <strong class="erp-dm-mono">{{ simStats.scanned }}</strong>
          </div>
          <div>
            <small>Cache Layer</small>
            <strong class="erp-dm-mono">{{ simStats.cache }}</strong>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.erp-dm-root,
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

.erp-dm-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-pill);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-size: 0.71rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-dm-chip.active {
  border-color: var(--erp-tag-border);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-dm-mono {
  font-family: var(--erp-font-mono);
  font-variant-numeric: tabular-nums;
}

.erp-dm-count,
.erp-dm-sub {
  color: var(--erp-text-faint);
  font-size: 0.7rem;
}

.erp-dm-btn-primary {
  padding: 6px 11px;
  border: 0;
  border-radius: var(--erp-radius-sm);
  background: var(--erp-accent);
  color: var(--erp-on-accent);
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-dm-btn-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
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

.erp-dm-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-dm-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.73rem;
}

.erp-dm-table th,
.erp-dm-table td {
  padding: 7px 9px;
  border-bottom: 1px solid var(--erp-border);
  text-align: left;
  color: var(--erp-text-soft);
}

.erp-dm-table th {
  background: var(--erp-bg-alt);
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.64rem;
  font-weight: 700;
  text-transform: uppercase;
}

.erp-dm-table th.num,
.erp-dm-table td.num {
  text-align: right;
}

.erp-dm-table tr.is-err td {
  background: var(--erp-error-bg);
}

.erp-dm-ok {
  margin: 0;
  color: var(--erp-success);
  font-size: 0.72rem;
  font-weight: 600;
}

.erp-dm-bad {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--erp-error);
  font-weight: 600;
}

.erp-dm-empty-cell {
  text-align: center !important;
  color: var(--erp-text-faint) !important;
}

.erp-dm-filter-bar {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr);
  gap: 6px;
}

.erp-dm-select,
.erp-dm-input {
  padding: 5px 8px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: 0.73rem;
}

.erp-dm-expr {
  padding: 3px 8px;
  border-radius: 4px;
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-size: 0.69rem;
}

.erp-dm-card,
.erp-dm-chart-card {
  padding: 10px 12px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-dm-chart-readout {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 0.76rem;
  color: var(--erp-text-soft);
}

.erp-dm-chart-readout strong {
  color: var(--erp-accent-2);
}

.erp-dm-svg {
  width: 100%;
  height: 120px;
  display: block;
}

.erp-dm-svg-lbl {
  fill: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 9px;
}

.erp-dm-donut-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}

.erp-dm-donut {
  width: 96px;
  height: 96px;
  flex: none;
  transform: rotate(-90deg);
}

.erp-dm-donut-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.erp-dm-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}

.erp-dm-audit-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  text-align: left;
  cursor: pointer;
}

.erp-dm-audit-row > div {
  min-width: 0;
}

.erp-dm-audit-row.active {
  border-color: var(--erp-accent-2);
  background: var(--erp-tag-bg);
}

.erp-dm-audit-row strong,
.erp-dm-audit-row small {
  display: block;
}

.erp-dm-audit-row strong {
  color: var(--erp-text);
  font-size: 0.75rem;
}

.erp-dm-audit-row small {
  color: var(--erp-text-faint);
  font-size: 0.68rem;
}

.erp-dm-diff-box {
  padding: 10px 12px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
}

.erp-dm-diff-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 8px;
  color: var(--erp-text-soft);
  font-size: 0.71rem;
}

.erp-dm-diff-vals {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.75rem;
}

.erp-dm-diff-old {
  padding: 3px 8px;
  border-radius: 4px;
  background: var(--erp-error-bg);
  color: var(--erp-error);
}

.erp-dm-diff-new {
  padding: 3px 8px;
  border-radius: 4px;
  background: var(--erp-success-bg);
  color: var(--erp-success);
}

.erp-dm-ver-rows {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}

.erp-dm-ver-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: 0.73rem;
}

.erp-dm-ver-row.changed {
  background: var(--erp-warning-bg);
  color: var(--erp-warning);
}

.erp-dm-lat-track {
  height: 8px;
  overflow: hidden;
  border-radius: var(--erp-radius-pill);
  background: var(--erp-bg-alt);
  margin-bottom: 10px;
}

.erp-dm-lat-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--erp-success);
  transition: width 0.25s ease;
}

.erp-dm-lat-track span.slow {
  background: var(--erp-error);
}

.erp-dm-sim-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.erp-dm-sim-grid small,
.erp-dm-sim-grid strong {
  display: block;
}

.erp-dm-sim-grid small {
  color: var(--erp-text-faint);
  font-size: 0.67rem;
}

.erp-dm-sim-grid strong {
  color: var(--erp-text);
  font-size: 0.73rem;
}

@media (max-width: 520px) {
  .erp-dm-filter-bar,
  .erp-dm-sim-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
