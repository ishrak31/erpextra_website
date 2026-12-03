<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useId, watch } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CircleDollarSign,
  Coins,
  CreditCard,
  Factory,
  FileText,
  FolderKanban,
  Grid2x2,
  HeartPulse,
  Landmark,
  Layers,
  LayoutList,
  Link2,
  MessageSquare,
  PieChart,
  PiggyBank,
  Play,
  RotateCw,
  Shield,
  Shirt,
  ShoppingCart,
  Store,
  Truck,
  UserCheck,
  Users,
  UtensilsCrossed,
  Warehouse,
  Wrench,
} from 'lucide-vue-next'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import { useIndustryMatrix } from '@/composables/useIndustryCatalog'
import { industryHref } from '@/utils/industrySearch'
import { sanitizeCopy, youtubeVideoId } from './sectionHelpers'
import { getModuleShowcaseData, tagList } from './moduleShowcaseContent'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const ICON_COMPONENTS = {
  'dollar-sign-solid.png': CircleDollarSign,
  'user-group-solid.png': Users,
  'cart-shopping-solid.png': ShoppingCart,
  'credit-card-solid.png': CreditCard,
  'warehouse-solid.png': Warehouse,
  'piggy-bank-solid.png': PiggyBank,
  'industry-solid.png': Factory,
  'diagram-project-solid.png': FolderKanban,
  'truck-moving-solid.png': Truck,
  'screwdriver-wrench-solid.png': Wrench,
  'building-user-solid.png': Landmark,
  'circle-check-solid.png': CheckCircle2,
  'shield-solid.png': Shield,
  'message-solid.png': MessageSquare,
  'file-solid.png': FileText,
  'chart-pie-solid.png': PieChart,
  'link-solid.png': Link2,
  'user-shield-solid.png': UserCheck,
  'cash-register-solid.png': Store,
  'hospital-solid.png': HeartPulse,
  'building-solid.png': Building2,
  'hotel-solid.png': UtensilsCrossed,
  'shirt-solid.png': Shirt,
  'coins-solid.png': Coins,
}

const DEFAULT_CARDS = [
  {
    card_title: 'Finance & Accounting',
    card_desc:
      'Complete chart of accounts, journal entries, ledger, trial balance, P&L, balance sheet. Multi-currency, multi-company, cost center accounting.',
    card_tags: 'GL, AR/AP, Bank Recon',
    card_icon: '/files/dollar-sign-solid.png',
  },
  {
    card_title: 'HR & Payroll',
    card_desc:
      'Employee master, attendance, leave management, payroll processing, salary structure, deductions, tax certificates, and ESS portal.',
    card_tags: 'Attendance, Leave, Payroll, ESS, Compliance',
    card_icon: '/files/user-group-solid.png',
  },
  {
    card_title: 'Sales & CRM',
    card_desc:
      'Lead management, opportunity pipeline, quotation, sales order, delivery, invoice, and customer portal. Full sales cycle in one place.',
    card_tags: 'CRM, Quotation, Sales, Order, Pipeline',
    card_icon: '/files/cart-shopping-solid.png',
  },
  {
    card_title: 'Purchase Management',
    card_desc:
      'Purchase requisition, RFQ, purchase order, goods receipt, supplier invoice, three-way matching, and supplier performance tracking.',
    card_tags: 'PR/PO, RFQ, 3-Way Match, Vendor',
    card_icon: '/files/credit-card-solid.png',
  },
  {
    card_title: 'Inventory & Warehouse',
    card_desc:
      'Multi-warehouse, batch/serial tracking, item variants, stock valuation (FIFO/LIFO/Avg), stock aging, reorder levels, and cycle counting.',
    card_tags: 'Multi-WH, Batch/Serial, Valuation, Reorder',
    card_icon: '/files/warehouse-solid.png',
  },
  {
    card_title: 'Budgeting & Cost Control',
    card_desc:
      'Annual and periodic budgets, cost center allocation, variance analysis, budget vs actuals dashboards, and approval-based spending controls.',
    card_tags: 'Budget, Cost Center, Variance',
    card_icon: '/files/piggy-bank-solid.png',
  },
]

const MODULE_MATRIX_ALIASES = {
  'finance & accounting': 'Finance & Accounting',
  'hr & payroll': 'HR & Payroll',
  'sales & crm': 'Sales & CRM',
  'purchase management': 'Purchase Management',
  'purchasing & procurement': 'Purchase Management',
  'inventory & warehouse': 'Inventory Management',
  'inventory management': 'Inventory Management',
  manufacturing: 'Manufacturing',
  'production & manufacturing': 'Manufacturing',
  'project management': 'Project Management',
  'logistics & delivery': 'Supply Chain',
  'supply chain': 'Supply Chain',
  'supply chain management': 'Supply Chain',
  'fixed asset management': 'Asset Management',
  'asset management': 'Asset Management',
  'pos & retail management': 'POS & Retail',
  'pos & retail': 'POS & Retail',
  'point of sale': 'POS & Retail',
  'healthcare management': 'Healthcare',
  healthcare: 'Healthcare',
  'real estate & construction': 'Real Estate',
  'real estate': 'Real Estate',
}

const HANDOFF_SCROLL_PX = 240
const MIN_STAGE_SCROLL_PX = 340
const LAST_STAGE_MIN_SCROLL_PX = 180
const DEFAULT_ARTICLE_HEIGHT_ESTIMATE = 1560

const uid = useId()
const sectionId = `${uid}-suite`
const headingId = `${uid}-heading`
const panelId = `${uid}-panel`
const capabilitiesHeadingId = `${uid}-capabilities`
const industriesHeadingId = `${uid}-industries`
const tabId = (idx) => `${uid}-tab-${idx}`

const v = computed(() => props.values || {})
const suiteTitle = computed(() => sanitizeCopy(v.value.section_tag) || 'Business Modules')
const cards = computed(() => {
  const list = v.value.section_cards
  if (Array.isArray(list)) return list.length ? list : []
  return DEFAULT_CARDS
})

// Default to Grid View; clicking any module card converts this suite into Page View
const viewMode = ref('grid')
const activeIndex = ref(0)
const transitionDir = ref(1)
const isCompactViewport = ref(false)
const failedIcons = ref(new Set())

// Sticky 1:1 natural-page-height scroll stage state
const stickyTop = ref(60)
const viewportHeight = ref(840)
const stageViewportHeight = ref(840)
const articleOffsetPx = ref(0)
const handoffProgress = ref(0)
const measuredArticleHeights = reactive({})

// Video playback state for the single active module page
const videoElRef = ref(null)
const videoPlaying = ref(false)
const measuredDuration = ref('')
const videoError = ref('')

