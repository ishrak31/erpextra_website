<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowDown, ArrowUp, Code, Copy, FormInput, Image as ImageIcon, Plus, Trash2 } from 'lucide-vue-next'
import MediaPickerModal from '@/admin/components/MediaPickerModal.vue'
import {
  createEmptyTableRow,
  parseSelectOptions,
  randomRowId,
  safeJsonParse,
} from './blockSchema'

const props = defineProps({
  block: { type: Object, required: true },
  template: { type: Object, default: null },
  readonly: { type: Boolean, default: false },
})

const emit = defineEmits(['change'])

const mode = ref('form') // 'form' | 'json'
const jsonDraft = ref('')
const jsonError = ref('')
const showLayoutOptions = ref(false)

// Media picker state
const mediaOpen = ref(false)
const mediaTarget = ref(null) // { kind: 'root', field } | { kind: 'table', tableField, rowIdx, field } | { kind: 'bg' }

const hasSchema = computed(
  () => Boolean(props.template && ((props.template.root_fields?.length || 0) > 0 || (props.template.tables?.length || 0) > 0))
)

function ensureValues() {
  if (!props.block.values || typeof props.block.values !== 'object') {
    props.block.values = {}
  }
  return props.block.values
}

function getTableRows(tableField) {
  const vals = ensureValues()
  return Array.isArray(vals[tableField]) ? vals[tableField] : []
}

function setRootValue(field, val) {
  const vals = ensureValues()
  vals[field] = val
  emit('change')
}

function addTableRow(tableSpec) {
  const vals = ensureValues()
  if (!Array.isArray(vals[tableSpec.fieldname])) {
    vals[tableSpec.fieldname] = []
  }
  const rows = vals[tableSpec.fieldname]
  rows.push(createEmptyTableRow(tableSpec, rows.length + 1))
  emit('change')
}

function duplicateTableRow(tableField, idx) {
  const rows = getTableRows(tableField)
  const copy = { ...JSON.parse(JSON.stringify(rows[idx])), name: randomRowId() }
  rows.splice(idx + 1, 0, copy)
  rows.forEach((r, i) => { r.idx = i + 1 })
  emit('change')
}

function moveTableRow(tableField, idx, delta) {
  const rows = getTableRows(tableField)
  const next = idx + delta
  if (next < 0 || next >= rows.length) return
  const [item] = rows.splice(idx, 1)
  rows.splice(next, 0, item)
  rows.forEach((r, i) => { r.idx = i + 1 })
  emit('change')
}

function removeTableRow(tableField, idx) {
  const rows = getTableRows(tableField)
  rows.splice(idx, 1)
  rows.forEach((r, i) => { r.idx = i + 1 })
  emit('change')
}

function openMediaPicker(target) {
  mediaTarget.value = target
  mediaOpen.value = true
}

function handleMediaSelect(url) {
  const t = mediaTarget.value
  if (!t) return
  if (t.kind === 'bg') {
    props.block.background_image = url
    props.block.add_background_image = true
  } else if (t.kind === 'root') {
    setRootValue(t.field, url)
  } else if (t.kind === 'table') {
    const rows = getTableRows(t.tableField)
    if (rows[t.rowIdx]) {
      rows[t.rowIdx][t.field] = url
    }
  }
  emit('change')
}

function switchToJson() {
  jsonDraft.value = JSON.stringify(props.block.values || {}, null, 2)
  jsonError.value = ''
  mode.value = 'json'
}

function applyJson() {
  const parsed = safeJsonParse(jsonDraft.value)
  if (!parsed.ok) {
    jsonError.value = parsed.error
    return
  }
  jsonError.value = ''
  props.block.values = parsed.value
  mode.value = 'form'
  emit('change')
}

watch(
  () => props.template,
  () => {
    if (!hasSchema.value) switchToJson()
  },
  { immediate: true }
)
</script>

