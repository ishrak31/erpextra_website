<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Database,
  FileText,
  FileUp,
  Filter,
  GitBranch,
  Grid2x2,
  History,
  Layers,
  LayoutDashboard,
  LayoutList,
  LineChart,
  Link2,
  ListChecks,
  Lock,
  Megaphone,
  MessageSquare,
  Move,
  Paperclip,
  Repeat,
  SearchCheck,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-vue-next'
import { sanitizeCopy } from './sectionHelpers'
import { getPlatformShowcaseData } from './platformShowcaseContent'
import PlatformWalkthroughStage from './platform-demos/PlatformWalkthroughStage.vue'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const ICON_MAP = {
  'sliders-solid.png': SlidersHorizontal,
  'arrows-up-down-left-right-solid.png': Move,
  'chart-line-solid.png': LineChart,
  'lock-solid.png': Lock,
  'cubes-stacked-solid.png': Layers,
  'floppy-disk-regular.png': Filter,
  'diagram-project-solid.png': GitBranch,
  'list-check-solid.png': ListChecks,
  'bell-regular.png': Bell,
  'circle-check-solid.png': CheckCircle2,
  'calendar-days-regular.png': CalendarClock,
  'repeat-solid.png': Repeat,
  'gears-solid.png': Settings2,
  'chart-column-solid.png': BarChart3,
  'file-import-solid.png': FileUp,
  'magnifying-glass-solid.png': SearchCheck,
  'boxes-stacked-solid.png': History,
  'database-solid.png': Database,
  'user-group-solid.png': Users,
  'message-solid.png': MessageSquare,
  'paperclip-solid.png': Paperclip,
  'bullhorn-solid.png': Megaphone,
  'link-solid.png': Link2,
  'calendar-regular.png': Calendar,
}

const FALLBACK_ICONS = [FileText, BarChart3, LayoutDashboard, ShieldCheck, Layers, Filter]

const DEFAULT_CARDS = [
  {
    title_icon: '/files/sliders-solid.png',
    Title: 'Custom Print Formats',
    desc: 'Design any document — invoice, quotation, PO, payslip — with a drag-and-drop visual builder. Use conditional logic, dynamic fields, and your brand identity. No developer required.',
  },
  {
    title_icon: '/files/arrows-up-down-left-right-solid.png',
    Title: 'Drag-and-Drop Report Designer',
    desc: 'Build complex reports with custom grouping, subtotals, pivot tables, and embedded charts. Export to Excel, PDF, or share a live link.',
  },
  {
    title_icon: '/files/chart-line-solid.png',
    Title: 'Custom Dashboards',
    desc: 'Every role sees what matters. Drag KPI widgets, charts, and data tables onto a personal or shared dashboard. Real-time refresh keeps numbers current.',
  },
  {
    title_icon: '/files/lock-solid.png',
    Title: 'Granular Authorization',
    desc: 'Role-based access at the field level. Control who can read, write, export, or delete — per module, per document type, per field. Build custom roles that mirror your org chart.',
  },
  {
    title_icon: '/files/cubes-stacked-solid.png',
    Title: 'Form Builder & Custom Fields',
    desc: 'Add new fields to any form — text, number, date, link, table, attachment. Create entirely new document types without touching the codebase.',
  },
  {
    title_icon: '/files/floppy-disk-regular.png',
    Title: 'Saved & Shared Filters',
    desc: 'Build complex, multi-condition filters on any list view and save them with a name. Share your filters with your team for consistent, repeatable data views.',
  },
]

const uid = useId()
const sectionId = `${uid}-section`
const headingId = `${uid}-heading`
const panelId = `${uid}-panel`
const impactTitleId = `${uid}-impact`
const highlightsTitleId = `${uid}-highlights`
const tabId = (idx) => `${uid}-tab-${idx}`

const v = computed(() => props.values || {})
const sectionTitle = computed(() => sanitizeCopy(v.value.section_title) || 'Customization & Flexibility')
const platCards = computed(() => {
  const list = v.value.platform_card_section_one
  return Array.isArray(list) && list.length ? list : DEFAULT_CARDS
})