const sectionRef = ref(null)
const trackRef = ref(null)
const stageRef = ref(null)
const articleElRef = ref(null)
const tablistRef = ref(null)
const tabButtons = new Map()

let scrollRaf = 0
let resizeObserver = null
let isJumpingScroll = false

const safeActiveIndex = computed(() =>
  cards.value.length ? Math.min(Math.max(activeIndex.value, 0), cards.value.length - 1) : 0
)
const activeCard = computed(() => cards.value[safeActiveIndex.value] || null)
const activeShowcase = computed(() =>
  activeCard.value
    ? getModuleShowcaseData(activeCard.value, safeActiveIndex.value, cards.value.length)
    : null
)
const nextShowcase = computed(() =>
  safeActiveIndex.value < cards.value.length - 1
    ? getModuleShowcaseData(
        cards.value[safeActiveIndex.value + 1],
        safeActiveIndex.value + 1,
        cards.value.length
      )
    : null
)
const isLastModule = computed(() => safeActiveIndex.value >= cards.value.length - 1)
const activeModuleKey = computed(() =>
  activeCard.value
    ? `${safeActiveIndex.value}-${moduleKey(activeCard.value, safeActiveIndex.value)}`
    : 'empty'
)
const activeYoutubeId = computed(() => youtubeVideoId(activeShowcase.value?.video?.url || ''))
const youtubeThumbUrl = computed(() =>
  activeYoutubeId.value ? `https://i.ytimg.com/vi/${activeYoutubeId.value}/hqdefault.jpg` : ''
)
const resolvedDuration = computed(
  () => activeShowcase.value?.video?.duration || measuredDuration.value || ''
)

const { matrix: industryMatrix, ensureMatrix } = useIndustryMatrix()

const activeModuleIndustries = computed(() => {
  const title = String(activeShowcase.value?.title || '').trim().toLowerCase()
  if (!title || !industryMatrix.value?.rows?.length) return []
  const canonical =
    MODULE_MATRIX_ALIASES[title] ||
    industryMatrix.value.modules.find((m) => m.module_name.toLowerCase() === title)?.module ||
    ''
  if (!canonical) return []

  return industryMatrix.value.rows
    .filter((row) => row.cells?.[canonical] === 'Core' || row.cells?.[canonical] === 'Recommended')
    .sort((a, b) => {
      if (Boolean(b.has_page) !== Boolean(a.has_page)) return b.has_page ? 1 : -1
      const aCore = a.cells[canonical] === 'Core' ? 0 : 1
      const bCore = b.cells[canonical] === 'Core' ? 0 : 1
      return aCore - bCore
    })
    .slice(0, 6)
    .map((row) => ({
      slug: row.slug,
      title: row.title,
      href: industryHref(row),
    }))
})

// Compute natural reading distance and stage scroll budget per module
const stageMetrics = computed(() => {
  const total = cards.value.length
  const viewH = Math.max(320, stageViewportHeight.value)
  const list = []
  let cursor = 0

  for (let i = 0; i < total; i += 1) {
    const artH = measuredArticleHeights[i] || DEFAULT_ARTICLE_HEIGHT_ESTIMATE
    const readingScroll = Math.max(0, artH - viewH)
    const isLast = i === total - 1
    const handoff = isLast ? 0 : HANDOFF_SCROLL_PX
    const minBudget = isLast ? LAST_STAGE_MIN_SCROLL_PX : MIN_STAGE_SCROLL_PX
    const budget = Math.max(minBudget, readingScroll + handoff)

    list.push({
      index: i,
      start: cursor,
      end: cursor + budget,
      budget,
      readingScroll,
      handoff,
    })
    cursor += budget
  }

  return {
    stages: list,
    totalTravel: cursor,
    trackHeight: viewportHeight.value + cursor,
  }
})

const pad = (n) => String(n).padStart(2, '0')

function moduleKey(card, index) {
  return String(card?.name || card?.card_title || index)
}

function iconFilename(src) {
  return String(src || '').split('/').pop().split('?')[0].trim()
}

function useCustomImage(icon) {
  const raw = String(icon || '').trim()
  if (!raw || (!raw.startsWith('/') && !raw.startsWith('http'))) return false
  if (ICON_COMPONENTS[iconFilename(raw)]) return false
  return !failedIcons.value.has(raw)
}

function resolveIconComponent(icon) {
  return ICON_COMPONENTS[iconFilename(icon)] || Layers
}

function markIconFailed(src) {
  if (!src || failedIcons.value.has(src)) return
  const next = new Set(failedIcons.value)
  next.add(src)
  failedIcons.value = next
}

function setTabRef(el, idx) {
  if (el) tabButtons.set(idx, el)
  else tabButtons.delete(idx)
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  )
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return ''
  const totalSeconds = Math.floor(seconds)
  const mins = Math.floor(totalSeconds / 60)
  const secs = String(totalSeconds % 60).padStart(2, '0')
  return `${mins}:${secs}`
}

function jumpWindowScrollInstant(top) {
  if (typeof window === 'undefined') return
  const root = document.documentElement
  const prev = root.style.scrollBehavior
  root.style.scrollBehavior = 'auto'
  window.scrollTo(0, Math.max(0, Math.round(top)))
  requestAnimationFrame(() => {
    root.style.scrollBehavior = prev
  })
}

function measureLayout() {
  if (typeof window === 'undefined') return
  const nav = document.querySelector('.erp-nav-shell')
  const navH = nav ? Math.round(nav.getBoundingClientRect().height) : 60
  stickyTop.value = navH
  isCompactViewport.value = window.innerWidth <= 900

  const availH = Math.max(400, window.innerHeight - navH)
  viewportHeight.value = availH

  if (stageRef.value && viewMode.value === 'page') {
    const rect = stageRef.value.getBoundingClientRect()
    if (rect.height > 120) {
      stageViewportHeight.value = Math.round(rect.height)
    } else {
      stageViewportHeight.value = availH
    }
  } else {
    stageViewportHeight.value = availH
  }

  if (articleElRef.value && viewMode.value === 'page') {
    const h = Math.ceil(articleElRef.value.offsetHeight)
    if (h > 100) {
      measuredArticleHeights[safeActiveIndex.value] = h
    }
  }
}

function getTrackStartScrollY() {
  if (!trackRef.value || typeof window === 'undefined') return 0
  return trackRef.value.getBoundingClientRect().top + window.scrollY - stickyTop.value
}

