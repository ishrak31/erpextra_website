<script setup>
import { computed, ref, useId } from 'vue'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-vue-next'

const props = defineProps({
  caption: { type: String, required: true },
  columns: { type: Array, required: true }, // [{ key, label, sortable?, align?, width?, mono? }]
  rows: { type: Array, default: () => [] },
  rowKey: { type: String, default: 'name' },
  loading: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  selectedKeys: { type: Array, default: () => [] },
  sortKey: { type: String, default: '' },
  sortDir: { type: String, default: 'asc' }, // 'asc' | 'desc'
  page: { type: Number, default: 1 },
  pageSize: { type: Number, default: 25 },
  total: { type: Number, default: 0 },
  clickableRows: { type: Boolean, default: false },
})

const emit = defineEmits(['sort', 'row-click', 'update:selectedKeys', 'page-change'])

const captionId = `adm-tbl-${useId()}`
const statusMessage = ref('')

const allSelected = computed(() => {
  if (!props.rows.length) return false
  return props.rows.every((r) => props.selectedKeys.includes(r[props.rowKey]))
})

const totalPages = computed(() => Math.max(1, Math.ceil((props.total || props.rows.length) / props.pageSize)))

function toggleAll(checked) {
  if (checked) {
    emit(
      'update:selectedKeys',
      props.rows.map((r) => r[props.rowKey])
    )
  } else {
    emit('update:selectedKeys', [])
  }
}

function toggleRow(key, checked) {
  const next = new Set(props.selectedKeys)
  if (checked) next.add(key)
  else next.delete(key)
  emit('update:selectedKeys', [...next])
}

function handleSort(col) {
  if (!col.sortable) return
  const nextDir = props.sortKey === col.key && props.sortDir === 'asc' ? 'desc' : 'asc'
  statusMessage.value = `Sorted by ${col.label}, ${nextDir === 'asc' ? 'ascending' : 'descending'}`
  emit('sort', { key: col.key, dir: nextDir })
}

function ariaSortFor(col) {
  if (!col.sortable || props.sortKey !== col.key) return undefined
  return props.sortDir === 'asc' ? 'ascending' : 'descending'
}
</script>

<template>
  <div class="adm-table-container">
    <div class="adm-sr-only" role="status" aria-live="polite">{{ statusMessage }}</div>

    <div class="adm-table-wrap" tabindex="0" role="region" :aria-labelledby="captionId">
      <table class="adm-table">
        <caption :id="captionId" class="adm-sr-only">{{ caption }}</caption>
        <thead>
          <tr>
            <th v-if="selectable" scope="col" class="adm-th-check">
              <input
                type="checkbox"
                :checked="allSelected"
                aria-label="Select all rows"
                @change="toggleAll($event.target.checked)"
              />
            </th>
            <th
              v-for="col in columns"
              :key="col.key"
              scope="col"
              :aria-sort="ariaSortFor(col)"
              :style="col.width ? { width: col.width } : undefined"
              :class="[col.align === 'right' ? 'is-right' : '', col.sortable ? 'is-sortable' : '']"
            >
              <button
                v-if="col.sortable"
                type="button"
                class="adm-th-sort-btn"
                @click="handleSort(col)"
              >
                <span>{{ col.label }}</span>
                <ArrowUp
                  v-if="sortKey === col.key && sortDir === 'asc'"
                  :size="13"
                  class="adm-sort-icon is-active"
                  aria-hidden="true"
                />
                <ArrowDown
                  v-else-if="sortKey === col.key && sortDir === 'desc'"
                  :size="13"
                  class="adm-sort-icon is-active"
                  aria-hidden="true"
                />
                <ArrowUpDown v-else :size="13" class="adm-sort-icon" aria-hidden="true" />
              </button>
              <span v-else>{{ col.label }}</span>
            </th>
          </tr>
        </thead>

        <tbody v-if="loading">
          <tr v-for="n in 6" :key="`sk-${n}`" class="adm-tr-skeleton">
            <td v-if="selectable"><div class="adm-sk-box" style="width: 16px" /></td>
            <td v-for="col in columns" :key="col.key">
              <div class="adm-sk-box" />
            </td>
          </tr>
        </tbody>

        <tbody v-else-if="rows.length">
          <tr
            v-for="row in rows"
            :key="row[rowKey]"
            :class="{ 'is-clickable': clickableRows, 'is-selected': selectedKeys.includes(row[rowKey]) }"
            @click="clickableRows ? emit('row-click', row) : undefined"
          >
            <td v-if="selectable" class="adm-td-check" @click.stop>
              <input
                type="checkbox"
                :checked="selectedKeys.includes(row[rowKey])"
                :aria-label="`Select ${row[rowKey]}`"
                @change="toggleRow(row[rowKey], $event.target.checked)"
              />
            </td>
            <td
              v-for="col in columns"
              :key="col.key"
              :data-label="col.label"
              :class="[col.align === 'right' ? 'is-right' : '', col.mono ? 'adm-mono' : '']"
            >
              <slot :name="`cell-${col.key}`" :row="row" :value="row[col.key]">
                {{ row[col.key] ?? '—' }}
              </slot>
            </td>
          </tr>
        </tbody>
      </table>

      <div v-if="!loading && !rows.length" class="adm-table-empty">
        <slot name="empty">
          <p>No records match the current filters.</p>
        </slot>
      </div>
    </div>

    <div v-if="total > pageSize" class="adm-table-pager">
      <span class="adm-pager-info adm-num">
        Showing {{ (page - 1) * pageSize + 1 }}–{{ Math.min(page * pageSize, total) }} of {{ total }}
      </span>
      <div class="adm-pager-btns">
        <button
          type="button"
          class="adm-btn adm-btn--sm"
          :disabled="page <= 1"
          @click="emit('page-change', page - 1)"
        >
          Previous
        </button>
        <span class="adm-pager-page adm-num">Page {{ page }} of {{ totalPages }}</span>
        <button
          type="button"
          class="adm-btn adm-btn--sm"
          :disabled="page >= totalPages"
          @click="emit('page-change', page + 1)"
        >
          Next
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.adm-table-container {
  display: flex;
  flex-direction: column;
}