const viewMode = ref('list')
const activeIdx = ref(0)
const transitionDirection = ref(1)
const failedIcons = ref(new Set())

const listRef = ref(null)
const rowRefs = new Map()
const indicatorStyle = ref({
  transform: 'translate3d(0px, 0px, 0)',
  width: '0px',
  height: '0px',
  opacity: 0,
})

let resizeObserver = null

const safeActiveIdx = computed(() =>
  platCards.value.length ? Math.min(activeIdx.value, platCards.value.length - 1) : 0
)
const activeCard = computed(() => platCards.value[safeActiveIdx.value] || {})
const activeShowcase = computed(() =>
  getPlatformShowcaseData(activeCard.value, safeActiveIdx.value, platCards.value.length, sectionTitle.value)
)
const activeCardKey = computed(
  () => `${safeActiveIdx.value}-${activeShowcase.value.title}`
)
const panelTransitionName = computed(() =>
  transitionDirection.value >= 0 ? 'erp-pc-panel-forward' : 'erp-pc-panel-backward'
)
const progressRatio = computed(() =>
  platCards.value.length ? (safeActiveIdx.value + 1) / platCards.value.length : 0
)

const gridShowcases = computed(() =>
  platCards.value.map((card, idx) =>
    getPlatformShowcaseData(card, idx, platCards.value.length, sectionTitle.value)
  )
)

const pad = (n) => String(n).padStart(2, '0')

function iconFilename(src) {
  return String(src || '').split('/').pop().split('?')[0].trim()
}

function useCustomImage(src) {
  const raw = String(src || '').trim()
  if (!raw || (!raw.startsWith('/') && !raw.startsWith('http'))) return false
  if (ICON_MAP[iconFilename(raw)]) return false
  return !failedIcons.value.has(raw)
}

function resolveIconComponent(src, idx = 0) {
  const name = iconFilename(src)
  return ICON_MAP[name] || FALLBACK_ICONS[idx % FALLBACK_ICONS.length]
}

function markIconFailed(src) {
  if (!src || failedIcons.value.has(src)) return
  const next = new Set(failedIcons.value)
  next.add(src)
  failedIcons.value = next
}

function setRowRef(el, idx) {
  if (el) rowRefs.set(idx, el)
  else rowRefs.delete(idx)
}

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function centerMobileTab(idx) {
  const list = listRef.value
  const btn = rowRefs.get(idx)
  if (!list || !btn || typeof window === 'undefined' || window.innerWidth > 960) return
  const left = btn.offsetLeft - (list.clientWidth - btn.offsetWidth) / 2
  list.scrollTo({
    left: Math.max(0, left),
    behavior: reducedMotion() ? 'auto' : 'smooth',
  })
}

function updateIndicator() {
  if (viewMode.value !== 'list') return
  const btn = rowRefs.get(safeActiveIdx.value)
  if (!btn) {
    indicatorStyle.value = { ...indicatorStyle.value, opacity: 0 }
    return
  }
  indicatorStyle.value = {
    transform: `translate3d(${btn.offsetLeft}px, ${btn.offsetTop}px, 0)`,
    width: `${btn.offsetWidth}px`,
    height: `${btn.offsetHeight}px`,
    opacity: 1,
  }
}

function select(idx) {
  const count = platCards.value.length
  if (!count) return
  const clamped = Math.max(0, Math.min(count - 1, idx))
  if (clamped === safeActiveIdx.value) return
  transitionDirection.value = clamped >= safeActiveIdx.value ? 1 : -1
  activeIdx.value = clamped
}

function setViewMode(mode) {
  if (viewMode.value === mode) return
  viewMode.value = mode
}

function openFromGrid(idx) {
  const count = platCards.value.length
  if (!count) return
  const clamped = Math.max(0, Math.min(count - 1, idx))
  transitionDirection.value = clamped >= safeActiveIdx.value ? 1 : -1
  activeIdx.value = clamped
  viewMode.value = 'list'
}