function syncFromScroll() {
  if (viewMode.value !== 'page' || isJumpingScroll || typeof window === 'undefined') return
  const { stages, totalTravel } = stageMetrics.value
  if (!stages.length) return

  const trackStart = getTrackStartScrollY()
  const relY = window.scrollY - trackStart

  if (relY <= 0) {
    if (activeIndex.value !== 0) {
      transitionDir.value = -1
      activeIndex.value = 0
    }
    articleOffsetPx.value = 0
    handoffProgress.value = 0
    return
  }

  if (relY >= totalTravel) {
    const lastIdx = stages.length - 1
    if (activeIndex.value !== lastIdx) {
      transitionDir.value = 1
      activeIndex.value = lastIdx
    }
    articleOffsetPx.value = stages[lastIdx].readingScroll
    handoffProgress.value = 1
    return
  }

  let matched = stages[stages.length - 1]
  for (let i = 0; i < stages.length; i += 1) {
    if (relY < stages[i].end) {
      matched = stages[i]
      break
    }
  }

  const prevIdx = safeActiveIndex.value
  if (matched.index !== prevIdx) {
    const enteringFromBelow = matched.index < prevIdx
    const oldBudget = matched.budget
    transitionDir.value = enteringFromBelow ? -1 : 1
    activeIndex.value = matched.index

    nextTick(() => {
      measureLayout()
      if (enteringFromBelow) {
        const updated = stageMetrics.value.stages[matched.index]
        if (updated && updated.budget !== oldBudget) {
          isJumpingScroll = true
          jumpWindowScrollInstant(window.scrollY + (updated.budget - oldBudget))
          isJumpingScroll = false
        }
      }
      syncActiveStageOffset()
    })
    return
  }

  const localY = Math.max(0, relY - matched.start)
  articleOffsetPx.value = Math.min(matched.readingScroll, localY)

  if (matched.handoff > 0 && localY > matched.readingScroll) {
    handoffProgress.value = Math.min(1, (localY - matched.readingScroll) / matched.handoff)
  } else {
    handoffProgress.value = 0
  }
}

function syncActiveStageOffset() {
  const { stages } = stageMetrics.value
  const current = stages[safeActiveIndex.value]
  if (!current || typeof window === 'undefined') return
  const relY = Math.max(0, window.scrollY - getTrackStartScrollY())
  const localY = Math.max(0, Math.min(current.budget, relY - current.start))
  articleOffsetPx.value = Math.min(current.readingScroll, localY)
  if (current.handoff > 0 && localY > current.readingScroll) {
    handoffProgress.value = Math.min(1, (localY - current.readingScroll) / current.handoff)
  } else {
    handoffProgress.value = 0
  }
}

function onWindowScroll() {
  if (viewMode.value !== 'page' || scrollRaf) return
  scrollRaf = window.requestAnimationFrame(() => {
    scrollRaf = 0
    syncFromScroll()
  })
}

function onWindowResize() {
  measureLayout()
  if (viewMode.value === 'page') {
    syncFromScroll()
  }
}

function centerCompactTab(idx, instant = false) {
  const list = tablistRef.value
  const btn = tabButtons.get(idx)
  if (!list || !btn || !isCompactViewport.value) return
  const left = btn.offsetLeft - (list.clientWidth - btn.offsetWidth) / 2
  list.scrollTo({
    left: Math.max(0, left),
    behavior: instant || prefersReducedMotion() ? 'auto' : 'smooth',
  })
}

function resetVideoState() {
  const video = videoElRef.value
  if (video && !video.paused) {
    video.pause()
  }
  videoPlaying.value = false
  videoError.value = ''
}

async function openModuleFromGrid(idx) {
  const total = cards.value.length
  if (!total) return
  const clamped = Math.max(0, Math.min(total - 1, idx))

  resetVideoState()
  measuredDuration.value = ''
  transitionDir.value = 1
  isJumpingScroll = true
  activeIndex.value = clamped
  articleOffsetPx.value = 0
  handoffProgress.value = 0
  viewMode.value = 'page'

  await nextTick()
  measureLayout()
  observeActiveElements()
  await nextTick()

  const stage = stageMetrics.value.stages[clamped]
  const targetY = getTrackStartScrollY() + (stage ? stage.start : 0) + 1
  jumpWindowScrollInstant(targetY)
  centerCompactTab(clamped, true)

  requestAnimationFrame(() => {
    isJumpingScroll = false
    syncFromScroll()
  })
}

async function goToModule(idx) {
  const total = cards.value.length
  if (!total) return
  const clamped = Math.max(0, Math.min(total - 1, idx))

  if (viewMode.value !== 'page') {
    await openModuleFromGrid(clamped)
    return
  }

  resetVideoState()
  measuredDuration.value = ''
  transitionDir.value = clamped >= safeActiveIndex.value ? 1 : -1
  isJumpingScroll = true
  activeIndex.value = clamped
  articleOffsetPx.value = 0
  handoffProgress.value = 0

  await nextTick()
  measureLayout()
  observeActiveElements()
  await nextTick()

  const stage = stageMetrics.value.stages[clamped]
  const targetY = getTrackStartScrollY() + (stage ? stage.start : 0) + 1
  jumpWindowScrollInstant(targetY)
  centerCompactTab(clamped)

  requestAnimationFrame(() => {
    isJumpingScroll = false
    syncFromScroll()
  })
}

async function returnToGrid() {
  if (viewMode.value === 'grid') return
  resetVideoState()
  isJumpingScroll = true
  viewMode.value = 'grid'
  articleOffsetPx.value = 0
  handoffProgress.value = 0

  await nextTick()
  if (sectionRef.value && typeof window !== 'undefined') {
    const top = Math.max(
      0,
      sectionRef.value.getBoundingClientRect().top + window.scrollY - stickyTop.value - 16
    )
    jumpWindowScrollInstant(top)
  }
  requestAnimationFrame(() => {
    isJumpingScroll = false
  })
}

function toggleViewMode(mode) {
  if (mode === viewMode.value) return
  if (mode === 'grid') {
    returnToGrid()
  } else {
    openModuleFromGrid(safeActiveIndex.value)
  }
}

function handleTabKeydown(event, idx) {
  const total = cards.value.length
  if (!total) return
  let nextIdx = idx

  if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
    nextIdx = (idx + 1) % total
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
    nextIdx = (idx - 1 + total) % total
  } else if (event.key === 'Home') {
    nextIdx = 0
  } else if (event.key === 'End') {
    nextIdx = total - 1
  } else {
    return
  }

  event.preventDefault()
  goToModule(nextIdx)
  nextTick(() => tabButtons.get(nextIdx)?.focus({ preventScroll: true }))
}

function announcePlayback() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(
    new CustomEvent('erpextra-module-video-play', { detail: { sourceId: uid } })
  )
}

async function startVideo() {
  if (!activeShowcase.value?.video?.hasVideo) return
  videoError.value = ''
  announcePlayback()

  if (activeYoutubeId.value) {
    videoPlaying.value = true
    return
  }

  const video = videoElRef.value
  if (!video) return
  if (video.ended) video.currentTime = 0
  videoPlaying.value = true

  try {
    await video.play()
  } catch {
    videoPlaying.value = false
    videoError.value =
      'Walkthrough video could not start automatically. Please retry or book a live session.'
  }
}

