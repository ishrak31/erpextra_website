<script setup>
import { nextTick, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { AlertCircle, ArrowRight, ChevronDown, RotateCw } from 'lucide-vue-next'
import UiButton from '@/components/ui/UiButton.vue'
import { useIndustryCatalog } from '@/composables/useIndustryCatalog'

const props = defineProps({
  variant: {
    type: String,
    default: 'desktop',
    validator: (v) => ['desktop', 'mobile'].includes(v),
  },
})

const emit = defineEmits(['navigate', 'close-escape'])

const { groups, total, loading, error, ensureCatalog, industryHref } = useIndustryCatalog()

const rootRef = ref(null)
const browseRef = ref(null)
const openMobileGroup = ref('')

const SKELETON_GROUPS = 8
const SKELETON_ITEMS = 6

onMounted(() => {
  ensureCatalog()
    .then((cat) => {
      if (props.variant === 'mobile' && !openMobileGroup.value && cat?.groups?.length) {
        openMobileGroup.value = cat.groups[0].slug
      }
    })
    .catch(() => {
      /* handled via reactive error state */
    })
})

function retryLoad() {
  ensureCatalog({ force: true }).catch(() => {})
}

function toggleMobileGroup(slug) {
  openMobileGroup.value = openMobileGroup.value === slug ? '' : slug
}

function onNavigate() {
  emit('navigate')
}

function getColumnLinks() {
  if (!rootRef.value) return []
  const cols = Array.from(rootRef.value.querySelectorAll('[data-ind-col]'))
  return cols.map((col) => Array.from(col.querySelectorAll('a[data-ind-link]')))
}

function getBrowseEl() {
  return browseRef.value?.$el || browseRef.value || null
}

async function focusFirstItem() {
  await nextTick()
  const cols = getColumnLinks()
  const first = cols[0]?.[0] || getBrowseEl()
  if (first && typeof first.focus === 'function') {
    first.focus()
  }
}

function onDesktopKeydown(event) {
  if (props.variant !== 'desktop') return

  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    emit('close-escape')
    return
  }

  const navKeys = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End']
  if (!navKeys.includes(event.key)) return

  const cols = getColumnLinks()
  const browseEl = getBrowseEl()
  if (!cols.length) return

  const active = document.activeElement
  const isOnBrowse = browseEl && active === browseEl

  let colIdx = -1
  let rowIdx = -1
  for (let c = 0; c < cols.length; c += 1) {
    const r = cols[c].indexOf(active)
    if (r !== -1) {
      colIdx = c
      rowIdx = r
      break
    }
  }

  if (!isOnBrowse && colIdx === -1) return

  event.preventDefault()

  if (event.key === 'Home') {
    cols[0]?.[0]?.focus()
    return
  }

  if (event.key === 'End') {
    if (browseEl) {
      browseEl.focus()
    } else {
      const lastCol = cols[cols.length - 1]
      lastCol?.[lastCol.length - 1]?.focus()
    }
    return
  }

  if (isOnBrowse) {
    if (event.key === 'ArrowUp') {
      const targetCol = cols[Math.min(4, cols.length - 1)]
      targetCol?.[targetCol.length - 1]?.focus()
    } else if (event.key === 'ArrowDown') {
      cols[0]?.[0]?.focus()
    }
    return
  }

  const COLS_PER_ROW = 4

  if (event.key === 'ArrowDown') {
    const col = cols[colIdx]
    if (rowIdx + 1 < col.length) {
      col[rowIdx + 1].focus()
    } else if (colIdx + COLS_PER_ROW < cols.length) {
      cols[colIdx + COLS_PER_ROW]?.[0]?.focus()
    } else if (browseEl) {
      browseEl.focus()
    }
    return
  }

  if (event.key === 'ArrowUp') {
    if (rowIdx - 1 >= 0) {
      cols[colIdx][rowIdx - 1].focus()
    } else if (colIdx - COLS_PER_ROW >= 0) {
      const upper = cols[colIdx - COLS_PER_ROW]
      upper?.[upper.length - 1]?.focus()
    }
    return
  }

  if (event.key === 'ArrowRight') {
    const rowStart = Math.floor(colIdx / COLS_PER_ROW) * COLS_PER_ROW
    const rowEnd = Math.min(rowStart + COLS_PER_ROW - 1, cols.length - 1)
    const nextColIdx = colIdx < rowEnd ? colIdx + 1 : rowStart
    const targetCol = cols[nextColIdx]
    targetCol?.[Math.min(rowIdx, targetCol.length - 1)]?.focus()
    return
  }

  if (event.key === 'ArrowLeft') {
    const rowStart = Math.floor(colIdx / COLS_PER_ROW) * COLS_PER_ROW
    const rowEnd = Math.min(rowStart + COLS_PER_ROW - 1, cols.length - 1)
    const prevColIdx = colIdx > rowStart ? colIdx - 1 : rowEnd
    const targetCol = cols[prevColIdx]
    targetCol?.[Math.min(rowIdx, targetCol.length - 1)]?.focus()
  }
}