function onKey(e, idx) {
  const n = platCards.value.length
  if (!n) return
  let next = idx
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (idx + 1) % n
  else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (idx - 1 + n) % n
  else if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = n - 1
  else return

  e.preventDefault()
  select(next)
  nextTick(() => rowRefs.get(next)?.focus({ preventScroll: true }))
}

watch(
  () => platCards.value.length,
  (len) => {
    if (len > 0 && activeIdx.value >= len) {
      activeIdx.value = len - 1
    }
    nextTick(() => updateIndicator())
  }
)

watch(safeActiveIdx, (next) => {
  nextTick(() => {
    centerMobileTab(next)
    updateIndicator()
  })
})

watch(viewMode, (mode) => {
  if (mode === 'list') {
    nextTick(() => {
      centerMobileTab(safeActiveIdx.value)
      updateIndicator()
    })
  }
})

watch(listRef, (el, prev) => {
  if (!resizeObserver) return
  if (prev) resizeObserver.unobserve(prev)
  if (el) resizeObserver.observe(el)
})

function handleWindowResize() {
  updateIndicator()
}

onMounted(() => {
  nextTick(() => updateIndicator())
  window.addEventListener('resize', handleWindowResize)
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => updateIndicator())
    if (listRef.value) resizeObserver.observe(listRef.value)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleWindowResize)
  resizeObserver?.disconnect()
})
</script>