function retryVideo() {
  videoError.value = ''
  const video = videoElRef.value
  if (video) video.load()
  startVideo()
}

function onVideoMetadata(event) {
  measuredDuration.value = formatDuration(event.currentTarget?.duration)
}

function onVideoPlay() {
  videoError.value = ''
  videoPlaying.value = true
  announcePlayback()
}

function onVideoEnded() {
  videoPlaying.value = false
  if (videoElRef.value) videoElRef.value.currentTime = 0
}

function onVideoError() {
  videoPlaying.value = false
  videoError.value =
    'Unable to load this walkthrough video right now. You can retry or request a live demonstration.'
}

function handleExternalVideoPlay(event) {
  if (event.detail?.sourceId === uid) return
  resetVideoState()
}

function observeActiveElements() {
  if (!resizeObserver) return
  resizeObserver.disconnect()
  if (stageRef.value) resizeObserver.observe(stageRef.value)
  if (articleElRef.value) resizeObserver.observe(articleElRef.value)
}

watch(safeActiveIndex, (next) => {
  resetVideoState()
  measuredDuration.value = ''
  if (viewMode.value === 'page') {
    nextTick(() => {
      observeActiveElements()
      measureLayout()
      centerCompactTab(next)
    })
  }
})

watch(
  () => cards.value.length,
  (len) => {
    if (len > 0 && activeIndex.value >= len) {
      activeIndex.value = len - 1
    }
  }
)

onMounted(() => {
  measureLayout()
  ensureMatrix().catch(() => {})
  window.addEventListener('scroll', onWindowScroll, { passive: true })
  window.addEventListener('resize', onWindowResize, { passive: true })
  window.addEventListener('erpextra-module-video-play', handleExternalVideoPlay)

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      measureLayout()
      if (viewMode.value === 'page' && !isJumpingScroll) {
        syncActiveStageOffset()
      }
    })
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onWindowScroll)
  window.removeEventListener('resize', onWindowResize)
  window.removeEventListener('erpextra-module-video-play', handleExternalVideoPlay)
  if (scrollRaf) window.cancelAnimationFrame(scrollRaf)
  resizeObserver?.disconnect()
  resetVideoState()
})
</script>