.adm-table-wrap {
  overflow: auto;
  max-inline-size: 100%;
  max-block-size: min(68vh, 720px);
  container-type: inline-size;
}

.adm-table {
  width: 100%;
  min-inline-size: 640px;
  border-collapse: separate;
  border-spacing: 0;
  text-align: left;
}

.adm-table thead {
  position: sticky;
  inset-block-start: 0;
  z-index: 2;
  background: var(--adm-surface-subtle);
}

.adm-table th {
  padding: 9px 12px;
  border-bottom: 1px solid var(--adm-border);
  color: var(--adm-ink-soft);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  white-space: nowrap;
}

.adm-table th:has(> button) {
  padding: 0;
}

.adm-th-sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  width: 100%;
  min-height: 36px;
  padding: 8px 12px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  cursor: pointer;
}

.adm-th-sort-btn:hover {
  color: var(--adm-ink);
}

.adm-sort-icon {
  opacity: 0.4;
  flex-shrink: 0;
}

.adm-sort-icon.is-active {
  opacity: 1;
  color: var(--erp-accent-2);
}

.adm-th-check,
.adm-td-check {
  width: 38px;
  text-align: center;
}

.adm-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--adm-border);
  font-size: 13.5px;
  vertical-align: middle;
}

.adm-table tbody tr:last-child td {
  border-bottom: 0;
}

.adm-table tbody tr.is-clickable {
  cursor: pointer;
}

.adm-table tbody tr:hover td {
  background: var(--adm-surface-subtle);
}

.adm-table tbody tr.is-selected td {
  background: var(--adm-accent-subtle);
}

.is-right {
  text-align: right;
}

.is-right .adm-th-sort-btn {
  justify-content: flex-end;
}

.adm-sk-box {
  height: 14px;
  border-radius: 4px;
  background: var(--erp-surface-2);
  animation: adm-pulse 1.2s ease-in-out infinite;
}

@keyframes adm-pulse {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 1; }
}

.adm-table-empty {
  padding: 32px 16px;
  text-align: center;
  color: var(--adm-ink-soft);
}

.adm-table-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-top: 1px solid var(--adm-border);
  font-size: 12.5px;
  color: var(--adm-ink-soft);
}

.adm-pager-btns {
  display: flex;
  align-items: center;
  gap: 8px;
}

@media (prefers-reduced-motion: reduce) {
  .adm-sk-box {
    animation: none;
  }
}
</style>
