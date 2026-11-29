<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { RotateCcw, Search, X } from 'lucide-vue-next'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: {
    type: String,
    default: 'Search by sector or everyday term (e.g. garments, chemist, distributor, hospital)...',
  },
  quickTerms: {
    type: Array,
    default: () => ['garments', 'distributor', 'chemist', 'supermarket', 'contractor', 'hospital'],
  },
  resultCount: { type: Number, default: 0 },
  totalCount: { type: Number, default: 0 },
  groupCount: { type: Number, default: 0 },
  hasActiveFilters: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'reset', 'submit-first'])

const inputRef = ref(null)
const isFocused = ref(false)

function onInput(event) {
  emit('update:modelValue', event.target.value)
}

function clearQuery() {
  emit('update:modelValue', '')
  inputRef.value?.focus()
}

function toggleTerm(term) {
  const current = props.modelValue.trim().toLowerCase()
  const next = current === term.toLowerCase() ? '' : term
  emit('update:modelValue', next)
  inputRef.value?.focus()
}

function onInputKeydown(event) {
  if (event.key === 'Escape' && props.modelValue) {
    event.preventDefault()
    event.stopPropagation()
    clearQuery()
    return
  }
  if (event.key === 'Enter' && props.modelValue.trim() && props.resultCount > 0) {
    event.preventDefault()
    emit('submit-first')
  }
}

function isEditableElement(target) {
  if (!target || !(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  )
}

function onGlobalKeydown(event) {
  if (
    event.key === '/' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !isEditableElement(event.target)
  ) {
    event.preventDefault()
    inputRef.value?.focus()
    inputRef.value?.select()
  }
}

function focusInput() {
  inputRef.value?.focus()
}

onMounted(() => {
  window.addEventListener('keydown', onGlobalKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onGlobalKeydown)
})

defineExpose({ focusInput })
</script>

<template>
  <div class="erp-ind-finder" role="search" aria-label="Find your industry">
    <div class="erp-ind-finder-bar" :class="{ 'is-focused': isFocused }">
      <Search :size="18" class="erp-ind-finder-icon" aria-hidden="true" />

      <input
        id="erpIndustrySearchInput"
        ref="inputRef"
        type="search"
        :value="modelValue"
        :placeholder="placeholder"
        autocomplete="off"
        spellcheck="false"
        aria-label="Search industries by name or business keyword"
        class="erp-ind-finder-input"
        @input="onInput"
        @focus="isFocused = true"
        @blur="isFocused = false"
        @keydown="onInputKeydown"
      />

      <button
        v-if="modelValue"
        type="button"
        class="erp-ind-finder-clear"
        aria-label="Clear search query"
        @click="clearQuery"
      >
        <X :size="15" aria-hidden="true" />
      </button>

      <kbd
        v-else-if="!isFocused"
        class="erp-ind-finder-kbd erp-mono"
        title="Press / to search"
        aria-hidden="true"
      >
        /
      </kbd>
    </div>

    <div class="erp-ind-finder-meta">
      <div v-if="quickTerms.length" class="erp-ind-finder-terms">
        <span class="erp-ind-finder-terms-label">Try:</span>
        <button
          v-for="term in quickTerms"
          :key="term"
          type="button"
          class="erp-ind-finder-chip"
          :class="{ 'is-active': modelValue.trim().toLowerCase() === term.toLowerCase() }"
          @click="toggleTerm(term)"
        >
          {{ term }}
        </button>
      </div>

      <div class="erp-ind-finder-status" aria-live="polite">
        <span class="erp-ind-finder-count">
          <template v-if="modelValue.trim()">
            <strong class="erp-mono">{{ resultCount }}</strong>
            {{ resultCount === 1 ? 'sector matches' : 'sectors match' }}
            “{{ modelValue.trim() }}”
          </template>
          <template v-else-if="hasActiveFilters">
            Showing <strong class="erp-mono">{{ resultCount }}</strong> of
            <span class="erp-mono">{{ totalCount }}</span> industries
          </template>
          <template v-else>
            <strong class="erp-mono">{{ totalCount }}</strong> industries across
            <strong class="erp-mono">{{ groupCount }}</strong> sectors
          </template>
        </span>

        <button
          v-if="hasActiveFilters"
          type="button"
          class="erp-ind-finder-reset"
          @click="$emit('reset')"
        >
          <RotateCcw :size="13" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.erp-ind-finder {
  display: grid;
  gap: var(--space-3);
}

.erp-ind-finder-bar {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 52px;
  padding: 0 var(--space-4);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    box-shadow var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-finder-bar.is-focused {
  border-color: var(--erp-accent-2);
  box-shadow: 0 0 0 3px var(--erp-input-focus-ring);
}

.erp-ind-finder-icon {
  flex-shrink: 0;
  color: var(--erp-text-faint);
}

.erp-ind-finder-bar.is-focused .erp-ind-finder-icon {
  color: var(--erp-accent-2);
}

.erp-ind-finder-input {
  flex: 1;
  min-width: 0;
  height: 50px;
  border: 0;
  background: transparent;
  color: var(--erp-text);
  font-size: var(--text-base);
  outline: none;
}

.erp-ind-finder-input::placeholder {
  color: var(--erp-text-faint);
}

.erp-ind-finder-input::-webkit-search-cancel-button {
  display: none;
}

.erp-ind-finder-clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  cursor: pointer;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-finder-clear:hover {
  background: var(--erp-surface-2);
  color: var(--erp-text);
}

.erp-ind-finder-kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  padding: 0 var(--space-2);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  line-height: 1;
  user-select: none;
}

.erp-ind-finder-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3) var(--space-6);
}

.erp-ind-finder-terms {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.erp-ind-finder-terms-label {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-weight: 500;
}

.erp-ind-finder-chip {
  padding: 3px var(--space-2);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-family: var(--erp-font-mono);
  font-size: var(--text-xs);
  cursor: pointer;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-finder-chip:hover {
  border-color: var(--erp-border-2);
  color: var(--erp-text);
}

.erp-ind-finder-chip.is-active {
  border-color: var(--erp-accent-2);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-weight: 600;
}

.erp-ind-finder-status {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  margin-left: auto;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
}

.erp-ind-finder-count strong {
  color: var(--erp-text);
  font-weight: 600;
}

.erp-ind-finder-reset {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: 3px var(--space-2);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
  transition: border-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-finder-reset:hover {
  border-color: var(--erp-accent-2);
  color: var(--erp-accent-2);
}

@media (max-width: 680px) {
  .erp-ind-finder-kbd {
    display: none;
  }

  .erp-ind-finder-status {
    margin-left: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-ind-finder-bar,
  .erp-ind-finder-clear,
  .erp-ind-finder-chip,
  .erp-ind-finder-reset {
    transition: none;
  }
}
</style>