defineExpose({ focusFirstItem })
</script>

<template>
  <!-- Desktop 4x2 Mega Menu -->
  <div
    v-if="variant === 'desktop'"
    ref="rootRef"
    class="erp-ind-mega"
    @keydown="onDesktopKeydown"
  >
    <!-- Loading Skeleton (4x2 Grid) -->
    <div
      v-if="loading && !groups.length"
      class="erp-ind-mega-grid"
      aria-live="polite"
      aria-label="Loading industries"
    >
      <div v-for="g in SKELETON_GROUPS" :key="`sk-${g}`" class="erp-ind-mega-col">
        <span class="erp-ind-sk erp-ind-sk--head"></span>
        <div class="erp-ind-sk-rule"></div>
        <div class="erp-ind-sk-list">
          <span
            v-for="i in SKELETON_ITEMS"
            :key="`sk-${g}-${i}`"
            class="erp-ind-sk erp-ind-sk--row"
          ></span>
        </div>
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error && !groups.length" class="erp-ind-mega-status" role="alert">
      <div class="erp-ind-mega-status-copy">
        <AlertCircle :size="18" aria-hidden="true" />
        <span>{{ error }}</span>
      </div>
      <UiButton variant="secondary" size="sm" @click="retryLoad">
        <RotateCw :size="14" aria-hidden="true" />
        <span>Retry</span>
      </UiButton>
    </div>

    <!-- Empty Fallback -->
    <div v-else-if="!groups.length" class="erp-ind-mega-status" role="status">
      <span>Industry directory is being updated.</span>
      <UiButton variant="secondary" size="sm" to="/request-a-demo" @click="onNavigate">
        <span>Talk to a consultant</span>
      </UiButton>
    </div>

    <!-- 8-Group (4x2) Directory Grid -->
    <div v-else class="erp-ind-mega-grid">
      <div
        v-for="group in groups"
        :key="group.slug"
        data-ind-col
        class="erp-ind-mega-col"
        :style="{ '--ind-group-tone': `var(--ind-tone-${group.tone})` }"
      >
        <RouterLink
          :to="{ path: '/industries', query: { group: group.slug } }"
          data-ind-link
          class="erp-ind-mega-heading"
          @click="onNavigate"
        >
          <span>{{ group.title }}</span>
        </RouterLink>

        <ul class="erp-ind-mega-list">
          <li v-for="ind in group.industries" :key="ind.slug">
            <RouterLink
              :to="industryHref(ind)"
              data-ind-link
              class="erp-ind-mega-link"
              @click="onNavigate"
            >
              <span class="erp-ind-mega-link-label">
                <span>{{ ind.title }}</span>
                <span
                  v-if="ind.has_page"
                  class="erp-ind-mega-dot"
                  title="Full industry blueprint"
                  aria-hidden="true"
                ></span>
              </span>
              <ArrowRight :size="13" class="erp-ind-mega-link-arr" aria-hidden="true" />
            </RouterLink>
          </li>
        </ul>
      </div>
    </div>

    <!-- Bottom Full-Width Browse Bar -->
    <div class="erp-ind-mega-footer">
      <RouterLink
        ref="browseRef"
        to="/industries"
        class="erp-ind-mega-browse"
        @click="onNavigate"
      >
        <span>Browse all Industries</span>
        <span v-if="total" class="erp-ind-mega-count erp-mono">{{ total }}</span>
        <ArrowRight :size="15" class="erp-ind-mega-browse-arr" aria-hidden="true" />
      </RouterLink>
    </div>
  </div>

  <!-- Mobile Accordion -->
  <div v-else class="erp-ind-mob">
    <div v-if="loading && !groups.length" class="erp-ind-mob-status" aria-live="polite">
      Loading industries...
    </div>

    <div v-else-if="error && !groups.length" class="erp-ind-mob-status erp-ind-mob-status--err" role="alert">
      <span>{{ error }}</span>
      <button type="button" class="erp-ind-mob-retry" @click="retryLoad">Retry</button>
    </div>

    <div v-else class="erp-ind-mob-groups">
      <div
        v-for="group in groups"
        :key="`mob-${group.slug}`"
        class="erp-ind-mob-group"
        :style="{ '--ind-group-tone': `var(--ind-tone-${group.tone})` }"
      >
        <button
          type="button"
          class="erp-ind-mob-trigger"
          :aria-expanded="openMobileGroup === group.slug ? 'true' : 'false'"
          :aria-controls="`erp-ind-mob-panel-${group.slug}`"
          @click="toggleMobileGroup(group.slug)"
        >
          <span class="erp-ind-mob-title">{{ group.title }}</span>
          <span class="erp-ind-mob-meta">
            <span class="erp-mono">{{ group.industries.length }}</span>
            <ChevronDown
              :size="15"
              class="erp-ind-mob-chevron"
              :class="{ 'is-open': openMobileGroup === group.slug }"
              aria-hidden="true"
            />
          </span>
        </button>

        <ul
          v-show="openMobileGroup === group.slug"
          :id="`erp-ind-mob-panel-${group.slug}`"
          class="erp-ind-mob-list"
        >
          <li v-for="ind in group.industries" :key="`mob-ind-${ind.slug}`">
            <RouterLink
              :to="industryHref(ind)"
              class="erp-ind-mob-link"
              @click="onNavigate"
            >
              <span>{{ ind.title }}</span>
              <span
                v-if="ind.has_page"
                class="erp-ind-mega-dot"
                aria-hidden="true"
              ></span>
            </RouterLink>
          </li>
        </ul>
      </div>

      <RouterLink
        to="/industries"
        class="erp-ind-mob-browse"
        @click="onNavigate"
      >
        <span>Browse all Industries</span>
        <ArrowRight :size="15" aria-hidden="true" />
      </RouterLink>
    </div>
  </div>
