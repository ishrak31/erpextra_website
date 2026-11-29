<script setup>
import { computed, ref, watch } from 'vue'
import {
  ArrowUpDown,
  BarChart2,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  GripVertical,
  LayoutGrid,
  Printer,
  Share2,
  Sigma,
  Table2,
  X,
} from 'lucide-vue-next'
import {
  DIMENSIONS,
  FORMULA_PRESETS,
  REPORT_PRESETS,
  buildGroupedTree,
  buildPivotMatrix,
  downloadReportCsv,
  formatFormulaValue,
  printReportViaIframe,
} from './reportDesignerData'

const presetId = ref('pnl')
const viewMode = ref('table') // 'table' | 'pivot' | 'chart'
const periodFilter = ref('All')

const groupFields = ref([...REPORT_PRESETS.pnl.defaultGroups])
const pivotRowField = ref(REPORT_PRESETS.pnl.defaultPivotRow)
const pivotColField = ref(REPORT_PRESETS.pnl.defaultPivotCol)
const pivotMetric = ref('revenue')

const showCols = ref({
  cost: false,
  budget: false,
  margin: true,
  variance: false,
  subtotals: true,
})
const formulaKey = ref('none')
const sortCol = ref('revenue')
const sortDir = ref('desc')
const collapsedIds = ref(new Set())
const selectedChartIdx = ref(0)

/* Drag & Drop */
const draggingDim = ref('')
const dropZoneOver = ref('') // 'groupby' | 'pivotcol' | ''

/* Share & Export Status */
const shareOpen = ref(false)
const shareRole = ref('Leadership')
const scheduleEnabled = ref(true)
const scheduleCadence = ref('Weekly Mon 08:00')
const scheduleEmail = ref('finance-team@company.com')
const copiedFlag = ref(false)
const scheduleSaved = ref('')
const actionToast = ref('')

const activePreset = computed(() => REPORT_PRESETS[presetId.value] || REPORT_PRESETS.pnl)
const activeFormula = computed(() => FORMULA_PRESETS[formulaKey.value] || FORMULA_PRESETS.none)

const periodOptions = computed(() => [
  'All',
  ...Array.from(new Set(activePreset.value.rows.map((r) => r.quarter))),
])

const filteredRows = computed(() =>
  periodFilter.value === 'All'
    ? activePreset.value.rows
    : activePreset.value.rows.filter((r) => r.quarter === periodFilter.value)
)

const groupedTree = computed(() =>
  buildGroupedTree(
    filteredRows.value,
    groupFields.value,
    sortCol.value,
    sortDir.value,
    formulaKey.value
  )
)

const pivotData = computed(() =>
  buildPivotMatrix(filteredRows.value, pivotRowField.value, pivotColField.value, pivotMetric.value)
)

const chartGroups = computed(() => {
  if (groupedTree.value.groups.length) {
    return groupedTree.value.groups.map((g) => ({
      label: g.label,
      actual: g.totals.revenue,
      budget: g.totals.budget,
      marginPct: g.totals.marginPct,
      variancePct: g.totals.variancePct,
    }))
  }
  return buildGroupedTree(filteredRows.value, ['category'], 'revenue', 'desc', formulaKey.value).groups.map((g) => ({
    label: g.label,
    actual: g.totals.revenue,
    budget: g.totals.budget,
    marginPct: g.totals.marginPct,
    variancePct: g.totals.variancePct,
  }))
})

const chartMax = computed(() =>
  Math.max(1, ...chartGroups.value.flatMap((g) => [g.actual, g.budget]))
)

const activeChartGroup = computed(
  () => chartGroups.value[Math.min(selectedChartIdx.value, chartGroups.value.length - 1)] || null
)

const shareUrl = computed(() => {
  const grp = groupFields.value.join(',') || 'none'
  return `https://erpextra.app/reports/${presetId.value}?view=${viewMode.value}&group=${grp}`
})

watch(presetId, (id) => {
  const p = REPORT_PRESETS[id] || REPORT_PRESETS.pnl
  groupFields.value = [...p.defaultGroups]
  pivotRowField.value = p.defaultPivotRow
  pivotColField.value = p.defaultPivotCol
  periodFilter.value = 'All'
  collapsedIds.value = new Set()
  selectedChartIdx.value = 0
  scheduleSaved.value = ''
})

function dimLabel(key) {
  return DIMENSIONS.find((d) => d.key === key)?.label || key
}

function toggleGroupDim(key) {
  const idx = groupFields.value.indexOf(key)
  if (idx >= 0) {
    groupFields.value.splice(idx, 1)
  } else if (groupFields.value.length < 2) {
    groupFields.value.push(key)
  } else {
    groupFields.value = [groupFields.value[1], key]
  }
  collapsedIds.value = new Set()
}

function removeGroupDim(key) {
  groupFields.value = groupFields.value.filter((k) => k !== key)
}