<template>
  <section
    :id="sectionId"
    ref="sectionRef"
    class="erp-ms-section"
    :class="{ 'erp-ms-section--page': viewMode === 'page' }"
    :aria-labelledby="headingId"
    data-no-motion
  >
    <div class="erp-container erp-ms-header-wrap">
      <header class="erp-ms-header">
        <div class="erp-ms-heading">
          <h2 :id="headingId" class="erp-ms-suite-title">{{ suiteTitle }}</h2>
          <p v-if="cards.length" class="erp-ms-suite-summary">
            <span class="erp-mono">{{ pad(cards.length) }}</span> integrated modules —
            {{
              viewMode === 'grid'
                ? 'select any module to open its walkthrough page'
                : 'scroll down to finish each module page and advance to the next'
            }}
          </p>
        </div>

        <div v-if="cards.length" class="erp-ms-controls">
          <span v-if="viewMode === 'page'" class="erp-ms-position erp-mono" aria-live="polite">
            {{ pad(safeActiveIndex + 1) }} / {{ pad(cards.length) }}
          </span>

          <div class="erp-ms-view-toggle" role="group" :aria-label="`${suiteTitle} layout view`">
            <button
              type="button"
              class="erp-ms-toggle-btn"
              :class="{ 'is-active': viewMode === 'grid' }"
              :aria-pressed="viewMode === 'grid'"
              @click="toggleViewMode('grid')"
            >
              <Grid2x2 :size="14" aria-hidden="true" />
              <span>Grid View</span>
            </button>
            <button
              type="button"
              class="erp-ms-toggle-btn"
              :class="{ 'is-active': viewMode === 'page' }"
              :aria-pressed="viewMode === 'page'"
              @click="toggleViewMode('page')"
            >
              <LayoutList :size="14" aria-hidden="true" />
              <span>Page View</span>
            </button>
          </div>
        </div>
      </header>

      <UiEmptyState
        v-if="!cards.length"
        title="No modules published in this suite yet"
        description="Contact our team to review tailored module configurations for your business operations."
      />

      <!-- Default Grid View — clicking any module card converts this suite into Page View -->
      <div v-else-if="viewMode === 'grid'" class="erp-ms-grid" role="list">
        <button
          v-for="(card, idx) in cards"
          :key="moduleKey(card, idx)"
          type="button"
          role="listitem"
          class="erp-ms-grid-card"
          @click="openModuleFromGrid(idx)"
        >
          <span class="erp-ms-grid-head">
            <span class="erp-ms-icon-badge" aria-hidden="true">
              <img
                v-if="useCustomImage(card.card_icon)"
                :src="card.card_icon"
                alt=""
                width="20"
                height="20"
                @error="markIconFailed(card.card_icon)"
              />
              <component
                :is="resolveIconComponent(card.card_icon)"
                v-else
                :size="19"
                :stroke-width="1.65"
              />
            </span>

            <span class="erp-ms-grid-cue" aria-hidden="true">
              <span>Open page</span>
              <ArrowRight :size="13" />
            </span>
          </span>

          <span class="erp-ms-grid-title">{{ sanitizeCopy(card.card_title) }}</span>
          <span class="erp-ms-grid-desc">{{ sanitizeCopy(card.card_desc) }}</span>

          <span v-if="tagList(card.card_tags).length" class="erp-ms-grid-tags">
            <span v-for="tag in tagList(card.card_tags)" :key="tag" class="erp-ms-tag">
              {{ tag }}
            </span>
          </span>
        </button>
      </div>
    </div>

    <!-- Single-Module-at-a-Time Unboxed Page View -->
    <div
      v-if="cards.length && viewMode === 'page'"
      ref="trackRef"
      class="erp-ms-track"
      :style="{
        '--ms-sticky-top': `${stickyTop}px`,
        '--ms-viewport-h': `${viewportHeight}px`,
        blockSize: `${stageMetrics.trackHeight}px`,
      }"
    >
      <div class="erp-ms-viewport">
        <div class="erp-container erp-ms-workspace">
          <!-- Left Unboxed Rail -->
          <aside class="erp-ms-rail">
            <div class="erp-ms-rail-bar">
              <span class="erp-ms-rail-count erp-mono">
                {{ pad(safeActiveIndex + 1) }} / {{ pad(cards.length) }}
              </span>
              <button
                type="button"
                class="erp-ms-back-grid"
                :aria-label="`Return ${suiteTitle} to Grid View`"
                @click="returnToGrid"
              >
                <Grid2x2 :size="13" aria-hidden="true" />
                <span>Grid View</span>
              </button>
            </div>

            <div
              ref="tablistRef"
              class="erp-ms-tablist"
              role="tablist"
              :aria-orientation="isCompactViewport ? 'horizontal' : 'vertical'"
              :aria-label="`${suiteTitle} modules`"
            >
              <button
                v-for="(card, idx) in cards"
                :id="tabId(idx)"
                :key="moduleKey(card, idx)"
                :ref="(el) => setTabRef(el, idx)"
                type="button"
                role="tab"
                class="erp-ms-tab"
                :class="{ 'is-active': idx === safeActiveIndex }"
                :aria-selected="idx === safeActiveIndex ? 'true' : 'false'"
                :aria-controls="panelId"
                :tabindex="idx === safeActiveIndex ? 0 : -1"
                @click="goToModule(idx)"
                @keydown="handleTabKeydown($event, idx)"
              >
                <span class="erp-ms-tab-icon" aria-hidden="true">
                  <img
                    v-if="useCustomImage(card.card_icon)"
                    :src="card.card_icon"
                    alt=""
                    width="18"
                    height="18"
                    @error="markIconFailed(card.card_icon)"
                  />
                  <component
                    :is="resolveIconComponent(card.card_icon)"
                    v-else
                    :size="17"
                    :stroke-width="1.65"
                  />
                </span>

                <span class="erp-ms-tab-label">
                  <span class="erp-ms-tab-index erp-mono">{{ pad(idx + 1) }}</span>
                  <span class="erp-ms-tab-title">{{ sanitizeCopy(card.card_title) }}</span>
                </span>
              </button>
            </div>
          </aside>

          <!-- Right Single Active Module Page (unboxed, 1:1 natural scroll) -->
          <div
            v-if="activeShowcase"
            :id="panelId"
            ref="stageRef"
            class="erp-ms-stage"
            role="tabpanel"
            :aria-labelledby="tabId(safeActiveIndex)"
          >
            <article
              :key="activeModuleKey"
              ref="articleElRef"
              class="erp-ms-article"
              :class="transitionDir >= 0 ? 'erp-ms-article--forward' : 'erp-ms-article--backward'"
              :style="{ transform: `translate3d(0, ${-articleOffsetPx}px, 0)` }"
            >
              <!-- Top Video Walkthrough Stage -->
              <figure class="erp-ms-figure">
                <div class="erp-ms-video-frame">
                  <template v-if="activeYoutubeId">
                    <iframe
                      v-if="videoPlaying"
                      class="erp-ms-media-el"
                      :src="`https://www.youtube.com/embed/${activeYoutubeId}?autoplay=1&rel=0`"
                      :title="activeShowcase.video.title"
                      allow="autoplay; encrypted-media; picture-in-picture"
                      allowfullscreen
                    ></iframe>
                    <template v-else>
                      <img
                        class="erp-ms-media-el"
                        :src="activeShowcase.video.poster || youtubeThumbUrl"
                        :alt="activeShowcase.video.title"
                        width="1280"
                        height="720"
                        loading="lazy"
                      />
                      <button
                        type="button"
                        class="erp-ms-play-overlay"
                        :aria-label="`Play ${activeShowcase.title} walkthrough video`"
                        @click="startVideo"
                      >
                        <span class="erp-ms-play-disc" aria-hidden="true">
                          <Play :size="22" fill="currentColor" />
                        </span>
                        <span class="erp-ms-overlay-bar">
                          <span class="erp-ms-overlay-title">{{ activeShowcase.video.title }}</span>
                          <span v-if="resolvedDuration" class="erp-ms-overlay-duration erp-mono">
                            {{ resolvedDuration }}
                          </span>
                        </span>
                      </button>
                    </template>
                  </template>

                  <template v-else>
                    <video
                      ref="videoElRef"
                      class="erp-ms-media-el"
                      :src="activeShowcase.video.url"
                      :poster="activeShowcase.video.poster || undefined"
                      :controls="videoPlaying"
                      width="1280"
                      height="720"
                      :preload="activeShowcase.video.poster ? 'none' : 'metadata'"
                      playsinline
                      :aria-label="activeShowcase.video.title"
                      @loadedmetadata="onVideoMetadata"
                      @play="onVideoPlay"
                      @ended="onVideoEnded"
                      @error="onVideoError"
                    ></video>

                    <button
                      v-if="!videoPlaying && !videoError"
                      type="button"
                      class="erp-ms-play-overlay"
                      :aria-label="`Play ${activeShowcase.title} walkthrough video`"
                      @click="startVideo"
                    >
                      <span class="erp-ms-play-disc" aria-hidden="true">
                        <Play :size="22" fill="currentColor" />
                      </span>
                      <span class="erp-ms-overlay-bar">
                        <span class="erp-ms-overlay-title">{{ activeShowcase.video.title }}</span>
                        <span class="erp-ms-overlay-duration erp-mono">
                          {{ resolvedDuration || 'Walkthrough' }}
                        </span>
                      </span>
                    </button>

                    <div v-if="videoError" class="erp-ms-video-error" role="alert">
                      <p>{{ videoError }}</p>
                      <div class="erp-ms-video-error-actions">
                        <button type="button" class="erp-ms-retry-btn" @click="retryVideo">
                          <RotateCw :size="14" aria-hidden="true" />
                          <span>Try again</span>
                        </button>
                        <RouterLink to="/request-a-demo" class="erp-ms-error-link">
                          Request live walkthrough
                        </RouterLink>
                      </div>
                    </div>
                  </template>
                </div>

                <figcaption class="erp-ms-figcaption">
                  <span class="erp-ms-caption-copy">{{ activeShowcase.video.subtitle }}</span>
                  <RouterLink to="/request-a-demo" class="erp-ms-caption-cta">
                    <span>Book tailored demo</span>
                    <ArrowUpRight :size="14" aria-hidden="true" />
                  </RouterLink>
                </figcaption>
              </figure>

              <!-- Proportional Editorial Paragraph View -->
              <div class="erp-ms-body">
                <header class="erp-ms-article-head">
                  <h3 class="erp-ms-title">{{ activeShowcase.title }}</h3>
                  <p v-if="activeShowcase.shortIntro" class="erp-ms-lead">
                    {{ activeShowcase.shortIntro }}
                  </p>
                  <ul
                    v-if="activeShowcase.tags.length"
                    class="erp-ms-tags"
                    aria-label="Included module scope"
                  >
                    <li v-for="tag in activeShowcase.tags" :key="tag" class="erp-ms-tag">
                      {{ tag }}
                    </li>
                  </ul>
                </header>

                <div class="erp-ms-prose">
                  <p v-for="(paragraph, pIdx) in activeShowcase.paragraphs" :key="pIdx">
                    {{ paragraph }}
                  </p>
                </div>

                <section
                  v-if="activeShowcase.features.length"
                  class="erp-ms-capabilities"
                  :aria-labelledby="capabilitiesHeadingId"
                >
                  <h4 :id="capabilitiesHeadingId" class="erp-ms-subheading">
                    Included Capabilities &amp; Workflows
                  </h4>
                  <div class="erp-ms-capability-prose">
                    <p
                      v-for="feature in activeShowcase.features"
                      :key="feature.name"
                      class="erp-ms-capability-item"
                    >
                      <strong>{{ feature.name }}.</strong>
                      {{ ' ' + feature.description }}
                    </p>
                  </div>
                </section>

                <section
                  v-if="activeModuleIndustries.length"
                  class="erp-ms-industries"
                  :aria-labelledby="industriesHeadingId"
                >
                  <h4 :id="industriesHeadingId" class="erp-ms-subheading">
                    Sector Blueprints Using {{ activeShowcase.title }}
                  </h4>
                  <p class="erp-ms-industries-copy">
                    Commonly deployed as a core or recommended module across
                    <template v-for="(sector, sIdx) in activeModuleIndustries" :key="sector.slug">
                      <RouterLink :to="sector.href" class="erp-ms-inline-link">{{
                        sector.title
                      }}</RouterLink
                      ><template
                        v-if="
                          activeModuleIndustries.length > 2 &&
                          sIdx < activeModuleIndustries.length - 2
                        "
                        >, </template
                      ><template
                        v-else-if="activeModuleIndustries.length === 2 && sIdx === 0"
                        > and </template
                      ><template
                        v-else-if="
                          activeModuleIndustries.length > 2 &&
                          sIdx === activeModuleIndustries.length - 2
                        "
                        >, and </template
                      >
                    </template>.
                    <RouterLink
                      to="/industries#erpIndustryHub"
                      class="erp-ms-inline-link erp-ms-inline-link--more"
                    >
                      Browse all 48 industries
                      <ArrowRight :size="13" aria-hidden="true" />
                    </RouterLink>
                  </p>
                </section>
              </div>

              <!-- End-of-Page Scroll Handoff Footer -->
              <footer class="erp-ms-article-foot">
                <template v-if="!isLastModule && nextShowcase">
                  <div class="erp-ms-handoff-row">
                    <button
                      type="button"
                      class="erp-ms-next-cue"
                      @click="goToModule(safeActiveIndex + 1)"
                    >
                      <span>
                        <small>Next page — keep scrolling</small>
                        <strong>{{ nextShowcase.indexNumber }} · {{ nextShowcase.title }}</strong>
                      </span>
                      <ArrowDown :size="15" aria-hidden="true" />
                    </button>

                    <span class="erp-ms-handoff-meter" aria-hidden="true">
                      <i :style="{ transform: `scaleX(${handoffProgress})` }"></i>
                    </span>
                  </div>
                </template>

                <div v-else class="erp-ms-suite-end">
                  <span class="erp-ms-suite-end-note">
                    Last page in {{ suiteTitle }} — continue scrolling for the next module suite
                  </span>
                  <button type="button" class="erp-ms-back-grid" @click="returnToGrid">
                    <Grid2x2 :size="13" aria-hidden="true" />
                    <span>Grid View</span>
                  </button>
                </div>
              </footer>
            </article>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-ms-section {
  background: var(--erp-bg);
  border-block-end: 1px solid var(--erp-border);
  padding-block: clamp(var(--space-12), 6vw, var(--space-20));
}

