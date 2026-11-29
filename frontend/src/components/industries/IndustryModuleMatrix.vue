<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, ArrowUpRight, RotateCw, SlidersHorizontal, X } from 'lucide-vue-next'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'
import { useIndustryCatalog, useIndustryMatrix } from '@/composables/useIndustryCatalog'
import { getModuleCategoryMeta, industryHref } from '@/utils/industrySearch'

const emit = defineEmits(['configure-blueprint'])

const { groups, ensureCatalog } = useIndustryCatalog()
const { matrix, loading, error, ensureMatrix } = useIndustryMatrix()

const scopeMode = ref('flagship')
const selectedGroup = ref('')
const rowFilter = ref('')
const activeCell = ref(null)

const SHORT_MODULE_LABELS = {
  'Finance & Accounting': 'Finance',
  'HR & Payroll': 'HR & Payroll',
  'Inventory Management': 'Inventory',
  'Purchase Management': 'Purchasing',
  'Sales & CRM': 'Sales & CRM',
  'Asset Management': 'Assets',
  Manufacturing: 'Manufacturing',
  'Project Management': 'Projects',
  'Supply Chain': 'Supply Chain',
  Healthcare: 'Healthcare',
  'POS & Retail': 'POS & Retail',
  'Real Estate': 'Real Estate',
}

const modules = computed(() => matrix.value.modules || [])
const allRows = computed(() => matrix.value.rows || [])
const flagshipCount = computed(() => allRows.value.filter((r) => r.coverage === 'Flagship').length)