<template>
  <section :id="sectionId" class="erp-pc-section" :aria-labelledby="headingId">
    <div class="erp-pc-container">
      <header class="erp-pc-header">
        <div class="erp-pc-header-main">
          <div class="erp-pc-h-icon" aria-hidden="true">
            <img
              v-if="useCustomImage(v.section_icon)"
              :src="v.section_icon"
              alt=""
              @error="markIconFailed(v.section_icon)"
            />
            <component :is="resolveIconComponent(v.section_icon, 4)" v-else :size="20" :stroke-width="1.65" />
          </div>

          <div class="erp-pc-heading-copy">
            <span class="erp-pc-kicker">PLATFORM PILLAR</span>
            <h2 :id="headingId" class="erp-pc-title">{{ sectionTitle }}</h2>
            <p class="erp-pc-meta">{{ platCards.length }} architectural capabilities</p>
          </div>
        </div>

        <div class="erp-pc-header-actions">
          <div v-if="viewMode === 'list'" class="erp-pc-header-progress" aria-hidden="true">
            <span class="erp-pc-header-count">
              {{ pad(safeActiveIdx + 1) }} / {{ pad(platCards.length) }}
            </span>
            <span class="erp-pc-header-track">
              <i :style="{ transform: `scaleX(${progressRatio})` }"></i>
            </span>
          </div>

          <div class="erp-pc-view-toggle" role="group" aria-label="View layout mode">
            <button
              type="button"
              class="erp-pc-toggle-btn"
              :class="{ active: viewMode === 'list' }"
              :aria-pressed="viewMode === 'list'"
              @click="setViewMode('list')"
            >
              <LayoutList :size="14" aria-hidden="true" />
              <span>List View</span>
            </button>
            <button
              type="button"
              class="erp-pc-toggle-btn"
              :class="{ active: viewMode === 'grid' }"
              :aria-pressed="viewMode === 'grid'"
              @click="setViewMode('grid')"
            >
              <Grid2x2 :size="14" aria-hidden="true" />
              <span>Grid View</span>
            </button>
          </div>
        </div>
      </header>

      <div v-if="viewMode === 'list'" class="erp-pc-workspace">
        <aside class="erp-pc-rail">
          <div class="erp-pc-list-wrap">
            <div class="erp-pc-rail-progress" aria-hidden="true">
              <span class="erp-pc-rail-progress-fill" :style="{ transform: `scaleY(${progressRatio})` }"></span>
            </div>

            <div
              ref="listRef"
              class="erp-pc-list"
              role="tablist"
              aria-orientation="vertical"
              :aria-label="`${sectionTitle} capabilities`"
            >
              <span class="erp-pc-indicator" :style="indicatorStyle" aria-hidden="true"></span>

              <button
                v-for="(card, idx) in platCards"
                :id="tabId(idx)"
                :key="`${idx}-${card.Title || card.title || idx}`"
                :ref="(el) => setRowRef(el, idx)"
                type="button"
                role="tab"
                class="erp-pc-row"
                :class="{ active: idx === safeActiveIdx }"
                :aria-selected="idx === safeActiveIdx ? 'true' : 'false'"
                :aria-controls="panelId"
                :tabindex="idx === safeActiveIdx ? 0 : -1"
                @click="select(idx)"
                @keydown="onKey($event, idx)"
              >
                <span class="erp-pc-icon-box" aria-hidden="true">
                  <img
                    v-if="useCustomImage(card.title_icon)"
                    :src="card.title_icon"
                    alt=""
                    @error="markIconFailed(card.title_icon)"
                  />
                  <component :is="resolveIconComponent(card.title_icon, idx)" v-else :size="17" :stroke-width="1.75" />
                </span>

                <span class="erp-pc-row-copy">
                  <span class="erp-pc-idx">{{ pad(idx + 1) }}</span>
                  <span class="erp-pc-row-title">{{ sanitizeCopy(card.Title || card.title) }}</span>
                </span>

                <ArrowRight class="erp-pc-row-arrow" :size="15" aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>

        <div
          :id="panelId"
          class="erp-pc-stage"
          role="tabpanel"
          :aria-labelledby="tabId(safeActiveIdx)"
        >
          <Transition :name="panelTransitionName" mode="out-in">
            <article :key="activeCardKey" class="erp-pc-panel">
              <header class="erp-pc-panel-header">
                <div class="erp-pc-panel-heading">
                  <div class="erp-pc-panel-meta">
                    <span class="erp-pc-panel-kicker">
                      CAPABILITY {{ activeShowcase.indexNumber }} / {{ activeShowcase.totalNumber }}
                    </span>
                    <span class="erp-pc-panel-status">
                      <i aria-hidden="true"></i>
                      PLATFORM CAPABILITY
                    </span>
                  </div>
                  <h3>{{ activeShowcase.title }}</h3>
                  <p class="erp-pc-panel-desc">{{ activeShowcase.description }}</p>
                </div>

                <div v-if="activeShowcase.tags.length" class="erp-pc-tags" aria-label="Capability attributes">
                  <span v-for="tag in activeShowcase.tags" :key="tag" class="erp-pc-tag">{{ tag }}</span>
                </div>
              </header>

              <div class="erp-pc-panel-body">
                <PlatformWalkthroughStage :showcase="activeShowcase" />

                <div class="erp-pc-doc-col">
                  <div class="erp-pc-doc-block" role="region" :aria-labelledby="impactTitleId">
                    <h4 :id="impactTitleId"><span>01</span> Operational Impact</h4>
                    <div class="erp-pc-impact-callout">
                      <strong>Why Teams Rely On It</strong>
                      <p>{{ activeShowcase.businessValue }}</p>
                    </div>
                  </div>

                  <div class="erp-pc-doc-block erp-pc-highlights" role="region" :aria-labelledby="highlightsTitleId">
                    <h4 :id="highlightsTitleId"><span>02</span> Key Capabilities</h4>
                    <ul>
                      <li v-for="item in activeShowcase.highlights" :key="item.number + item.name">
                        <span class="erp-pc-highlight-num">{{ item.number }}</span>
                        <span class="erp-pc-highlight-copy">
                          <strong>{{ item.name }}</strong>
                          <small>{{ item.description }}</small>
                        </span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <div class="erp-pc-mobile-nav">
                <button
                  type="button"
                  class="erp-pc-mobile-btn"
                  :disabled="safeActiveIdx <= 0"
                  aria-label="Previous capability"
                  @click="select(safeActiveIdx - 1)"
                >
                  <ArrowLeft :size="14" aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <span class="erp-pc-mobile-count">{{ pad(safeActiveIdx + 1) }} / {{ pad(platCards.length) }}</span>
                <button
                  type="button"
                  class="erp-pc-mobile-btn"
                  :disabled="safeActiveIdx >= platCards.length - 1"
                  aria-label="Next capability"
                  @click="select(safeActiveIdx + 1)"
                >
                  <span>Next</span>
                  <ArrowRight :size="14" aria-hidden="true" />
                </button>
              </div>
            </article>
          </Transition>
        </div>
      </div>

      <div v-else class="erp-pc-grid">
        <button
          v-for="(card, idx) in platCards"
          :key="`${idx}-${card.Title || card.title || idx}`"
          type="button"
          class="erp-pc-grid-card"
          :class="{ active: idx === safeActiveIdx }"
          @click="openFromGrid(idx)"
        >
          <div class="erp-pc-grid-top">
            <div class="erp-pc-grid-ident">
              <span class="erp-pc-grid-icon" aria-hidden="true">
                <img
                  v-if="useCustomImage(card.title_icon)"
                  :src="card.title_icon"
                  alt=""
                  @error="markIconFailed(card.title_icon)"
                />
                <component :is="resolveIconComponent(card.title_icon, idx)" v-else :size="19" :stroke-width="1.65" />
              </span>
              <span class="erp-pc-grid-idx">{{ pad(idx + 1) }}</span>
            </div>

            <span class="erp-pc-grid-cue" aria-hidden="true">
              <span>Inspect</span>
              <ArrowUpRight :size="13" />
            </span>
          </div>

          <h3>{{ gridShowcases[idx].title }}</h3>
          <p>{{ gridShowcases[idx].description }}</p>

          <div v-if="gridShowcases[idx].tags.length" class="erp-pc-grid-tags">
            <span v-for="tag in gridShowcases[idx].tags" :key="tag" class="erp-pc-tag">{{ tag }}</span>
          </div>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-pc-section {
  background: var(--erp-bg);
  border-bottom: 1px solid var(--erp-border);
  padding: var(--erp-section-pad);
}