<template>
  <div class="adm-bfe">
    <div class="adm-bfe__toolbar">
      <div class="adm-bfe__modes" role="tablist">
        <button
          v-if="hasSchema"
          type="button"
          role="tab"
          class="adm-btn adm-btn--sm"
          :class="mode === 'form' ? 'adm-btn--primary' : ''"
          :aria-selected="mode === 'form'"
          @click="mode = 'form'"
        >
          <FormInput :size="13" aria-hidden="true" />
          <span>Form Fields</span>
        </button>
        <button
          type="button"
          role="tab"
          class="adm-btn adm-btn--sm"
          :class="mode === 'json' ? 'adm-btn--primary' : ''"
          :aria-selected="mode === 'json'"
          @click="switchToJson"
        >
          <Code :size="13" aria-hidden="true" />
          <span>JSON</span>
        </button>
      </div>

      <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" @click="showLayoutOptions = !showLayoutOptions">
        {{ showLayoutOptions ? 'Hide layout options' : 'Layout & CSS options' }}
      </button>
    </div>

    <!-- Form Mode -->
    <div v-if="mode === 'form' && hasSchema" class="adm-bfe__form">
      <div v-if="template.root_fields?.length" class="adm-bfe__grid">
        <div
          v-for="field in template.root_fields"
          :key="field.fieldname"
          class="adm-bfe__field"
          :class="{ 'is-full': ['Small Text', 'Markdown Editor'].includes(field.fieldtype) }"
        >
          <label class="adm-bfe__label">{{ field.label }}</label>

          <label v-if="field.fieldtype === 'Check'" class="adm-bfe__check">
            <input
              type="checkbox"
              :checked="Boolean(block.values?.[field.fieldname])"
              :disabled="readonly"
              @change="setRootValue(field.fieldname, $event.target.checked ? 1 : 0)"
            />
            <span>Enabled</span>
          </label>

          <select
            v-else-if="field.fieldtype === 'Select'"
            class="adm-select"
            :value="block.values?.[field.fieldname] ?? ''"
            :disabled="readonly"
            @change="setRootValue(field.fieldname, $event.target.value)"
          >
            <option value="">—</option>
            <option v-for="opt in parseSelectOptions(field.options)" :key="opt" :value="opt">{{ opt }}</option>
          </select>

          <input
            v-else-if="field.fieldtype === 'Int'"
            type="number"
            class="adm-input adm-num"
            :value="block.values?.[field.fieldname] ?? ''"
            :disabled="readonly"
            @input="setRootValue(field.fieldname, $event.target.value === '' ? '' : Number($event.target.value))"
          />

          <textarea
            v-else-if="field.fieldtype === 'Small Text' || field.fieldtype === 'Markdown Editor'"
            rows="3"
            class="adm-textarea"
            :class="{ 'adm-mono': field.fieldtype === 'Markdown Editor' }"
            :value="block.values?.[field.fieldname] ?? ''"
            :disabled="readonly"
            @input="setRootValue(field.fieldname, $event.target.value)"
          />

          <div v-else-if="field.fieldtype === 'Attach Image'" class="adm-bfe__img-row">
            <img
              v-if="block.values?.[field.fieldname]"
              :src="block.values[field.fieldname]"
              alt=""
              class="adm-bfe__thumb"
            />
            <input
              type="text"
              class="adm-input adm-mono"
              :value="block.values?.[field.fieldname] ?? ''"
              placeholder="/files/image.png"
              :disabled="readonly"
              @input="setRootValue(field.fieldname, $event.target.value)"
            />
            <button
              v-if="!readonly"
              type="button"
              class="adm-btn adm-btn--sm"
              @click="openMediaPicker({ kind: 'root', field: field.fieldname })"
            >
              <ImageIcon :size="13" aria-hidden="true" />
              <span>Pick</span>
            </button>
          </div>

          <input
            v-else
            type="text"
            class="adm-input"
            :value="block.values?.[field.fieldname] ?? ''"
            :disabled="readonly"
            @input="setRootValue(field.fieldname, $event.target.value)"
          />
        </div>
      </div>

      <!-- Table Break repeaters -->
      <div v-for="table in template.tables || []" :key="table.fieldname" class="adm-bfe__table">
        <div class="adm-bfe__table-head">
          <div>
            <strong>{{ table.label }}</strong>
            <span class="adm-badge adm-num" style="margin-left: 6px">{{ getTableRows(table.fieldname).length }}</span>
          </div>
          <button v-if="!readonly" type="button" class="adm-btn adm-btn--sm" @click="addTableRow(table)">
            <Plus :size="13" aria-hidden="true" />
            <span>Add Item</span>
          </button>
        </div>

        <p v-if="!getTableRows(table.fieldname).length" class="adm-bfe__empty">
          No items yet. Click "Add Item" to add a row to {{ table.label }}.
        </p>

        <div v-for="(row, rIdx) in getTableRows(table.fieldname)" :key="row.name || rIdx" class="adm-bfe__row">
          <div class="adm-bfe__row-head">
            <span class="adm-badge adm-num">#{{ rIdx + 1 }}</span>
            <div v-if="!readonly" class="adm-actions">
              <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" :disabled="rIdx === 0" aria-label="Move item up" @click="moveTableRow(table.fieldname, rIdx, -1)">
                <ArrowUp :size="13" />
              </button>
              <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" :disabled="rIdx === getTableRows(table.fieldname).length - 1" aria-label="Move item down" @click="moveTableRow(table.fieldname, rIdx, 1)">
                <ArrowDown :size="13" />
              </button>
              <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" aria-label="Duplicate item" @click="duplicateTableRow(table.fieldname, rIdx)">
                <Copy :size="13" />
              </button>
              <button type="button" class="adm-btn adm-btn--sm adm-btn--danger-ghost" aria-label="Delete item" @click="removeTableRow(table.fieldname, rIdx)">
                <Trash2 :size="13" />
              </button>
            </div>
          </div>

          <div class="adm-bfe__grid">
            <div
              v-for="col in table.fields"
              :key="col.fieldname"
              class="adm-bfe__field"
              :class="{ 'is-full': ['Small Text', 'Markdown Editor'].includes(col.fieldtype) }"
            >
              <label class="adm-bfe__label">{{ col.label }}</label>

              <select
                v-if="col.fieldtype === 'Select'"
                v-model="row[col.fieldname]"
                class="adm-select"
                :disabled="readonly"
                @change="emit('change')"
              >
                <option value="">—</option>
                <option v-for="opt in parseSelectOptions(col.options)" :key="opt" :value="opt">{{ opt }}</option>
              </select>

              <input
                v-else-if="col.fieldtype === 'Int'"
                v-model.number="row[col.fieldname]"
                type="number"
                class="adm-input adm-num"
                :disabled="readonly"
                @input="emit('change')"
              />

              <textarea
                v-else-if="col.fieldtype === 'Small Text' || col.fieldtype === 'Markdown Editor'"
                v-model="row[col.fieldname]"
                rows="2"
                class="adm-textarea"
                :disabled="readonly"
                @input="emit('change')"
              />

              <div v-else-if="col.fieldtype === 'Attach Image'" class="adm-bfe__img-row">
                <img v-if="row[col.fieldname]" :src="row[col.fieldname]" alt="" class="adm-bfe__thumb" />
                <input
                  v-model="row[col.fieldname]"
                  type="text"
                  class="adm-input adm-mono"
                  placeholder="/files/icon.png"
                  :disabled="readonly"
                  @input="emit('change')"
                />
                <button
                  v-if="!readonly"
                  type="button"
                  class="adm-btn adm-btn--sm"
                  @click="openMediaPicker({ kind: 'table', tableField: table.fieldname, rowIdx: rIdx, field: col.fieldname })"
                >
                  <ImageIcon :size="13" aria-hidden="true" />
                </button>
              </div>

              <input
                v-else
                v-model="row[col.fieldname]"
                type="text"
                class="adm-input"
                :disabled="readonly"
                @input="emit('change')"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- JSON Mode -->
    <div v-else class="adm-bfe__json">
      <textarea
        v-model="jsonDraft"
        rows="12"
        class="adm-textarea adm-mono"
        :disabled="readonly"
        aria-label="Block JSON values"
      />
      <p v-if="jsonError" class="adm-bfe__err" role="alert">Error: {{ jsonError }}</p>
      <div v-if="!readonly" class="adm-actions" style="margin-top: 8px">
        <button type="button" class="adm-btn adm-btn--primary adm-btn--sm" @click="applyJson">
          Apply JSON
        </button>
      </div>
    </div>

    <!-- Layout & Style options -->
    <div v-if="showLayoutOptions" class="adm-bfe__layout">
      <div class="adm-bfe__grid">
        <div class="adm-bfe__field">
          <label class="adm-bfe__label">Section HTML ID</label>
          <input v-model="block.section_id" type="text" class="adm-input adm-mono" :disabled="readonly" @input="emit('change')" />
        </div>
        <div class="adm-bfe__field">
          <label class="adm-bfe__label">Extra CSS Class</label>
          <input v-model="block.css_class" type="text" class="adm-input adm-mono" :disabled="readonly" @input="emit('change')" />
        </div>
        <div class="adm-bfe__field is-full">
          <label class="adm-bfe__label">Background Image</label>
          <div class="adm-bfe__img-row">
            <input v-model="block.background_image" type="text" class="adm-input adm-mono" :disabled="readonly" @input="emit('change')" />
            <button v-if="!readonly" type="button" class="adm-btn adm-btn--sm" @click="openMediaPicker({ kind: 'bg' })">
              <ImageIcon :size="13" aria-hidden="true" />
              <span>Pick</span>
            </button>
          </div>
        </div>
      </div>
      <div class="adm-bfe__toggles">
        <label><input v-model="block.add_container" type="checkbox" :disabled="readonly" @change="emit('change')" /> Container</label>
        <label><input v-model="block.add_top_padding" type="checkbox" :disabled="readonly" @change="emit('change')" /> Top padding</label>
        <label><input v-model="block.add_bottom_padding" type="checkbox" :disabled="readonly" @change="emit('change')" /> Bottom padding</label>
        <label><input v-model="block.add_border_at_top" type="checkbox" :disabled="readonly" @change="emit('change')" /> Top border</label>
        <label><input v-model="block.add_border_at_bottom" type="checkbox" :disabled="readonly" @change="emit('change')" /> Bottom border</label>
        <label><input v-model="block.add_shade" type="checkbox" :disabled="readonly" @change="emit('change')" /> Shaded bg</label>
      </div>
    </div>

    <MediaPickerModal :open="mediaOpen" @close="mediaOpen = false" @select="handleMediaSelect" />
  </div>