function toggleSort(col) {
  if (sortCol.value === col) {
    sortDir.value = sortDir.value === 'desc' ? 'asc' : 'desc'
  } else {
    sortCol.value = col
    sortDir.value = 'desc'
  }
}

function toggleCollapse(id) {
  const next = new Set(collapsedIds.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  collapsedIds.value = next
}

function isCollapsed(id) {
  return collapsedIds.value.has(id)
}

function pivotBg(val) {
  if (val === null || !pivotData.value.maxCell) return 'transparent'
  const ratio = Math.min(1, Math.max(0.08, val / pivotData.value.maxCell))
  return `color-mix(in srgb, var(--erp-accent-2) ${Math.round(ratio * 24)}%, transparent)`
}

function fmtPivotVal(val) {
  if (val === null) return '—'
  if (pivotMetric.value === 'marginPct') return `${val}%`
  if (pivotMetric.value === 'units') return val.toLocaleString()
  return `$${val.toLocaleString()}`
}

/* Drag & Drop */
function onDimDragStart(e, key) {
  draggingDim.value = key
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'copyMove'
    e.dataTransfer.setData('text/plain', key)
  }
}

function onDropToGroupBy(e) {
  e.preventDefault()
  const key = draggingDim.value
  dropZoneOver.value = ''
  draggingDim.value = ''
  if (!key) return
  if (!groupFields.value.includes(key)) {
    if (groupFields.value.length >= 2) groupFields.value = [groupFields.value[1], key]
    else groupFields.value.push(key)
  }
}

function onDropToPivotCol(e) {
  e.preventDefault()
  const key = draggingDim.value
  dropZoneOver.value = ''
  draggingDim.value = ''
  if (!key || key === pivotRowField.value) return
  pivotColField.value = key
}

function onDragEnd() {
  draggingDim.value = ''
  dropZoneOver.value = ''
}

/* Export & Share Actions */
function handleCsvDownload() {
  downloadReportCsv({
    title: activePreset.value.title,
    rows: filteredRows.value,
    showCols: showCols.value,
    formulaDef: activeFormula.value,
    valueLabel: activePreset.value.valueLabel,
    costLabel: activePreset.value.costLabel,
  })
  actionToast.value = `Downloaded ${activePreset.value.title}.csv (${filteredRows.value.length} rows)`
  setTimeout(() => {
    actionToast.value = ''
  }, 3200)
}

function handlePdfPrint() {
  printReportViaIframe({
    title: activePreset.value.title,
    subtitle: `Grouped by ${groupFields.value.map(dimLabel).join(' -> ') || 'None'} · Period: ${periodFilter.value}`,
    groupedTree: groupedTree.value,
    showCols: showCols.value,
    formulaDef: activeFormula.value,
    valueLabel: activePreset.value.valueLabel,
    costLabel: activePreset.value.costLabel,
  })
  actionToast.value = `Prepared PDF / Print output for ${activePreset.value.title}`
  setTimeout(() => {
    actionToast.value = ''
  }, 3200)
}

async function copyShareLink() {
  try {
    await navigator.clipboard?.writeText(shareUrl.value)
  } catch {
    /* fallback silently */
  }
  copiedFlag.value = true
  setTimeout(() => {
    copiedFlag.value = false
  }, 2200)
}

function saveSchedule() {
  scheduleSaved.value = `Scheduled ${scheduleCadence.value} digest to ${scheduleEmail.value} (${shareRole.value})`
}

function runTourAction(actionKey) {
  if (actionKey === 'nest-category') {
    viewMode.value = 'table'
    groupFields.value = ['branch', 'category']
    collapsedIds.value = new Set()
  } else if (actionKey === 'enable-formula') {
    showCols.value.budget = true
    showCols.value.variance = true
    formulaKey.value = 'net_contrib'
  } else if (actionKey === 'view-pivot') {
    viewMode.value = 'pivot'
  } else if (actionKey === 'view-chart') {
    viewMode.value = 'chart'
  } else if (actionKey === 'finish') {
    viewMode.value = 'chart'
  }
}

defineExpose({ runTourAction })
</script>