.erp-ms-section--page {
  padding-block-end: 0;
}

.erp-ms-header-wrap {
  min-inline-size: 0;
}

/* Suite Header */
.erp-ms-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4) var(--space-6);
  padding-block-end: var(--space-5);
  margin-block-end: clamp(var(--space-8), 4vw, var(--space-10));
  border-block-end: 1px solid var(--erp-border);
}

.erp-ms-section--page .erp-ms-header {
  margin-block-end: var(--space-2);
}

.erp-ms-heading {
  min-inline-size: 0;
}

.erp-ms-suite-title {
  margin: 0;
  color: var(--erp-text);
  font-family: var(--erp-font-display);
  font-size: clamp(1.5rem, 1.15rem + 1.3vw, 2.125rem);
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: var(--leading-tight);
  text-wrap: balance;
}

.erp-ms-suite-summary {
  margin: var(--space-2) 0 0;
  color: var(--erp-text-faint);
  font-size: var(--text-sm);
  line-height: 1.45;
}

.erp-ms-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
}

.erp-ms-position {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
}

.erp-ms-view-toggle {
  display: inline-flex;
  padding: 0.1875rem;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-pill);
  background: var(--erp-bg-alt);
}

.erp-ms-toggle-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  min-block-size: 2rem;
  padding: 0.375rem 0.8125rem;
  border: 0;
  border-radius: var(--erp-radius-pill);
  background: transparent;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ms-toggle-btn:hover {
  color: var(--erp-text);
}

.erp-ms-toggle-btn.is-active {
  background: var(--erp-surface);
  color: var(--erp-accent-2);
  box-shadow: var(--erp-shadow-sm);
}

/* Default Grid View */
.erp-ms-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
}

.erp-ms-grid-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-inline-size: 0;
  padding: var(--space-6);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
  color: var(--erp-text);
  text-align: start;
  cursor: pointer;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ms-grid-card:hover {
  border-color: var(--erp-accent-2);
  background: var(--erp-bg-alt);
}

.erp-ms-grid-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  inline-size: 100%;
  gap: var(--space-3);
  margin-block-end: var(--space-4);
}