</template>

<style scoped>
.adm-bfe { display: flex; flex-direction: column; gap: 14px; }
.adm-bfe__toolbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.adm-bfe__modes { display: flex; gap: 6px; }
.adm-bfe__form { display: flex; flex-direction: column; gap: 14px; }
.adm-bfe__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px 12px; }
.adm-bfe__field { display: flex; flex-direction: column; gap: 4px; }
.adm-bfe__field.is-full { grid-column: 1 / -1; }
.adm-bfe__label { font-size: 12px; font-weight: 600; color: var(--adm-ink-soft); }
.adm-bfe__check { display: inline-flex; align-items: center; gap: 7px; min-height: 34px; font-size: 13px; }
.adm-bfe__img-row { display: flex; align-items: center; gap: 6px; }
.adm-bfe__thumb { width: 34px; height: 34px; object-fit: cover; border-radius: 4px; border: 1px solid var(--adm-border); flex-shrink: 0; }

.adm-bfe__table {
  display: flex; flex-direction: column; gap: 10px;
  padding: 12px; border: 1px solid var(--adm-border); border-radius: var(--adm-radius); background: var(--adm-surface);
}
.adm-bfe__table-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.adm-bfe__empty { margin: 0; font-size: 12.5px; color: var(--adm-ink-faint); }
.adm-bfe__row {
  display: flex; flex-direction: column; gap: 8px;
  padding: 10px 12px; border: 1px solid var(--adm-border); border-radius: var(--adm-radius); background: var(--adm-surface-subtle);
}
.adm-bfe__row-head { display: flex; align-items: center; justify-content: space-between; }

.adm-bfe__layout {
  display: flex; flex-direction: column; gap: 10px;
  padding: 12px; border-top: 1px solid var(--adm-border); background: var(--adm-surface-subtle); border-radius: var(--adm-radius);
}
.adm-bfe__toggles { display: flex; flex-wrap: wrap; gap: 12px; font-size: 12.5px; }
.adm-bfe__toggles label { display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
.adm-bfe__err { margin: 6px 0 0; font-size: 12.5px; color: var(--erp-error); }
</style>