.erp-pc-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}

/* Header — matches ModulesCardsSection header with bottom accent bar */
.erp-pc-header {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4) var(--space-6);
  margin-bottom: var(--space-8);
  padding-bottom: var(--space-5);
  border-bottom: 1px solid var(--erp-border);
}

.erp-pc-header::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 64px;
  height: 2px;
  background: var(--erp-accent);
}

.erp-pc-header-main {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  min-width: 0;
}

.erp-pc-h-icon {
  display: grid;
  flex: none;
  width: 44px;
  height: 44px;
  place-items: center;
  margin-top: 2px;
  border: 1px solid var(--erp-tag-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-pc-h-icon img {
  width: 20px;
  height: 20px;
  object-fit: contain;
}

.erp-pc-heading-copy {
  min-width: 0;
}

.erp-pc-kicker {
  display: block;
  margin-bottom: var(--space-1);
  color: var(--erp-accent-2);
  font-family: var(--erp-font-mono);
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.erp-pc-title {
  margin: 0;
  color: var(--erp-text);
  font-family: var(--erp-font-display);
  font-size: clamp(1.5rem, 2.6vw, 2.15rem);
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: var(--leading-tight);
}

.erp-pc-meta {
  margin: var(--space-1) 0 0;
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.75rem;
}

.erp-pc-header-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
}

.erp-pc-header-progress {
  display: flex;
  align-items: center;
  gap: 10px;
}

.erp-pc-header-count {
  color: var(--erp-text-soft);
  font-family: var(--erp-font-mono);
  font-size: 0.74rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.08em;
}

.erp-pc-header-track {
  position: relative;
  display: block;
  width: 72px;
  height: 3px;
  overflow: hidden;
  border-radius: var(--erp-radius-pill);
  background: var(--erp-border);
}

.erp-pc-header-track i {
  display: block;
  width: 100%;
  height: 100%;
  transform-origin: left;
  background: var(--erp-accent-grad);
  transition: transform var(--erp-dur-base) var(--erp-ease-out);
}

.erp-pc-view-toggle {
  display: inline-flex;
  padding: 3px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-pill);
  background: var(--erp-bg-alt);
}

.erp-pc-toggle-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 0;
  border-radius: var(--erp-radius-pill);
  background: transparent;
  color: var(--erp-text-soft);
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-pc-toggle-btn:hover {
  color: var(--erp-text);
}

.erp-pc-toggle-btn.active {
  background: var(--erp-surface);
  color: var(--erp-accent);
  box-shadow: var(--erp-shadow-sm);
}

/* Workspace — Open List Rail + Showcase Stage */
.erp-pc-workspace {
  display: grid;
  grid-template-columns: minmax(270px, 0.31fr) minmax(0, 0.69fr);
  gap: clamp(18px, 2.5vw, 32px);
  align-items: start;
}

.erp-pc-rail {
  position: sticky;
  top: calc(var(--erp-nav-height, 60px) + var(--space-6));
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 16px;
  padding: 4px 0;
}

.erp-pc-list-wrap {
  position: relative;
  min-width: 0;
  padding-left: 14px;
}

.erp-pc-rail-progress {
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 0;
  width: 2px;
  overflow: hidden;
  border-radius: var(--erp-radius-pill);
  background: color-mix(in srgb, var(--erp-border) 80%, transparent);
}

.erp-pc-rail-progress-fill {
  display: block;
  width: 100%;
  height: 100%;
  transform-origin: top;
  border-radius: inherit;
  background: var(--erp-accent-grad);
  transition: transform var(--erp-dur-base) var(--erp-ease-out);
}

.erp-pc-list {
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}

.erp-pc-indicator {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 0;
  box-sizing: border-box;
  border: 0;
  border-radius: var(--erp-radius-md);
  background: color-mix(in srgb, var(--erp-accent) 9%, transparent);
  box-shadow: inset 2px 0 0 var(--erp-accent);
  pointer-events: none;
  transition:
    transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    width 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    height 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.2s ease;
}

.erp-pc-row {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-width: 0;
  min-height: 54px;
  padding: 10px 12px;
  border: 1px solid transparent;
  border-radius: var(--erp-radius-md);
  background: transparent;
  color: var(--erp-text-soft);
  text-align: left;
  cursor: pointer;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    border-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-pc-row:hover:not(.active),
.erp-pc-row:focus-visible:not(.active) {
  border-color: transparent;
  background: color-mix(in srgb, var(--erp-surface-2) 60%, transparent);
  color: var(--erp-text);
}

.erp-pc-row.active {
  color: var(--erp-text);
}

.erp-pc-icon-box {
  display: grid;
  flex: none;
  width: 36px;
  height: 36px;
  place-items: center;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-pc-icon-box img {
  width: 18px;
  height: 18px;
  object-fit: contain;
}

.erp-pc-row:hover .erp-pc-icon-box {
  border-color: var(--erp-border-2);
  color: var(--erp-accent-2);
}

.erp-pc-row.active .erp-pc-icon-box {
  border-color: var(--erp-tag-border);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-pc-row-copy {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  gap: 8px;
}

.erp-pc-idx {
  flex: none;
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.erp-pc-row.active .erp-pc-idx {
  color: var(--erp-accent-2);
}

.erp-pc-row-title {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.3;
}

.erp-pc-row-arrow {
  flex: none;
  margin-left: auto;
  color: var(--erp-accent-2);
  opacity: 0;
  transform: translateX(-4px);
  transition:
    opacity var(--erp-dur-fast) var(--erp-ease-out),
    transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-pc-row:hover .erp-pc-row-arrow,
.erp-pc-row.active .erp-pc-row-arrow {
  opacity: 1;
  transform: translateX(0);
}

/* Right Showcase Panel */
.erp-pc-stage {
  position: relative;
  min-width: 0;
  display: flex;
}

.erp-pc-panel {
  display: flex;
  width: 100%;
  flex-direction: column;
  padding: clamp(20px, 2.5vw, 30px);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  background:
    radial-gradient(ellipse at 92% 4%, color-mix(in srgb, var(--erp-accent) 10%, transparent), transparent 44%),
    radial-gradient(ellipse at 8% 96%, color-mix(in srgb, var(--erp-accent-2) 6%, transparent), transparent 42%),
    var(--erp-surface);
  box-shadow: var(--erp-shadow-sm);
}

.erp-pc-panel-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px 20px;
  padding-bottom: 18px;
  margin-bottom: 20px;
  border-bottom: 1px solid var(--erp-border);
}

.erp-pc-panel-heading {
  min-width: 0;
  flex: 1 1 340px;
}

.erp-pc-panel-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.erp-pc-panel-kicker,
.erp-pc-panel-status {
  font-family: var(--erp-font-mono);
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.erp-pc-panel-kicker {
  color: var(--erp-accent-2);
}

.erp-pc-panel-status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--erp-text-faint);
}

.erp-pc-panel-status i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--erp-accent-2);
  box-shadow: 0 0 10px var(--erp-accent-2);
}

.erp-pc-panel-heading h3 {
  margin: 8px 0 8px;
  color: var(--erp-text);
  font-family: var(--erp-font-display);
  font-size: clamp(1.35rem, 2.2vw, 1.85rem);
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: var(--leading-tight);
}

.erp-pc-panel-desc {
  margin: 0;
  max-width: 68ch;
  color: var(--erp-text-soft);
  font-size: 0.92rem;
  line-height: var(--leading-normal);
}

.erp-pc-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-width: 340px;
}

.erp-pc-tag {
  display: inline-flex;
  align-items: center;
  padding: 4px 9px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface-2);
  color: var(--erp-text-soft);
  font-size: 0.72rem;
  font-weight: 500;
  line-height: 1.3;
}