.erp-ms-icon-badge {
  display: grid;
  flex: none;
  inline-size: 2.5rem;
  block-size: 2.5rem;
  place-items: center;
  border: 1px solid var(--erp-tag-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-ms-icon-badge img {
  inline-size: 1.25rem;
  block-size: 1.25rem;
  object-fit: contain;
}

.erp-ms-grid-cue {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  color: var(--erp-accent-2);
  font-size: var(--text-xs);
  font-weight: 600;
  opacity: 0;
  transform: translateX(-4px);
  transition:
    opacity var(--erp-dur-fast) var(--erp-ease-out),
    transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ms-grid-card:hover .erp-ms-grid-cue,
.erp-ms-grid-card:focus-visible .erp-ms-grid-cue {
  opacity: 1;
  transform: translateX(0);
}

.erp-ms-grid-title {
  margin-block-end: var(--space-2);
  color: var(--erp-text);
  font-family: var(--erp-font-display);
  font-size: var(--text-lg);
  font-weight: 600;
  line-height: var(--leading-snug);
}

.erp-ms-grid-desc {
  margin-block-end: var(--space-5);
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.erp-ms-grid-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-block-start: auto;
}

/* Unboxed 1:1 Natural-Height Virtual Scroll Stage */
.erp-ms-track {
  position: relative;
  inline-size: 100%;
}

.erp-ms-viewport {
  position: sticky;
  inset-block-start: var(--ms-sticky-top, 60px);
  block-size: var(--ms-viewport-h, calc(100dvh - 60px));
  overflow: clip;
  background: var(--erp-bg);
}

.erp-ms-workspace {
  display: grid;
  grid-template-columns: minmax(14.5rem, 16.75rem) minmax(0, 1fr);
  gap: clamp(var(--space-8), 4.5vw, var(--space-16));
  block-size: 100%;
  align-items: stretch;
}

/* Left Unboxed Rail */
.erp-ms-rail {
  display: flex;
  flex-direction: column;
  min-inline-size: 0;
  padding-block: clamp(4.5rem, 10vh, 6.5rem) var(--space-6);
}

.erp-ms-rail-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding-block-end: var(--space-3);
  margin-block-end: var(--space-3);
  border-block-end: 1px solid var(--erp-border);
}

.erp-ms-rail-count {
  color: var(--erp-text-faint);
  font-size: 0.75rem;
  font-weight: 600;
}

.erp-ms-back-grid {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  min-block-size: 1.875rem;
  padding: 0.25rem 0.625rem;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-pill);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ms-back-grid:hover {
  border-color: var(--erp-accent-2);
  color: var(--erp-accent-2);
}

.erp-ms-tablist {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.erp-ms-tab {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  inline-size: 100%;
  min-inline-size: 0;
  min-block-size: 2.875rem;
  padding: var(--space-2) var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--erp-radius-md);
  background: transparent;
  color: var(--erp-text-soft);
  text-align: start;
  cursor: pointer;
  transition:
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ms-tab:hover:not(.is-active) {
  background: var(--erp-bg-alt);
  color: var(--erp-text);
}

.erp-ms-tab.is-active {
  background: var(--erp-tag-bg);
  border-color: var(--erp-tag-border);
  color: var(--erp-text);
}

.erp-ms-tab-icon {
  display: grid;
  flex: none;
  inline-size: 2rem;
  block-size: 2rem;
  place-items: center;
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  transition:
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ms-tab-icon img {
  inline-size: 1.125rem;
  block-size: 1.125rem;
  object-fit: contain;
}

.erp-ms-tab:hover .erp-ms-tab-icon,
.erp-ms-tab.is-active .erp-ms-tab-icon {
  background: var(--erp-surface);
  color: var(--erp-accent-2);
}

.erp-ms-tab-label {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  min-inline-size: 0;
  flex: 1;
}

.erp-ms-tab-index {
  flex: none;
  color: var(--erp-text-faint);
  font-size: 0.75rem;
  font-weight: 600;
}

.erp-ms-tab.is-active .erp-ms-tab-index {
  color: var(--erp-accent-2);
}

.erp-ms-tab-title {
  min-inline-size: 0;
  font-size: var(--text-sm);
  font-weight: 500;
  line-height: 1.35;
  overflow-wrap: break-word;
}

.erp-ms-tab.is-active .erp-ms-tab-title {
  font-weight: 600;
}

/* Right Single Active Module Page Stage */
.erp-ms-stage {
  position: relative;
  min-inline-size: 0;
  min-block-size: 0;
  block-size: 100%;
  overflow: clip;
}

.erp-ms-article {
  min-inline-size: 0;
  padding-block: clamp(4.5rem, 10vh, 6.5rem) clamp(6.5rem, 16vh, 10.5rem);
  will-change: transform;
}

.erp-ms-article--forward > .erp-ms-figure,
.erp-ms-article--forward > .erp-ms-body,
.erp-ms-article--forward > .erp-ms-article-foot {
  animation: erp-ms-enter-forward 220ms var(--erp-ease-out);
}

.erp-ms-article--backward > .erp-ms-figure,
.erp-ms-article--backward > .erp-ms-body,
.erp-ms-article--backward > .erp-ms-article-foot {
  animation: erp-ms-enter-backward 220ms var(--erp-ease-out);
}

@keyframes erp-ms-enter-forward {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes erp-ms-enter-backward {
  from {
    opacity: 0;
    transform: translateY(-14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Top Video Stage */
.erp-ms-figure {
  margin: 0 0 clamp(var(--space-8), 3.5vw, var(--space-10));
}

.erp-ms-video-frame {
  position: relative;
  inline-size: 100%;
  aspect-ratio: 16 / 9;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  overflow: clip;
  background: var(--erp-bg-alt);
}

.erp-ms-media-el {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  border: 0;
  object-fit: cover;
}

.erp-ms-play-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--space-5);
  border: 0;
  background: linear-gradient(
    to top,
    rgba(7, 11, 9, 0.72) 0%,
    rgba(7, 11, 9, 0.14) 36%,
    rgba(7, 11, 9, 0.04) 100%
  );
  color: #ffffff;
  cursor: pointer;
  transition: background-color var(--erp-dur-base) var(--erp-ease-out);
}

.erp-ms-play-disc {
  display: grid;
  place-items: center;
  inline-size: clamp(3.5rem, 5.5vw, 4.375rem);
  block-size: clamp(3.5rem, 5.5vw, 4.375rem);
  padding-inline-start: 0.1875rem;
  border: 2px solid rgba(255, 255, 255, 0.85);
  border-radius: 50%;
  background: var(--erp-accent);
  color: var(--erp-on-accent);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.28);
  transition: transform var(--erp-dur-base) var(--erp-ease-out);
}

.erp-ms-play-overlay:hover .erp-ms-play-disc,
.erp-ms-play-overlay:focus-visible .erp-ms-play-disc {
  transform: scale(1.06);
}

.erp-ms-overlay-bar {
  position: absolute;
  inset-inline: var(--space-5);
  inset-block-end: var(--space-4);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  text-align: start;
}

.erp-ms-overlay-title {
  color: #f4f7f5;
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: 1.35;
}

.erp-ms-overlay-duration {
  margin-inline-start: auto;
  padding: 0.25rem 0.625rem;
  border-radius: var(--erp-radius-pill);
  background: rgba(7, 11, 9, 0.8);
  color: #e4ece7;
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-ms-video-error {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  padding: var(--space-6);
  background: rgba(7, 11, 9, 0.9);
  color: #f4f7f5;
  text-align: center;
}

.erp-ms-video-error p {
  max-inline-size: 46ch;
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.55;
}

.erp-ms-video-error-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
}

.erp-ms-retry-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-block-size: 2.25rem;
  padding: 0.375rem 0.875rem;
  border: 0;
  border-radius: var(--erp-radius-sm);
  background: var(--erp-accent);
  color: var(--erp-on-accent);
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
}

.erp-ms-error-link {
  color: #b7eed8;
  font-size: var(--text-xs);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.erp-ms-figcaption {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  padding-block: var(--space-3) var(--space-4);
  border-block-end: 1px solid var(--erp-border);
}

.erp-ms-caption-copy {
  min-inline-size: 0;
  max-inline-size: 64ch;
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  line-height: 1.5;
}

.erp-ms-caption-cta {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 0.25rem;
  color: var(--erp-accent-2);
  font-size: var(--text-xs);
  font-weight: 600;
  text-decoration: none;
}

.erp-ms-caption-cta:hover {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

/* Proportional Editorial Paragraph View */
.erp-ms-body {
  max-inline-size: 70ch;
}

.erp-ms-article-head {
  margin-block-end: var(--space-6);
}

.erp-ms-title {
  margin: 0 0 var(--space-3);
  color: var(--erp-text);
  font-family: var(--erp-font-display);
  font-size: clamp(1.5rem, 1.2rem + 1.1vw, 2.05rem);
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: 1.18;
  text-wrap: balance;
}

.erp-ms-lead {
  margin: 0;
  color: var(--erp-text);
  font-size: clamp(1.02rem, 0.96rem + 0.28vw, 1.15rem);
  font-weight: 400;
  line-height: 1.65;
  text-wrap: pretty;
}

.erp-ms-tags {
  display: flex;
  flex-wrap: wrap;
  flex-wrap: balance;
  gap: var(--space-2);
  margin: var(--space-4) 0 0;
  padding: 0;
  list-style: none;
}

.erp-ms-tag {
  display: inline-flex;
  align-items: center;
  min-block-size: 1.625rem;
  padding: 0.1875rem 0.625rem;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-pill);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
  line-height: 1.3;
}

.erp-ms-prose p {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-base);
  line-height: 1.78;
  text-wrap: pretty;
}

.erp-ms-prose p + p {
  margin-block-start: var(--space-4);
}

.erp-ms-subheading {
  margin: var(--space-8) 0 var(--space-3);
  color: var(--erp-text);
  font-family: var(--erp-font-display);
  font-size: var(--text-lg);
  font-weight: 600;
  letter-spacing: -0.015em;
  line-height: var(--leading-snug);
  text-wrap: balance;
}

.erp-ms-capability-prose {
  display: grid;
  gap: var(--space-3);
}

.erp-ms-capability-item {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-base);
  line-height: 1.72;
  text-wrap: pretty;
}

.erp-ms-capability-item strong {
  color: var(--erp-text);
  font-weight: 600;
}

.erp-ms-industries-copy {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-base);
  line-height: 1.75;
  text-wrap: pretty;
}

.erp-ms-inline-link {
  color: var(--erp-accent-2);
  font-weight: 500;
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--erp-accent-2) 38%, transparent);
  text-underline-offset: 0.2em;
  transition: text-decoration-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ms-inline-link:hover {
  text-decoration-color: currentColor;
}

.erp-ms-inline-link--more {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  margin-inline-start: var(--space-2);
  font-weight: 600;
  text-decoration: none;
}

.erp-ms-inline-link--more:hover {
  text-decoration: underline;
}

/* End-of-Page Scroll Handoff Footer */
.erp-ms-article-foot {
  margin-block-start: var(--space-10);
  padding-block-start: var(--space-5);
  border-block-start: 1px solid var(--erp-border);
}

.erp-ms-handoff-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.erp-ms-next-cue {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  min-block-size: 2.75rem;
  padding: var(--space-1) 0;
  border: 0;
  background: transparent;
  color: var(--erp-text);
  text-align: start;
  cursor: pointer;
  transition: color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ms-next-cue:hover {
  color: var(--erp-accent-2);
}

.erp-ms-next-cue small {
  display: block;
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-weight: 500;
}

.erp-ms-next-cue strong {
  display: block;
  font-size: var(--text-sm);
  font-weight: 600;
}

.erp-ms-handoff-meter {
  position: relative;
  display: block;
  inline-size: 6rem;
  block-size: 3px;
  border-radius: var(--erp-radius-pill);
  overflow: clip;
  background: var(--erp-border);
}

.erp-ms-handoff-meter i {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  transform-origin: left;
  background: var(--erp-accent-2);
}

.erp-ms-suite-end {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.erp-ms-suite-end-note {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  line-height: 1.45;
}

/* Tablet & Mobile Adaptation */
@media (max-width: 1024px) {
  .erp-ms-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .erp-ms-workspace {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    gap: 0;
  }

  .erp-ms-rail {
    padding-block: var(--space-6) var(--space-3);
    border-block-end: 1px solid var(--erp-border);
  }

  .erp-ms-rail-bar {
    padding-block-end: var(--space-2);
    margin-block-end: var(--space-2);
    border-block-end: 0;
  }

  .erp-ms-tablist {
    flex-direction: row;
    overflow-x: auto;
    overflow-y: hidden;
    overscroll-behavior-x: contain;
    padding-block-end: var(--space-1);
    scrollbar-width: thin;
  }

  .erp-ms-tab {
    inline-size: auto;
    flex: none;
    min-block-size: 2.5rem;
    padding: var(--space-2) var(--space-3);
  }

  .erp-ms-tab-title {
    white-space: nowrap;
  }

  .erp-ms-article {
    padding-block: clamp(2.75rem, 6.5vh, 4rem) clamp(5rem, 13vh, 8rem);
  }
}

@media (max-width: 640px) {
  .erp-ms-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-3);
  }

  .erp-ms-grid-card {
    padding: var(--space-5);
  }

  .erp-ms-header {
    align-items: flex-start;
  }

  .erp-ms-controls {
    inline-size: 100%;
    justify-content: space-between;
  }

  .erp-ms-overlay-bar {
    inset-inline: var(--space-3);
    inset-block-end: var(--space-3);
  }

  .erp-ms-overlay-title {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-ms-article--forward > .erp-ms-figure,
  .erp-ms-article--forward > .erp-ms-body,
  .erp-ms-article--forward > .erp-ms-article-foot,
  .erp-ms-article--backward > .erp-ms-figure,
  .erp-ms-article--backward > .erp-ms-body,
  .erp-ms-article--backward > .erp-ms-article-foot {
    animation: none;
  }

  .erp-ms-play-disc,
  .erp-ms-tab,
  .erp-ms-toggle-btn,
  .erp-ms-grid-card,
  .erp-ms-grid-cue {
    transition: none;
  }
}
</style>