const visibleRows = computed(() => {
  const q = rowFilter.value.trim().toLowerCase()
  return allRows.value.filter((row) => {
    if (selectedGroup.value && row.group_slug !== selectedGroup.value) return false
    if (
      scopeMode.value === 'flagship' &&
      !selectedGroup.value &&
      !q &&
      row.coverage !== 'Flagship'
    ) {
      return false
    }
    if (q) {
      const hay = `${row.title} ${row.group_title}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

function shortModuleName(mod) {
  return SHORT_MODULE_LABELS[mod.module_name] || mod.module_name
}

function cellCode(rel) {
  if (rel === 'Core') return 'C'
  if (rel === 'Recommended') return 'R'
  if (rel === 'Optional') return 'O'
  return '—'
}

function cellClass(rel) {
  if (rel === 'Core') return 'is-core'
  if (rel === 'Recommended') return 'is-rec'
  if (rel === 'Optional') return 'is-opt'
  return 'is-none'
}

function onCellClick(row, mod, rel) {
  if (!rel) return
  if (
    activeCell.value &&
    activeCell.value.row.slug === row.slug &&
    activeCell.value.mod.module === mod.module
  ) {
    activeCell.value = null
    return
  }
  activeCell.value = { row, mod, relevance: rel }
}

function isSelectedCell(row, mod) {
  return Boolean(
    activeCell.value &&
      activeCell.value.row.slug === row.slug &&
      activeCell.value.mod.module === mod.module
  )
}

function configureFromCell() {
  if (!activeCell.value) return
  emit('configure-blueprint', {
    slug: activeCell.value.row.slug,
    module: activeCell.value.mod.module,
  })
}

function resetFilters() {
  selectedGroup.value = ''
  rowFilter.value = ''
  scopeMode.value = 'all'
}

async function loadAll() {
  await Promise.all([ensureCatalog().catch(() => {}), ensureMatrix().catch(() => {})])
}

onMounted(loadAll)
</script>

<template>
  <div class="erp-mtx">
    <UiSkeleton v-if="loading && !allRows.length" variant="cards" />

    <UiEmptyState
      v-else-if="error && !allRows.length"
      tone="error"
      title="Could not load the Industry × Module Matrix"
      :description="error"
    >
      <template #actions>
        <UiButton variant="primary" @click="ensureMatrix({ force: true })">
          <RotateCw :size="15" aria-hidden="true" />
          <span>Try again</span>
        </UiButton>
      </template>
    </UiEmptyState>

    <template v-else>
      <!-- Controls & Accessible Legend -->
      <div class="erp-mtx-controls">
        <div class="erp-mtx-filters">
          <div class="erp-mtx-toggle" role="group" aria-label="Rows shown in matrix">
            <button
              type="button"
              class="erp-mtx-toggle-btn"
              :class="{ 'is-active': scopeMode === 'flagship' && !selectedGroup && !rowFilter }"
              @click="scopeMode = 'flagship'; selectedGroup = ''; rowFilter = ''"
            >
              Flagship ({{ flagshipCount }})
            </button>
            <button
              type="button"
              class="erp-mtx-toggle-btn"
              :class="{ 'is-active': scopeMode === 'all' || selectedGroup || rowFilter }"
              @click="scopeMode = 'all'"
            >
              All Sectors ({{ allRows.length }})
            </button>
          </div>

          <select
            v-model="selectedGroup"
            aria-label="Filter matrix by industry group"
            class="erp-mtx-select"
          >
            <option value="">All industry groups</option>
            <option v-for="g in groups" :key="g.slug" :value="g.slug">
              {{ g.title }}
            </option>
          </select>

          <input
            v-model="rowFilter"
            type="search"
            placeholder="Filter industry..."
            aria-label="Filter matrix rows by industry name"
            class="erp-mtx-input"
          />
        </div>

        <div class="erp-mtx-legend" aria-label="Relevance legend">
          <span class="erp-mtx-leg-item">
            <span class="erp-mtx-pill is-core erp-mono" aria-hidden="true">C</span>
            <span>Core</span>
          </span>
          <span class="erp-mtx-leg-item">
            <span class="erp-mtx-pill is-rec erp-mono" aria-hidden="true">R</span>
            <span>Recommended</span>
          </span>
          <span class="erp-mtx-leg-item">
            <span class="erp-mtx-pill is-opt erp-mono" aria-hidden="true">O</span>
            <span>Optional</span>
          </span>
          <span class="erp-mtx-leg-item">
            <span class="erp-mtx-pill is-none erp-mono" aria-hidden="true">—</span>
            <span>Not typical</span>
          </span>
        </div>
      </div>

      <!-- Active Cell Inspector -->
      <div v-if="activeCell" class="erp-mtx-inspector" role="status">
        <div class="erp-mtx-inspector-info">
          <UiBadge :tone="activeCell.relevance === 'Core' ? 'brand' : activeCell.relevance === 'Recommended' ? 'success' : 'neutral'">
            {{ activeCell.relevance }}
          </UiBadge>
          <strong>{{ activeCell.row.title }}</strong>
          <span class="erp-mtx-inspector-sep" aria-hidden="true">×</span>
          <strong>{{ activeCell.mod.module_name }}</strong>
        </div>

        <div class="erp-mtx-inspector-actions">
          <UiButton variant="secondary" size="sm" :to="industryHref(activeCell.row)">
            <span>{{ activeCell.row.has_page ? 'Open sector page' : 'Consult team' }}</span>
            <ArrowUpRight :size="14" aria-hidden="true" />
          </UiButton>
          <UiButton variant="primary" size="sm" @click="configureFromCell">
            <SlidersHorizontal :size="14" aria-hidden="true" />
            <span>Configure in Blueprint</span>
            <ArrowRight :size="14" aria-hidden="true" />
          </UiButton>
          <button
            type="button"
            class="erp-mtx-close"
            aria-label="Close cell detail"
            @click="activeCell = null"
          >
            <X :size="15" aria-hidden="true" />
          </button>
        </div>
      </div>

      <!-- Empty Filter State -->
      <UiEmptyState
        v-if="!visibleRows.length"
        title="No industries match your matrix filter"
        description="Reset the group or keyword filter to compare all 48 industries across ERPExtra modules."
      >
        <template #actions>
          <UiButton variant="secondary" @click="resetFilters">Show all industries</UiButton>
        </template>
      </UiEmptyState>

      <!-- Semantic Scrollable Table -->
      <div
        v-else
        class="erp-mtx-scroll"
        tabindex="0"
        role="region"
        aria-label="Industry by module relevance matrix"
      >
        <table class="erp-mtx-table">
          <thead>
            <tr>
              <th scope="col" class="erp-mtx-sticky-col erp-mtx-head-ind">
                Industry ({{ visibleRows.length }})
              </th>
              <th
                v-for="mod in modules"
                :key="mod.module"
                scope="col"
                class="erp-mtx-head-mod"
              >
                <span class="erp-mtx-mod-type">{{ getModuleCategoryMeta(mod.module_type).shortLabel }}</span>
                <span class="erp-mtx-mod-title">{{ shortModuleName(mod) }}</span>
              </th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="row in visibleRows"
              :key="row.slug"
              :class="{ 'is-row-selected': activeCell?.row?.slug === row.slug }"
            >
              <th scope="row" class="erp-mtx-sticky-col erp-mtx-row-head">
                <RouterLink :to="industryHref(row)" class="erp-mtx-row-link">
                  <span class="erp-mtx-row-name">{{ row.title }}</span>
                  <span class="erp-mtx-row-group">{{ row.group_title }}</span>
                </RouterLink>
              </th>

              <td
                v-for="mod in modules"
                :key="`${row.slug}-${mod.module}`"
                class="erp-mtx-td"
              >
                <button
                  v-if="row.cells?.[mod.module]"
                  type="button"
                  class="erp-mtx-cell-btn"
                  :class="[
                    cellClass(row.cells[mod.module]),
                    { 'is-selected': isSelectedCell(row, mod) },
                  ]"
                  :aria-label="`${row.title}, ${mod.module_name}: ${row.cells[mod.module]}`"
                  :aria-pressed="isSelectedCell(row, mod) ? 'true' : 'false'"
                  @click="onCellClick(row, mod, row.cells[mod.module])"
                >
                  <span class="erp-mono">{{ cellCode(row.cells[mod.module]) }}</span>
                </button>
                <span
                  v-else
                  class="erp-mtx-empty erp-mono"
                  :aria-label="`${row.title}, ${mod.module_name}: Not typically required`"
                >
                  —
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<style scoped>
.erp-mtx {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: var(--space-4);
}

.erp-mtx-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.erp-mtx-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.erp-mtx-toggle {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
}

.erp-mtx-toggle-btn {
  min-height: 32px;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
}

.erp-mtx-toggle-btn.is-active {
  background: var(--erp-surface);
  color: var(--erp-text);
  font-weight: 600;
  box-shadow: var(--erp-shadow-sm);
}

.erp-mtx-select,
.erp-mtx-input {
  min-width: 0;
  max-width: 100%;
  min-height: 36px;
  padding: 0 var(--space-3);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: var(--text-xs);
}

.erp-mtx-input {
  width: 190px;
}

.erp-mtx-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
  font-size: var(--text-xs);
  color: var(--erp-text-soft);
}

.erp-mtx-leg-item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.erp-mtx-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
}

.erp-mtx-pill.is-core,
.erp-mtx-cell-btn.is-core {
  border: 1px solid var(--erp-accent);
  background: var(--erp-accent);
  color: var(--erp-on-accent);
}

.erp-mtx-pill.is-rec,
.erp-mtx-cell-btn.is-rec {
  border: 1px solid var(--erp-tag-border);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-mtx-pill.is-opt,
.erp-mtx-cell-btn.is-opt {
  border: 1px solid var(--erp-border);
  background: var(--erp-surface-2);
  color: var(--erp-text-soft);
}

.erp-mtx-pill.is-none {
  border: 1px solid var(--erp-border);
  background: transparent;
  color: var(--erp-text-faint);
}

/* Inspector Strip */
.erp-mtx-inspector {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--erp-accent-2);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-mtx-inspector-info {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--erp-text);
}

.erp-mtx-inspector-sep {
  color: var(--erp-text-faint);
}

.erp-mtx-inspector-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.erp-mtx-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  cursor: pointer;
}

/* Table */
.erp-mtx-scroll {
  min-width: 0;
  max-width: 100%;
  overflow-x: auto;
  max-height: 580px;
  overflow-y: auto;
  scrollbar-gutter: stable;
  overscroll-behavior-x: contain;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-mtx-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  min-width: 980px;
}

.erp-mtx-table thead th {
  position: sticky;
  top: 0;
  z-index: 3;
  padding: var(--space-3) var(--space-2);
  border-bottom: 1px solid var(--erp-border-2);
  background: var(--erp-bg-alt);
  text-align: center;
  vertical-align: bottom;
}

.erp-mtx-sticky-col {
  position: sticky;
  left: 0;
  z-index: 2;
  min-width: 220px;
  border-right: 1px solid var(--erp-border);
  background: var(--erp-surface);
  text-align: left !important;
}

.erp-mtx-table thead .erp-mtx-sticky-col {
  z-index: 4;
  background: var(--erp-bg-alt);
  padding: var(--space-3) var(--space-4);
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.erp-mtx-head-mod {
  min-width: 78px;
}

.erp-mtx-mod-type {
  display: block;
  margin-bottom: 2px;
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 10px;
  font-weight: 500;
  text-transform: uppercase;
}

.erp-mtx-mod-title {
  display: block;
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 1.25;
}

.erp-mtx-table tbody tr td,
.erp-mtx-table tbody tr th {
  border-bottom: 1px solid var(--erp-border);
}

.erp-mtx-table tbody tr:last-child td,
.erp-mtx-table tbody tr:last-child th {
  border-bottom: 0;
}

.erp-mtx-table tbody tr:hover td,
.erp-mtx-table tbody tr:hover .erp-mtx-sticky-col,
.erp-mtx-table tbody tr.is-row-selected td,
.erp-mtx-table tbody tr.is-row-selected .erp-mtx-sticky-col {
  background: var(--erp-bg-alt);
}

.erp-mtx-row-head {
  padding: var(--space-2) var(--space-4);
  font-weight: 500;
}

.erp-mtx-row-link {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1px;
  text-decoration: none;
  color: inherit;
}

.erp-mtx-row-name {
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
}

.erp-mtx-row-link:hover .erp-mtx-row-name {
  color: var(--erp-accent-2);
}

.erp-mtx-row-group {
  color: var(--erp-text-faint);
  font-size: 11px;
}

.erp-mtx-td {
  padding: var(--space-2);
  text-align: center;
}

.erp-mtx-cell-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 28px;
  border-radius: 5px;
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
  transition: transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-mtx-cell-btn:hover {
  transform: scale(1.06);
}

.erp-mtx-cell-btn.is-selected {
  outline: 2px solid var(--erp-text);
  outline-offset: 2px;
}

.erp-mtx-empty {
  color: var(--erp-border-2);
  font-size: var(--text-xs);
}

@media (max-width: 640px) {
  .erp-mtx-sticky-col {
    min-width: 170px;
  }

  .erp-mtx-input {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-mtx-cell-btn {
    transition: none;
  }
}
</style>