<template>
  <div class="erp-rds-root">
    <!-- Row 1: Report Command Bar -->
    <div class="erp-rds-topbar">
      <div class="erp-rds-left">
        <select v-model="presetId" class="erp-rds-select" aria-label="Report dataset preset">
          <option v-for="(p, id) in REPORT_PRESETS" :key="id" :value="id">{{ p.title }}</option>
        </select>

        <div data-tour="rd-views" class="erp-rds-seg" role="group" aria-label="Report display mode">
          <button
            type="button"
            class="erp-rds-seg-btn"
            :class="{ active: viewMode === 'table' }"
            @click="viewMode = 'table'"
          >
            <Table2 :size="12" aria-hidden="true" />
            <span>Grouped Table</span>
          </button>
          <button
            type="button"
            data-tour-action="view-pivot"
            class="erp-rds-seg-btn"
            :class="{ active: viewMode === 'pivot' }"
            @click="viewMode = 'pivot'"
          >
            <LayoutGrid :size="12" aria-hidden="true" />
            <span>Pivot Matrix</span>
          </button>
          <button
            type="button"
            data-tour-action="view-chart"
            class="erp-rds-seg-btn"
            :class="{ active: viewMode === 'chart' }"
            @click="viewMode = 'chart'"
          >
            <BarChart2 :size="12" aria-hidden="true" />
            <span>Table + Chart</span>
          </button>
        </div>
      </div>

      <div data-tour="rd-exports" class="erp-rds-actions">
        <button type="button" class="erp-rds-btn-outline" @click="handleCsvDownload">
          <Download :size="12" aria-hidden="true" />
          <span>Excel / CSV</span>
        </button>
        <button type="button" class="erp-rds-btn-primary" @click="handlePdfPrint">
          <Printer :size="12" aria-hidden="true" />
          <span>Print / PDF</span>
        </button>
        <button type="button" class="erp-rds-btn-outline" @click="shareOpen = true; scheduleSaved = ''">
          <Share2 :size="12" aria-hidden="true" />
          <span>Share</span>
        </button>
      </div>
    </div>

    <!-- Row 2: Drag-and-Drop Builder Shelf -->
    <div class="erp-rds-shelf">
      <div data-tour="rd-dimensions" class="erp-rds-shelf-row">
        <div class="erp-rds-dim-bank">
          <span class="erp-rds-lbl">Dimensions:</span>
          <button
            v-for="dim in DIMENSIONS"
            :key="dim.key"
            type="button"
            :data-tour-action="dim.key === 'category' ? 'dim-category' : undefined"
            draggable="true"
            class="erp-rds-dim-chip"
            :class="{ active: groupFields.includes(dim.key) }"
            @dragstart="onDimDragStart($event, dim.key)"
            @dragend="onDragEnd"
            @click="toggleGroupDim(dim.key)"
          >
            <GripVertical :size="11" aria-hidden="true" />
            <span>{{ dim.label }}</span>
          </button>
        </div>

        <div
          v-if="viewMode !== 'pivot'"
          class="erp-rds-dropzone"
          data-tour-drop="rd-groupby"
          :class="{ over: dropZoneOver === 'groupby' }"
          @dragover.prevent="dropZoneOver = 'groupby'"
          @dragleave="dropZoneOver = ''"
          @drop="onDropToGroupBy"
        >
          <span class="erp-rds-lbl">Group By (max 2):</span>
          <span v-if="!groupFields.length" class="erp-rds-drop-hint">Drop dimension here or click chip</span>
          <span v-for="(gf, idx) in groupFields" :key="gf" class="erp-rds-active-dim">
            <b>{{ idx + 1 }}.</b> {{ dimLabel(gf) }}
            <button type="button" :aria-label="`Remove ${dimLabel(gf)}`" @click="removeGroupDim(gf)">
              <X :size="10" />
            </button>
          </span>
        </div>

        <div
          v-else
          class="erp-rds-dropzone"
          :class="{ over: dropZoneOver === 'pivotcol' }"
          @dragover.prevent="dropZoneOver = 'pivotcol'"
          @dragleave="dropZoneOver = ''"
          @drop="onDropToPivotCol"
        >
          <span class="erp-rds-lbl">Rows:</span>
          <select v-model="pivotRowField" class="erp-rds-mini-sel" aria-label="Pivot row field">
            <option v-for="d in DIMENSIONS" :key="d.key" :value="d.key" :disabled="d.key === pivotColField">
              {{ d.label }}
            </option>
          </select>
          <span class="erp-rds-lbl">Cols:</span>
          <select v-model="pivotColField" class="erp-rds-mini-sel" aria-label="Pivot column field">
            <option v-for="d in DIMENSIONS" :key="d.key" :value="d.key" :disabled="d.key === pivotRowField">
              {{ d.label }}
            </option>
          </select>
        </div>
      </div>

      <div data-tour="rd-columns" class="erp-rds-shelf-row">
        <div class="erp-rds-cols">
          <button
            v-for="(lbl, key) in { cost: activePreset.costLabel, budget: 'Budget', margin: 'Margin %', variance: 'Var %', subtotals: 'Subtotals' }"
            :key="key"
            type="button"
            class="erp-rds-pill"
            :class="{ active: showCols[key] }"
            @click="showCols[key] = !showCols[key]"
          >
            <Check v-if="showCols[key]" :size="11" aria-hidden="true" />
            <span>{{ lbl }}</span>
          </button>
        </div>

        <div class="erp-rds-formula-wrap">
          <Sigma :size="12" aria-hidden="true" />
          <select v-model="formulaKey" data-tour-action="formula-select" class="erp-rds-mini-sel" aria-label="Custom calculated formula">
            <option v-for="(f, key) in FORMULA_PRESETS" :key="key" :value="key">
              Formula: {{ f.label }}
            </option>
          </select>

          <div class="erp-rds-periods">
            <button
              v-for="per in periodOptions"
              :key="per"
              type="button"
              class="erp-rds-pill"
              :class="{ active: periodFilter === per }"
              @click="periodFilter = per"
            >
              {{ per }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <p v-if="actionToast" class="erp-rds-toast" role="status">
      <Check :size="12" aria-hidden="true" />
      <span>{{ actionToast }}</span>
    </p>

    <!-- Embedded Chart Panel (Table + Chart Mode) -->
    <div v-if="viewMode === 'chart'" class="erp-rds-chart-card">
      <div class="erp-rds-chart-head">
        <strong>Actual {{ activePreset.valueLabel }} vs Budget by {{ dimLabel(groupFields[0] || 'category') }}</strong>
        <span v-if="activeChartGroup" class="erp-rds-mono erp-rds-chart-stat">
          {{ activeChartGroup.label }}: Actual ${{ activeChartGroup.actual.toLocaleString() }} · Budget ${{ activeChartGroup.budget.toLocaleString() }} ({{ activeChartGroup.marginPct }}% margin)
        </span>
      </div>

      <div class="erp-rds-bars">
        <button
          v-for="(grp, idx) in chartGroups"
          :key="grp.label"
          type="button"
          class="erp-rds-bar-col"
          :class="{ active: selectedChartIdx === idx }"
          @click="selectedChartIdx = idx"
        >
          <div class="erp-rds-bar-pair">
            <span class="bar-actual" :style="{ height: `${Math.max(8, (grp.actual / chartMax) * 100)}%` }" :title="`Actual: $${grp.actual.toLocaleString()}`"></span>
            <span class="bar-budget" :style="{ height: `${Math.max(8, (grp.budget / chartMax) * 100)}%` }" :title="`Budget: $${grp.budget.toLocaleString()}`"></span>
          </div>
          <small>{{ grp.label }}</small>
        </button>
      </div>
    </div>

    <!-- Pivot Matrix Mode -->
    <div v-if="viewMode === 'pivot'" class="erp-rds-pivot-wrap">
      <div class="erp-rds-pivot-bar">
        <span class="erp-rds-lbl">Metric:</span>
        <div class="erp-rds-seg">
          <button
            v-for="(lbl, key) in { revenue: activePreset.valueLabel, marginPct: 'Margin %', units: 'Units' }"
            :key="key"
            type="button"
            class="erp-rds-seg-btn"
            :class="{ active: pivotMetric === key }"
            @click="pivotMetric = key"
          >
            {{ lbl }}
          </button>
        </div>
      </div>

      <div class="erp-rds-tbl-wrap">
        <table class="erp-rds-tbl">
          <thead>
            <tr>
              <th>{{ dimLabel(pivotRowField) }} \ {{ dimLabel(pivotColField) }}</th>
              <th v-for="cKey in pivotData.colKeys" :key="cKey" class="num">{{ cKey }}</th>
              <th class="num">Row Total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="rKey in pivotData.rowKeys" :key="rKey">
              <td class="erp-rds-strong">{{ rKey }}</td>
              <td
                v-for="cKey in pivotData.colKeys"
                :key="cKey"
                class="num erp-rds-mono"
                :style="{ background: pivotBg(pivotData.cells[rKey][cKey]) }"
              >
                {{ fmtPivotVal(pivotData.cells[rKey][cKey]) }}
              </td>
              <td class="num erp-rds-mono erp-rds-strong">{{ fmtPivotVal(pivotData.rowTotals[rKey]) }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="erp-rds-grand">
              <td>Column Total</td>
              <td v-for="cKey in pivotData.colKeys" :key="cKey" class="num erp-rds-mono">
                {{ fmtPivotVal(pivotData.colTotals[cKey]) }}
              </td>
              <td class="num erp-rds-mono">{{ fmtPivotVal(pivotData.grandTotal) }}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <!-- Grouped Table Mode (Also renders under Chart in Table + Chart mode) -->
    <div v-else class="erp-rds-tbl-wrap">
      <table class="erp-rds-tbl">
        <thead>
          <tr>
            <th>
              <button type="button" class="erp-rds-sort" @click="toggleSort('item')">
                <span>Line Item / Group</span>
                <ArrowUpDown :size="11" />
              </button>
            </th>
            <th class="num">
              <button type="button" class="erp-rds-sort num" @click="toggleSort('revenue')">
                <span>{{ activePreset.valueLabel }}</span>
                <ArrowUpDown :size="11" />
              </button>
            </th>
            <th v-if="showCols.cost" class="num">
              <button type="button" class="erp-rds-sort num" @click="toggleSort('cost')">
                <span>{{ activePreset.costLabel }}</span>
                <ArrowUpDown :size="11" />
              </button>
            </th>
            <th v-if="showCols.budget" class="num">
              <button type="button" class="erp-rds-sort num" @click="toggleSort('budget')">
                <span>Budget</span>
                <ArrowUpDown :size="11" />
              </button>
            </th>
            <th v-if="showCols.margin" class="num">
              <button type="button" class="erp-rds-sort num" @click="toggleSort('marginPct')">
                <span>Margin</span>
                <ArrowUpDown :size="11" />
              </button>
            </th>
            <th v-if="showCols.variance" class="num">
              <button type="button" class="erp-rds-sort num" @click="toggleSort('variancePct')">
                <span>Var %</span>
                <ArrowUpDown :size="11" />
              </button>
            </th>
            <th v-if="activeFormula.key !== 'none'" class="num">
              <button type="button" class="erp-rds-sort num" @click="toggleSort('formulaVal')">
                <span>{{ activeFormula.shortLabel }}</span>
                <ArrowUpDown :size="11" />
              </button>
            </th>
          </tr>
        </thead>

        <tbody>
          <!-- Flat rows (when 0 dimensions grouped) -->
          <template v-if="groupedTree.levels === 0">
            <tr v-for="r in groupedTree.flatRows" :key="r.id">
              <td>
                <span class="erp-rds-strong">{{ r.item }}</span>
                <span class="erp-rds-meta"> · {{ r.branch }} / {{ r.category }}</span>
              </td>
              <td class="num erp-rds-mono">${{ r.revenue.toLocaleString() }}</td>
              <td v-if="showCols.cost" class="num erp-rds-mono">${{ r.cost.toLocaleString() }}</td>
              <td v-if="showCols.budget" class="num erp-rds-mono">${{ r.budget.toLocaleString() }}</td>
              <td v-if="showCols.margin" class="num erp-rds-mono">{{ r.marginPct }}%</td>
              <td v-if="showCols.variance" class="num erp-rds-mono">
                <span class="erp-rds-var" :class="r.variancePct >= 0 ? 'pos' : 'neg'">
                  {{ r.variancePct > 0 ? '+' : '' }}{{ r.variancePct }}%
                </span>
              </td>
              <td v-if="activeFormula.key !== 'none'" class="num erp-rds-mono">
                {{ formatFormulaValue(r.formulaVal, activeFormula) }}
              </td>
            </tr>
          </template>

          <!-- 1-Level or 2-Level Nested Grouping -->
          <template v-else v-for="g1 in groupedTree.groups" :key="g1.id">
            <tr class="erp-rds-g1" @click="toggleCollapse(g1.id)">
              <td>
                <span class="erp-rds-ghead">
                  <ChevronRight v-if="isCollapsed(g1.id)" :size="13" />
                  <ChevronDown v-else :size="13" />
                  <strong>{{ g1.label }}</strong>
                  <small>({{ g1.count }})</small>
                </span>
              </td>
              <td class="num erp-rds-mono">${{ g1.totals.revenue.toLocaleString() }}</td>
              <td v-if="showCols.cost" class="num erp-rds-mono">${{ g1.totals.cost.toLocaleString() }}</td>
              <td v-if="showCols.budget" class="num erp-rds-mono">${{ g1.totals.budget.toLocaleString() }}</td>
              <td v-if="showCols.margin" class="num erp-rds-mono">{{ g1.totals.marginPct }}%</td>
              <td v-if="showCols.variance" class="num erp-rds-mono">{{ g1.totals.variancePct > 0 ? '+' : '' }}{{ g1.totals.variancePct }}%</td>
              <td v-if="activeFormula.key !== 'none'" class="num erp-rds-mono">
                {{ formatFormulaValue(g1.totals.formulaVal, activeFormula) }}
              </td>
            </tr>

            <template v-if="!isCollapsed(g1.id)">
              <template v-if="groupedTree.levels === 2" v-for="g2 in g1.subgroups" :key="g2.id">
                <tr class="erp-rds-g2" @click="toggleCollapse(g2.id)">
                  <td class="indent-1">
                    <span class="erp-rds-ghead">
                      <ChevronRight v-if="isCollapsed(g2.id)" :size="12" />
                      <ChevronDown v-else :size="12" />
                      <span>{{ g2.label }}</span>
                      <small>({{ g2.count }})</small>
                    </span>
                  </td>
                  <td class="num erp-rds-mono">${{ g2.totals.revenue.toLocaleString() }}</td>
                  <td v-if="showCols.cost" class="num erp-rds-mono">${{ g2.totals.cost.toLocaleString() }}</td>
                  <td v-if="showCols.budget" class="num erp-rds-mono">${{ g2.totals.budget.toLocaleString() }}</td>
                  <td v-if="showCols.margin" class="num erp-rds-mono">{{ g2.totals.marginPct }}%</td>
                  <td v-if="showCols.variance" class="num erp-rds-mono">{{ g2.totals.variancePct > 0 ? '+' : '' }}{{ g2.totals.variancePct }}%</td>
                  <td v-if="activeFormula.key !== 'none'" class="num erp-rds-mono">
                    {{ formatFormulaValue(g2.totals.formulaVal, activeFormula) }}
                  </td>
                </tr>

                <template v-if="!isCollapsed(g2.id)">
                  <tr v-for="r in g2.rows" :key="r.id">
                    <td class="indent-2">
                      {{ r.item }} <span class="erp-rds-meta">· {{ r.quarter }}</span>
                    </td>
                    <td class="num erp-rds-mono">${{ r.revenue.toLocaleString() }}</td>
                    <td v-if="showCols.cost" class="num erp-rds-mono">${{ r.cost.toLocaleString() }}</td>
                    <td v-if="showCols.budget" class="num erp-rds-mono">${{ r.budget.toLocaleString() }}</td>
                    <td v-if="showCols.margin" class="num erp-rds-mono">{{ r.marginPct }}%</td>
                    <td v-if="showCols.variance" class="num erp-rds-mono">
                      <span class="erp-rds-var" :class="r.variancePct >= 0 ? 'pos' : 'neg'">
                        {{ r.variancePct > 0 ? '+' : '' }}{{ r.variancePct }}%
                      </span>
                    </td>
                    <td v-if="activeFormula.key !== 'none'" class="num erp-rds-mono">
                      {{ formatFormulaValue(r.formulaVal, activeFormula) }}
                    </td>
                  </tr>
                </template>
              </template>

              <template v-else>
                <tr v-for="r in g1.rows" :key="r.id">
                  <td class="indent-1">
                    {{ r.item }} <span class="erp-rds-meta">· {{ r.category }} / {{ r.quarter }}</span>
                  </td>
                  <td class="num erp-rds-mono">${{ r.revenue.toLocaleString() }}</td>
                  <td v-if="showCols.cost" class="num erp-rds-mono">${{ r.cost.toLocaleString() }}</td>
                  <td v-if="showCols.budget" class="num erp-rds-mono">${{ r.budget.toLocaleString() }}</td>
                  <td v-if="showCols.margin" class="num erp-rds-mono">{{ r.marginPct }}%</td>
                  <td v-if="showCols.variance" class="num erp-rds-mono">
                    <span class="erp-rds-var" :class="r.variancePct >= 0 ? 'pos' : 'neg'">
                      {{ r.variancePct > 0 ? '+' : '' }}{{ r.variancePct }}%
                    </span>
                  </td>
                  <td v-if="activeFormula.key !== 'none'" class="num erp-rds-mono">
                    {{ formatFormulaValue(r.formulaVal, activeFormula) }}
                  </td>
                </tr>
              </template>

              <tr v-if="showCols.subtotals" class="erp-rds-sub">
                <td>{{ g1.label }} Subtotal</td>
                <td class="num erp-rds-mono">${{ g1.totals.revenue.toLocaleString() }}</td>
                <td v-if="showCols.cost" class="num erp-rds-mono">${{ g1.totals.cost.toLocaleString() }}</td>
                <td v-if="showCols.budget" class="num erp-rds-mono">${{ g1.totals.budget.toLocaleString() }}</td>
                <td v-if="showCols.margin" class="num erp-rds-mono">{{ g1.totals.marginPct }}%</td>
                <td v-if="showCols.variance" class="num erp-rds-mono">{{ g1.totals.variancePct > 0 ? '+' : '' }}{{ g1.totals.variancePct }}%</td>
                <td v-if="activeFormula.key !== 'none'" class="num erp-rds-mono">
                  {{ formatFormulaValue(g1.totals.formulaVal, activeFormula) }}
                </td>
              </tr>
            </template>
          </template>
        </tbody>

        <tfoot>
          <tr class="erp-rds-grand">
            <td>Grand Total ({{ filteredRows.length }} rows)</td>
            <td class="num erp-rds-mono">${{ groupedTree.grandTotal.revenue.toLocaleString() }}</td>
            <td v-if="showCols.cost" class="num erp-rds-mono">${{ groupedTree.grandTotal.cost.toLocaleString() }}</td>
            <td v-if="showCols.budget" class="num erp-rds-mono">${{ groupedTree.grandTotal.budget.toLocaleString() }}</td>
            <td v-if="showCols.margin" class="num erp-rds-mono">{{ groupedTree.grandTotal.marginPct }}%</td>
            <td v-if="showCols.variance" class="num erp-rds-mono">
              {{ groupedTree.grandTotal.variancePct > 0 ? '+' : '' }}{{ groupedTree.grandTotal.variancePct }}%
            </td>
            <td v-if="activeFormula.key !== 'none'" class="num erp-rds-mono">
              {{ formatFormulaValue(groupedTree.grandTotal.formulaVal, activeFormula) }}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>

    <!-- Modal: Share Live Report & Schedule Digest -->
    <div v-if="shareOpen" class="erp-rds-modal-bg" @click.self="shareOpen = false">
      <div class="erp-rds-modal" role="dialog" aria-modal="true" aria-label="Share Report & Schedule">
        <header>
          <strong>Share Live Report &amp; Automated Digest</strong>
          <button type="button" aria-label="Close modal" @click="shareOpen = false"><X :size="14" /></button>
        </header>
        <div class="erp-rds-modal-body">
          <div class="erp-rds-field">
            <span>Access Scope</span>
            <div class="erp-rds-seg">
              <button
                v-for="r in ['Leadership', 'Finance & Ops', 'Read-Only Link']"
                :key="r"
                type="button"
                class="erp-rds-seg-btn"
                :class="{ active: shareRole === r }"
                @click="shareRole = r"
              >
                {{ r }}
              </button>
            </div>
          </div>

          <div class="erp-rds-field">
            <label for="rds-share-url">Live Report Link</label>
            <div class="erp-rds-copy-row">
              <input id="rds-share-url" :value="shareUrl" type="text" readonly class="erp-rds-mono" />
              <button type="button" class="erp-rds-btn-primary" @click="copyShareLink">
                <Check v-if="copiedFlag" :size="12" />
                <Copy v-else :size="12" />
                <span>{{ copiedFlag ? 'Copied' : 'Copy' }}</span>
              </button>
            </div>
          </div>

          <div class="erp-rds-sched-box">
            <label class="erp-rds-sched-check">
              <input v-model="scheduleEnabled" type="checkbox" />
              <span>Send automated PDF / Excel digest via email</span>
            </label>
            <div v-if="scheduleEnabled" class="erp-rds-sched-fields">
              <select v-model="scheduleCadence" class="erp-rds-select" aria-label="Schedule frequency">
                <option>Weekly Mon 08:00</option>
                <option>Daily 18:00</option>
                <option>Monthly 1st 09:00</option>
              </select>
              <input v-model="scheduleEmail" type="email" class="erp-rds-input" aria-label="Digest recipients" />
            </div>
          </div>

          <p v-if="scheduleSaved" class="erp-rds-toast" role="status">
            <Check :size="12" />
            <span>{{ scheduleSaved }}</span>
          </p>
        </div>
        <footer>
          <button type="button" class="erp-rds-btn-outline" @click="shareOpen = false">Close</button>
          <button type="button" class="erp-rds-btn-primary" @click="saveSchedule">Save Share Settings</button>
        </footer>
      </div>
    </div>
  </div>
</template>

<style scoped>
.erp-rds-root {
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 10px;
}

.erp-rds-topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
}

.erp-rds-left,
.erp-rds-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.erp-rds-select,
.erp-rds-mini-sel,
.erp-rds-input {
  padding: 5px 8px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: 0.72rem;
  font-weight: 600;
}

.erp-rds-mini-sel {
  padding: 3px 6px;
  font-size: 0.69rem;
}

.erp-rds-seg {
  display: inline-flex;
  flex-wrap: wrap;
  padding: 2px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
}

.erp-rds-seg-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--erp-text-soft);
  font-size: 0.7rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-rds-seg-btn.active {
  background: var(--erp-accent);
  color: var(--erp-on-accent);
}