.erp-pc-panel-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 18px;
}

.erp-pc-doc-col {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: 14px;
  align-items: start;
  min-width: 0;
}

.erp-pc-doc-block {
  padding: 15px 16px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
}

.erp-pc-doc-block h4 {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0 0 10px;
  color: var(--erp-text);
  font-size: 0.85rem;
  font-weight: 600;
}

.erp-pc-doc-block h4 > span,
.erp-pc-highlight-num {
  color: var(--erp-accent-2);
  font-family: var(--erp-font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.08em;
}

.erp-pc-impact-callout {
  padding: 11px 13px;
  border-left: 2px solid var(--erp-accent-2);
  border-radius: 0 var(--erp-radius-sm) var(--erp-radius-sm) 0;
  background: color-mix(in srgb, var(--erp-accent-2) 7%, transparent);
}

.erp-pc-impact-callout strong {
  display: block;
  margin-bottom: 4px;
  color: var(--erp-text);
  font-size: 0.75rem;
  font-weight: 600;
}

.erp-pc-impact-callout p {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: 0.82rem;
  line-height: 1.55;
}

.erp-pc-highlights ul {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.erp-pc-highlights li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  transition: border-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-pc-highlights li:hover {
  border-color: var(--erp-border-2);
}

.erp-pc-highlight-num {
  flex: none;
  padding-top: 2px;
}

.erp-pc-highlight-copy {
  min-width: 0;
}

.erp-pc-highlights li strong,
.erp-pc-highlights li small {
  display: block;
}

.erp-pc-highlights li strong {
  color: var(--erp-text);
  font-size: 0.81rem;
  font-weight: 600;
}

.erp-pc-highlights li small {
  margin-top: 3px;
  color: var(--erp-text-soft);
  font-size: 0.75rem;
  line-height: 1.45;
}

/* Mobile Step Navigation */
.erp-pc-mobile-nav {
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--erp-border);
}

.erp-pc-mobile-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-pc-mobile-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.erp-pc-mobile-count {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.75rem;
  font-weight: 600;
}

/* Grid View Overview */
.erp-pc-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
}