</template>

<style scoped>
.erp-ind-mega {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: calc(100dvh - 84px);
  overflow-y: auto;
  border-radius: inherit;
  background: var(--erp-surface);
}

.erp-ind-mega-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  column-gap: var(--space-10);
  row-gap: var(--space-8);
  padding: var(--space-8) var(--space-10);
}

.erp-ind-mega-col {
  min-width: 0;
}

.erp-ind-mega-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: var(--space-2);
  margin-bottom: var(--space-3);
  border-bottom: 1px solid var(--erp-border);
  border-bottom-color: color-mix(in srgb, var(--ind-group-tone) 28%, var(--erp-border));
  color: var(--ind-group-tone);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  text-decoration: none;
  line-height: 1.3;
  transition: opacity var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-mega-heading:hover {
  opacity: 0.82;
}

.erp-ind-mega-list {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.erp-ind-mega-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: 5px var(--space-2);
  margin: 0 calc(var(--space-2) * -1);
  border-radius: var(--erp-radius-sm);
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  font-weight: 400;
  line-height: 1.4;
  text-decoration: none;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-mega-link:hover,
.erp-ind-mega-link:focus-visible {
  color: var(--erp-text);
  background: var(--erp-bg-alt);
}

.erp-ind-mega-link-label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.erp-ind-mega-dot {
  width: 5px;
  height: 5px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--erp-accent-2);
}

