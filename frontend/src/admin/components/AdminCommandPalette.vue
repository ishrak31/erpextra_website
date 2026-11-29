<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Search, CornerDownLeft } from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'

const props = defineProps({
  open: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])
const router = useRouter()
const dialogRef = ref(null)
const inputRef = ref(null)
const query = ref('')
const results = ref([])
const loading = ref(false)
const activeIndex = ref(0)
let timer = null

function close() {
  emit('close')
}

async function runSearch(val) {
  const q = val.trim()
  if (q.length < 2) {
    results.value = []
    loading.value = false
    return
  }
  loading.value = true
  try {
    const res = await adminApi.globalSearch(q)
    results.value = res?.results || []
    activeIndex.value = 0
  } catch (_) {
    results.value = []
  } finally {
    loading.value = false
  }
}

watch(query, (val) => {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => runSearch(val), 180)
})

function selectResult(item) {
  close()
  router.push(item.to)
}

function handleKeydown(event) {
  if (!results.value.length) return
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    activeIndex.value = (activeIndex.value + 1) % results.value.length
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    activeIndex.value = (activeIndex.value - 1 + results.value.length) % results.value.length
  } else if (event.key === 'Enter') {
    event.preventDefault()
    const item = results.value[activeIndex.value]
    if (item) selectResult(item)
  }
}

function syncOpen(next) {
  const el = dialogRef.value
  if (!el) return
  if (next && !el.open) {
    query.value = ''
    results.value = []
    el.showModal()
    nextTick(() => inputRef.value?.focus())
  } else if (!next && el.open) {
    el.close()
  }
}

function handleBackdrop(event) {
  if (!dialogRef.value) return
  const r = dialogRef.value.getBoundingClientRect()
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) {
    close()
  }
}

watch(() => props.open, syncOpen)
onMounted(() => syncOpen(props.open))
onBeforeUnmount(() => {
  window.clearTimeout(timer)
  if (dialogRef.value?.open) dialogRef.value.close()
})
</script>

<template>
  <dialog
    ref="dialogRef"
    class="adm-dialog adm-cmdk"
    aria-label="Global admin search"
    closedby="any"
    @cancel.prevent="close"
    @click="handleBackdrop"
  >
    <div class="adm-cmdk__box" @keydown="handleKeydown">
      <div class="adm-cmdk__input-row">
        <Search :size="16" class="adm-cmdk__icon" aria-hidden="true" />
        <label class="adm-sr-only" for="adm-cmdk-input">Search pages, industries, modules, leads, media</label>
        <input
          id="adm-cmdk-input"
          ref="inputRef"
          v-model="query"
          type="search"
          autocomplete="off"
          placeholder="Search pages, industries, modules, leads, media…"
          class="adm-cmdk__input"
        />
        <kbd class="adm-kbd">Esc</kbd>
      </div>

      <div class="adm-cmdk__results">
        <p v-if="loading" class="adm-cmdk__status">Searching…</p>
        <p v-else-if="query.trim().length < 2" class="adm-cmdk__status">
          Type at least 2 characters to jump across the site.
        </p>
        <p v-else-if="!results.length" class="adm-cmdk__status">No matches found for "{{ query }}".</p>
        <ul v-else class="adm-cmdk__list" role="listbox">
          <li v-for="(item, idx) in results" :key="`${item.category}-${item.to}-${idx}`" role="option" :aria-selected="idx === activeIndex">
            <button
              type="button"
              class="adm-cmdk__item"
              :class="{ 'is-active': idx === activeIndex }"
              @mouseenter="activeIndex = idx"
              @click="selectResult(item)"
            >
              <div class="adm-cmdk__meta">
                <span class="adm-badge">{{ item.category }}</span>
                <span class="adm-cmdk__title">{{ item.title }}</span>
                <span class="adm-cmdk__sub adm-mono">{{ item.subtitle }}</span>
              </div>
              <CornerDownLeft v-if="idx === activeIndex" :size="14" aria-hidden="true" />
            </button>
          </li>
        </ul>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.adm-cmdk {
  margin-top: min(14vh, 110px);
  width: min(600px, calc(100vw - 24px));
  padding: 0;
  border: 1px solid var(--adm-border-strong);
  border-radius: var(--adm-radius-lg);
  background: var(--adm-surface);
  color: var(--adm-ink);
  box-shadow: var(--erp-shadow-md);
}

.adm-cmdk[open] {
  display: block;
}

.adm-cmdk__input-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--adm-border);
}

.adm-cmdk__icon {
  color: var(--adm-ink-faint);
  flex-shrink: 0;
}

.adm-cmdk__input {
  flex: 1;
  border: 0;
  background: transparent;
  color: var(--adm-ink);
  font-size: 14.5px;
  outline: none;
}

.adm-kbd {
  padding: 2px 6px;
  border: 1px solid var(--adm-border-strong);
  border-radius: 4px;
  background: var(--adm-surface-subtle);
  color: var(--adm-ink-soft);
  font-family: var(--erp-font-mono);
  font-size: 11px;
}

.adm-cmdk__results {
  max-height: 360px;
  overflow-y: auto;
  padding: 6px;
}

.adm-cmdk__status {
  margin: 0;
  padding: 18px 12px;
  text-align: center;
  font-size: 13px;
  color: var(--adm-ink-soft);
}

.adm-cmdk__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.adm-cmdk__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: var(--adm-radius);
  background: transparent;
  color: var(--adm-ink);
  text-align: left;
  cursor: pointer;
}

.adm-cmdk__item.is-active {
  background: var(--adm-accent-subtle);
}

.adm-cmdk__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.adm-cmdk__title {
  font-size: 13.5px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.adm-cmdk__sub {
  font-size: 12px;
  color: var(--adm-ink-faint);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