.erp-pc-grid-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  padding: var(--space-6);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    box-shadow var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-pc-grid-card:hover,
.erp-pc-grid-card.active {
  border-color: var(--erp-accent-2);
  box-shadow: var(--erp-shadow-sm);
}

.erp-pc-grid-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: var(--space-4);
}

.erp-pc-grid-ident {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.erp-pc-grid-icon {
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border: 1px solid var(--erp-tag-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-pc-grid-icon img {
  width: 20px;
  height: 20px;
  object-fit: contain;
}

.erp-pc-grid-idx {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
}

.erp-pc-grid-cue {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-pill);
  background: var(--erp-bg-alt);
  color: var(--erp-accent-2);
  font-size: 0.68rem;
  font-weight: 600;
  opacity: 0.72;
  transition:
    opacity var(--erp-dur-fast) var(--erp-ease-out),
    border-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-pc-grid-card:hover .erp-pc-grid-cue {
  opacity: 1;
  border-color: var(--erp-tag-border);
}

.erp-pc-grid-card h3 {
  margin: 0 0 var(--space-2);
  color: var(--erp-text);
  font-family: var(--erp-font-display);
  font-size: var(--text-lg);
  font-weight: 600;
  line-height: var(--leading-snug);
}

.erp-pc-grid-card p {
  margin: 0 0 var(--space-5);
  flex: 1;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.erp-pc-grid-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: auto;
}

/* Directional Panel Transitions */
.erp-pc-panel-forward-enter-active,
.erp-pc-panel-forward-leave-active,
.erp-pc-panel-backward-enter-active,
.erp-pc-panel-backward-leave-active {
  transition:
    opacity 0.2s var(--erp-ease-out),
    transform 0.22s var(--erp-ease-out);
}

.erp-pc-panel-forward-enter-from {
  opacity: 0;
  transform: translateY(12px);
}

.erp-pc-panel-forward-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.erp-pc-panel-backward-enter-from {
  opacity: 0;
  transform: translateY(-12px);
}

.erp-pc-panel-backward-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@media (max-width: 1024px) {
  .erp-pc-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 960px) {
  .erp-pc-workspace {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .erp-pc-doc-col {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-pc-rail {
    position: static;
    padding: 0;
  }

  .erp-pc-list-wrap {
    padding-left: 0;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--erp-border);
  }

  .erp-pc-rail-progress,
  .erp-pc-row-arrow {
    display: none;
  }

  .erp-pc-list {
    flex-direction: row;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .erp-pc-list::-webkit-scrollbar {
    display: none;
  }

  .erp-pc-row {
    width: auto;
    min-width: max-content;
    min-height: 46px;
    padding: 8px 12px;
  }

  .erp-pc-row-title {
    display: block;
    white-space: nowrap;
  }

  .erp-pc-indicator {
    box-shadow: inset 0 -2px 0 var(--erp-accent);
  }

  .erp-pc-mobile-nav {
    display: flex;
  }
}

@media (max-width: 640px) {
  .erp-pc-header-progress {
    display: none;
  }

  .erp-pc-panel {
    padding: 16px;
  }

  .erp-pc-tags {
    max-width: none;
  }

  .erp-pc-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-3);
  }

  .erp-pc-grid-card {
    padding: var(--space-5);
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-pc-indicator,
  .erp-pc-header-track i,
  .erp-pc-rail-progress-fill,
  .erp-pc-panel-forward-enter-active,
  .erp-pc-panel-forward-leave-active,
  .erp-pc-panel-backward-enter-active,
  .erp-pc-panel-backward-leave-active,
  .erp-pc-row,
  .erp-pc-row-arrow,
  .erp-pc-icon-box {
    transition: none;
  }
}
</style>