.erp-rds-btn-primary,
.erp-rds-btn-outline {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: var(--erp-radius-sm);
  font-size: 0.71rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-rds-btn-primary {
  border: 0;
  background: var(--erp-accent);
  color: var(--erp-on-accent);
}

.erp-rds-btn-outline {
  border: 1px solid var(--erp-border-2);
  background: var(--erp-surface);
  color: var(--erp-text);
}

.erp-rds-btn-outline:hover {
  border-color: var(--erp-accent-2);
  color: var(--erp-accent-2);
}

/* Drag & Drop Builder Shelf */
.erp-rds-shelf {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 9px 10px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-rds-shelf-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.erp-rds-dim-bank,
.erp-rds-cols,
.erp-rds-formula-wrap,
.erp-rds-periods {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}

.erp-rds-lbl {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
}

.erp-rds-dim-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: 0.69rem;
  font-weight: 600;
  cursor: grab;
}

.erp-rds-dim-chip.active {
  border-color: var(--erp-tag-border);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-rds-dropzone {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border: 1px dashed var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.erp-rds-dropzone.over {
  border-color: var(--erp-accent-2);
  background: var(--erp-tag-bg);
}

.erp-rds-drop-hint {
  color: var(--erp-text-faint);
  font-size: 0.68rem;
}

.erp-rds-active-dim {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 4px;
  background: var(--erp-accent);
  color: var(--erp-on-accent);
  font-size: 0.68rem;
  font-weight: 600;
}

.erp-rds-active-dim button {
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.erp-rds-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-pill);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: 0.68rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-rds-pill.active {
  border-color: var(--erp-tag-border);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-rds-formula-wrap {
  color: var(--erp-accent-2);
}

.erp-rds-toast {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  color: var(--erp-success);
  font-size: 0.72rem;
  font-weight: 600;
}

/* Chart Card */
.erp-rds-chart-card {
  padding: 12px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-rds-chart-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 10px;
}

.erp-rds-chart-head strong {
  color: var(--erp-text);
  font-size: 0.76rem;
}

.erp-rds-chart-stat {
  color: var(--erp-accent-2);
  font-size: 0.69rem;
  font-weight: 600;
}

.erp-rds-bars {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(72px, 100%), 1fr));
  gap: 10px;
  padding-top: 6px;
}

.erp-rds-bar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 6px 4px;
  border: 1px solid transparent;
  border-radius: var(--erp-radius-sm);
  background: transparent;
  cursor: pointer;
}

.erp-rds-bar-col.active {
  border-color: var(--erp-tag-border);
  background: var(--erp-bg-alt);
}

.erp-rds-bar-pair {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  height: 74px;
}

.erp-rds-bar-pair span {
  width: 14px;
  border-radius: 3px 3px 0 0;
  transition: height 0.2s ease;
}

.bar-actual {
  background: var(--erp-accent-2);
}

.bar-budget {
  background: var(--erp-border-2);
}

.erp-rds-bar-col small {
  color: var(--erp-text-soft);
  font-size: 0.68rem;
  font-weight: 600;
}

/* Pivot & Report Tables */
.erp-rds-pivot-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.erp-rds-pivot-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.erp-rds-tbl-wrap {
  min-width: 0;
  max-width: 100%;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-rds-tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.72rem;
}

.erp-rds-tbl th,
.erp-rds-tbl td {
  padding: 6px 9px;
  border-bottom: 1px solid var(--erp-border);
  text-align: left;
  color: var(--erp-text-soft);
}

.erp-rds-tbl th {
  background: var(--erp-bg-alt);
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.63rem;
  font-weight: 700;
  text-transform: uppercase;
  white-space: nowrap;
}

.erp-rds-tbl .num {
  text-align: right;
}

.erp-rds-sort {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-transform: inherit;
  cursor: pointer;
}

.erp-rds-sort.num {
  margin-left: auto;
}

.erp-rds-mono {
  font-family: var(--erp-font-mono);
  font-variant-numeric: tabular-nums;
}

.erp-rds-strong {
  color: var(--erp-text);
  font-weight: 600;
}

.erp-rds-meta {
  color: var(--erp-text-faint);
  font-size: 0.67rem;
}

.erp-rds-g1 {
  background: var(--erp-bg-alt);
  cursor: pointer;
}

.erp-rds-g1 td {
  color: var(--erp-text);
  font-weight: 600;
}

.erp-rds-g2 {
  cursor: pointer;
}

.erp-rds-g2 td {
  color: var(--erp-text);
  font-weight: 600;
}

.erp-rds-ghead {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.erp-rds-ghead small {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.64rem;
}

.indent-1 {
  padding-left: 20px !important;
}

.indent-2 {
  padding-left: 34px !important;
}

.erp-rds-sub td {
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-weight: 600;
}

.erp-rds-grand td {
  border-bottom: 0;
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-weight: 700;
}

.erp-rds-var {
  padding: 1px 5px;
  border-radius: 3px;
  font-size: 0.66rem;
  font-weight: 600;
}

.erp-rds-var.pos {
  background: var(--erp-success-bg);
  color: var(--erp-success);
}

.erp-rds-var.neg {
  background: var(--erp-error-bg);
  color: var(--erp-error);
}

/* Share Modal */
.erp-rds-modal-bg {
  position: fixed;
  inset: 0;
  z-index: 1300;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(7, 11, 9, 0.68);
  backdrop-filter: blur(4px);
}

.erp-rds-modal {
  width: min(460px, 100%);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  box-shadow: var(--erp-shadow-md);
}

.erp-rds-modal header,
.erp-rds-modal footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--erp-border);
}

.erp-rds-modal footer {
  border-bottom: 0;
  border-top: 1px solid var(--erp-border);
  justify-content: flex-end;
}

.erp-rds-modal header strong {
  color: var(--erp-text);
  font-size: 0.78rem;
}

.erp-rds-modal header button {
  display: grid;
  place-items: center;
  padding: 3px;
  border: 0;
  background: transparent;
  color: var(--erp-text-faint);
  cursor: pointer;
}

.erp-rds-modal-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
}

.erp-rds-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.erp-rds-field label,
.erp-rds-field > span {
  color: var(--erp-text-soft);
  font-size: 0.69rem;
  font-weight: 600;
}

.erp-rds-copy-row {
  display: flex;
  gap: 6px;
}

.erp-rds-copy-row input {
  flex: 1;
  min-width: 0;
  padding: 5px 8px;
  border: 1px solid var(--erp-border);
  border-radius: 4px;
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: 0.69rem;
}

.erp-rds-sched-box {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 9px 10px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
}

.erp-rds-sched-check {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--erp-text);
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-rds-sched-fields {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 6px;
}

@media (max-width: 480px) {
  .erp-rds-sched-fields {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