.erp-ind-mega-link-arr {
  flex-shrink: 0;
  color: var(--erp-accent-2);
  opacity: 0;
  transform: translateX(-3px);
  transition:
    opacity var(--erp-dur-fast) var(--erp-ease-out),
    transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-mega-link:hover .erp-ind-mega-link-arr,
.erp-ind-mega-link:focus-visible .erp-ind-mega-link-arr {
  opacity: 1;
  transform: translateX(0);
}

.erp-ind-mega-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-3) var(--space-8);
  border-top: 1px solid var(--erp-border);
  background: var(--erp-bg-alt);
}

.erp-ind-mega-browse {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 36px;
  padding: var(--space-1) var(--space-4);
  border-radius: var(--erp-radius-sm);
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
  text-decoration: none;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-mega-browse:hover,
.erp-ind-mega-browse:focus-visible {
  color: var(--erp-accent-2);
  background: var(--erp-surface);
}

.erp-ind-mega-count {
  padding: 1px 6px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-pill);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
}

.erp-ind-mega-browse-arr {
  transition: transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-mega-browse:hover .erp-ind-mega-browse-arr {
  transform: translateX(3px);
}

/* Status & Skeletons */
.erp-ind-mega-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-8) var(--space-10);
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
}

.erp-ind-mega-status-copy {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  color: var(--erp-error);
}

.erp-ind-sk {
  display: block;
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface-2);
  animation: erp-ind-pulse 1.5s ease-in-out infinite;
}

.erp-ind-sk--head {
  width: 58%;
  height: 12px;
  margin-bottom: var(--space-2);
}

.erp-ind-sk-rule {
  height: 1px;
  margin-bottom: var(--space-3);
  background: var(--erp-border);
}

.erp-ind-sk-list {
  display: grid;
  gap: var(--space-2);
}

.erp-ind-sk--row {
  width: 78%;
  height: 14px;
}

.erp-ind-sk--row:nth-child(even) {
  width: 64%;
}

@keyframes erp-ind-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
}

/* Mobile Accordion */
.erp-ind-mob {
  margin: var(--space-1) 0 var(--space-2);
  padding: var(--space-2);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
}

.erp-ind-mob-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3);
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
}

.erp-ind-mob-status--err {
  color: var(--erp-error);
}

.erp-ind-mob-retry {
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
}

.erp-ind-mob-groups {
  display: grid;
  gap: var(--space-1);
}

.erp-ind-mob-group {
  border-bottom: 1px solid var(--erp-border);
}

.erp-ind-mob-group:last-of-type {
  border-bottom: 0;
}

.erp-ind-mob-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 42px;
  padding: var(--space-2) var(--space-3);
  border: 0;
  border-radius: var(--erp-radius-sm);
  background: transparent;
  cursor: pointer;
  text-align: left;
}

.erp-ind-mob-trigger:hover {
  background: var(--erp-surface);
}

.erp-ind-mob-title {
  color: var(--ind-group-tone);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.erp-ind-mob-meta {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

.erp-ind-mob-chevron {
  transition: transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-mob-chevron.is-open {
  transform: rotate(180deg);
}

.erp-ind-mob-list {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0 var(--space-2) var(--space-3);
  list-style: none;
}

.erp-ind-mob-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 38px;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--erp-radius-sm);
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  text-decoration: none;
}

.erp-ind-mob-link:hover,
.erp-ind-mob-link:focus-visible {
  background: var(--erp-surface);
  color: var(--erp-text);
}

.erp-ind-mob-browse {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: 42px;
  margin-top: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
  text-decoration: none;
}

.erp-ind-mob-browse:hover {
  color: var(--erp-accent-2);
  border-color: var(--erp-border-2);
}

@media (max-width: 1200px) {
  .erp-ind-mega-grid {
    column-gap: var(--space-6);
    padding: var(--space-6) var(--space-8);
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-ind-mega-heading,
  .erp-ind-mega-link,
  .erp-ind-mega-link-arr,
  .erp-ind-mega-browse,
  .erp-ind-mega-browse-arr,
  .erp-ind-mob-chevron {
    transition: none;
  }

  .erp-ind-sk {
    animation: none;
  }
}
</style>
