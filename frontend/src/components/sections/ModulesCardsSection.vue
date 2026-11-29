<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { useIndustryMatrix } from '@/composables/useIndustryCatalog'
import { industryHref } from '@/utils/industrySearch'
import { youtubeVideoId } from './sectionHelpers'
import { getModuleShowcaseData, tagList } from './moduleShowcaseContent'

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin)

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const svg = (paths) =>
  `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`

const ICONS = {
  'dollar-sign-solid.png': svg('<line x1="12" y1="2" x2="12" y2="22"/><path d="M17 6.5c0-1.5-2-2.5-5-2.5s-5 1.2-5 3 2 2.8 5 3.5 5 1.5 5 3.5-2 3-5 3-5-1-5-2.5"/>'),
  'user-group-solid.png': svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="3"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a3 3 0 0 1 0 5.75"/>'),
  'cart-shopping-solid.png': svg('<circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/><path d="M3 4h2l2.2 11h11.3l2-7H7"/>'),
  'credit-card-solid.png': svg('<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>'),
  'warehouse-solid.png': svg('<path d="M3 10 12 4l9 6"/><path d="M5 10v9h14v-9"/><path d="M10 19v-5h4v5"/>'),
  'piggy-bank-solid.png': svg('<path d="M19 9a7 7 0 0 0-13.6 2H4v3h1.2A7 7 0 0 0 12 20h5a3 3 0 0 0 3-3v-2h2v-4h-3"/><circle cx="16" cy="11" r="0.6" fill="currentColor"/>'),
  'industry-solid.png': svg('<path d="M3 21V9l6 4V9l6 4V8l6 3v10"/><path d="M3 21h18"/>'),
  'diagram-project-solid.png': svg('<rect x="3" y="3" width="6" height="6"/><rect x="15" y="15" width="6" height="6"/><path d="M6 9v4h9v2"/>'),
  'truck-moving-solid.png': svg('<path d="M3 7h11v8H3z"/><path d="M14 10h4l3 3v2h-7"/><circle cx="7" cy="18" r="1.5"/><circle cx="18" cy="18" r="1.5"/>'),
  'screwdriver-wrench-solid.png': svg('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2-2z"/>'),
  'building-user-solid.png': svg('<path d="M4 21V5h10v16"/><path d="M14 9h6v12"/><path d="M8 9h2M8 13h2M8 17h2"/><circle cx="18" cy="13" r="1"/>'),
  'circle-check-solid.png': svg('<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>'),
  'shield-solid.png': svg('<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/>'),
  'message-solid.png': svg('<path d="M5 5h14v10H8l-3 3z"/>'),
  'file-solid.png': svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>'),
  'chart-pie-solid.png': svg('<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M12 3v9h9"/>'),
  'link-solid.png': svg('<path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1-.1l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1"/>'),
  'user-shield-solid.png': svg('<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a5 5 0 0 1 5-5h2"/><path d="M16 11.5 19.5 13v3c0 2-1.5 3.2-3.5 4-2-.8-3.5-2-3.5-4V13z"/>'),
  'cash-register-solid.png': svg('<rect x="4" y="8" width="16" height="11" rx="1"/><path d="M7 8V6h10v2M8 12h3M8 15h8"/>'),
  'hospital-solid.png': svg('<path d="M4 21V6h16v15"/><path d="M9 21v-6h6v6M12 8v6M9 11h6"/>'),
  'building-solid.png': svg('<path d="M5 21V4h10v17"/><path d="M15 9h4v12"/><path d="M8 8h2M8 12h2M8 16h2"/>'),
  'hotel-solid.png': svg('<path d="M4 20V6h8v14"/><path d="M12 11h8v9"/><path d="M7 10h2M7 14h2M16 14h2"/>'),
  'shirt-solid.png': svg('<path d="M8 4 4 7l2 3 2-1v11h8V9l2 1 2-3-4-3-2 2h-4z"/>'),
  'coins-solid.png': svg('<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7"/><path d="M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>'),
}

const FALLBACK = svg('<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>')

const DEFAULT_CARDS = [
  { card_title: 'Finance & Accounting', card_desc: 'Complete chart of accounts, journal entries, ledger, trial balance, P&L, balance sheet. Multi-currency, multi-company, cost center accounting.', card_tags: 'GL, AR/AP, Bank Recon', card_icon: '/files/dollar-sign-solid.png' },
  { card_title: 'HR & Payroll', card_desc: 'Employee master, attendance, leave management, payroll processing, salary structure, deductions, tax certificates, and ESS portal.', card_tags: 'Attendance, Leave, Payroll, ESS, Compliance', card_icon: '/files/user-group-solid.png' },
  { card_title: 'Sales & CRM', card_desc: 'Lead management, opportunity pipeline, quotation, sales order, delivery, invoice, and customer portal. Full sales cycle in one place.', card_tags: 'CRM, Quotation, Sales, Order, Pipeline', card_icon: '/files/cart-shopping-solid.png' },
  { card_title: 'Purchase Management', card_desc: 'Purchase requisition, RFQ, purchase order, goods receipt, supplier invoice, three-way matching, and supplier performance tracking.', card_tags: 'PR/PO, RFQ, 3-Way Match, Vendor', card_icon: '/files/credit-card-solid.png' },
  { card_title: 'Inventory & Warehouse', card_desc: 'Multi-warehouse, batch/serial tracking, item variants, stock valuation (FIFO/LIFO/Avg), stock aging, reorder levels, and cycle counting.', card_tags: 'Multi-WH, Batch/Serial, Valuation, Reorder', card_icon: '/files/warehouse-solid.png' },
  { card_title: 'Budgeting & Cost Control', card_desc: 'Annual and periodic budgets, cost center allocation, variance analysis, budget vs actuals dashboards, and approval-based spending controls.', card_tags: 'Budget, Cost Center, Variance', card_icon: '/files/piggy-bank-solid.png' },
]

const uid = useId()
const panelId = `${uid}-panel`
const overviewTitleId = `${uid}-overview`
const featuresTitleId = `${uid}-features`
const tabId = (idx) => `${uid}-tab-${idx}`

const v = computed(() => props.values || {})
const cards = computed(() => {
  const list = v.value.section_cards
  return Array.isArray(list) && list.length ? list : DEFAULT_CARDS
})

const isExpanded = ref(false)
const isMorphing = ref(false)
const activeIndex = ref(-1)
const transitionDirection = ref(1)
const scrollProgress = ref(0)
const failedIcons = ref(new Set())
const videoNoticeVisible = ref(false)
const videoPlaying = ref(false)

const trackRef = ref(null)
const headerRef = ref(null)
const navRef = ref(null)
const indicatorRef = ref(null)
const docWrapRef = ref(null)

const stickyTop = ref(70)
const stageDistance = ref(380)
const totalTravel = ref(0)
const trackHeight = ref(0)

const cardElements = new Map()
let morphTimeline = null
let scrollTween = null
let scrollFrame = 0
let isProgrammaticScroll = false
let savedScrollBehavior = null
let navResizeObserver = null

const activeCard = computed(() => (activeIndex.value >= 0 ? cards.value[activeIndex.value] || null : null))
const activeShowcase = computed(() =>
  activeCard.value ? getModuleShowcaseData(activeCard.value, activeIndex.value, cards.value.length) : null
)
const activeYoutubeId = computed(() => youtubeVideoId(activeShowcase.value?.video?.url || ''))

const { matrix: industryMatrix, ensureMatrix } = useIndustryMatrix()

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
  'supply chain': 'Supply Chain',
  'supply chain management': 'Supply Chain',
  'asset management': 'Asset Management',
  'pos & retail': 'POS & Retail',
  'point of sale': 'POS & Retail',
  healthcare: 'Healthcare',
  'real estate': 'Real Estate',
}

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
    .slice(0, 8)
    .map((row) => ({
      slug: row.slug,
      title: row.title,
      has_page: row.has_page,
      relevance: row.cells[canonical],
      href: industryHref(row),
    }))
})
const isLastModule = computed(() => isExpanded.value && activeIndex.value === cards.value.length - 1)
const panelTransitionName = computed(() =>
  transitionDirection.value >= 0 ? 'erp-mod-panel-forward' : 'erp-mod-panel-backward'
)

function moduleKey(card, index) {
  return String(card.name || card.card_title || index)
}

function useImageIcon(icon) {
  const name = String(icon || '').split('/').pop()
  return icon && String(icon).startsWith('/') && !ICONS[name] && !failedIcons.value.has(icon)
}

function markIconFailed(src) {
  if (!src || failedIcons.value.has(src)) return
  const next = new Set(failedIcons.value)
  next.add(src)
  failedIcons.value = next
}

function fallbackIcon(icon) {
  const name = String(icon || '').split('/').pop()
  return ICONS[name] || FALLBACK
}

function setCardRef(element, key) {
  if (element) cardElements.set(key, element)
  else cardElements.delete(key)
}

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function setInstantScrollMode(enabled) {
  const root = document.documentElement
  if (enabled) {
    if (savedScrollBehavior === null) {
      savedScrollBehavior = root.style.scrollBehavior || ''
    }
    root.style.scrollBehavior = 'auto'
  } else if (savedScrollBehavior !== null) {
    root.style.scrollBehavior = savedScrollBehavior
    savedScrollBehavior = null
  }
}

function jumpScrollInstant(top) {
  setInstantScrollMode(true)
  window.scrollTo(0, Math.max(0, top))
  requestAnimationFrame(() => {
    if (!isProgrammaticScroll) setInstantScrollMode(false)
  })
}

function measureStickyTop() {
  const nav = document.querySelector('.erp-nav-shell')
  stickyTop.value = nav ? Math.round(nav.getBoundingClientRect().height) : 0
}

function measureScrollStages() {
  const viewportStickyHeight = Math.max(360, window.innerHeight - stickyTop.value)
  const perStage = Math.round(Math.min(440, Math.max(260, viewportStickyHeight * 0.48)))
  const count = Math.max(cards.value.length, 1)
  stageDistance.value = perStage
  totalTravel.value = count * perStage
  trackHeight.value = viewportStickyHeight + totalTravel.value
}

function getTrackStart() {
  const track = trackRef.value
  if (!track) return 0
  return track.getBoundingClientRect().top + window.scrollY - stickyTop.value
}

function getStageScrollTop(index) {
  const clampedIdx = Math.min(cards.value.length - 1, Math.max(0, index))
  return Math.max(0, getTrackStart() + (clampedIdx + 0.5) * stageDistance.value)
}

function updateScrollProgressFromY(scrollY = window.scrollY) {
  if (!isExpanded.value || totalTravel.value <= 0) return
  const trackStart = getTrackStart()
  const raw = (scrollY - trackStart) / totalTravel.value
  scrollProgress.value = Math.min(1, Math.max(0, raw))
}

function centerHorizontalNavItem(index, instant = false) {
  const nav = navRef.value
  const card = cards.value[index]
  if (!nav || !card) return
  if (window.innerWidth > 900) return
  const btn = cardElements.get(moduleKey(card, index))
  if (!btn) return
  const left = btn.offsetLeft - (nav.clientWidth - btn.offsetWidth) / 2
  nav.scrollTo({
    left: Math.max(0, left),
    behavior: instant || reducedMotion() ? 'auto' : 'smooth',
  })
}

function updateNavIndicator(animate = true) {
  const nav = navRef.value
  const indicator = indicatorRef.value
  if (!nav || !indicator || !isExpanded.value || isMorphing.value || activeIndex.value < 0) return
  const card = cards.value[activeIndex.value]
  if (!card) return
  const btn = cardElements.get(moduleKey(card, activeIndex.value))
  if (!btn) return

  const x = btn.offsetLeft
  const y = btn.offsetTop
  const width = btn.offsetWidth
  const height = btn.offsetHeight

  if (!animate || reducedMotion()) {
    gsap.set(indicator, { x, y, width, height, autoAlpha: 1 })
  } else {
    gsap.to(indicator, {
      x,
      y,
      width,
      height,
      autoAlpha: 1,
      duration: 0.36,
      ease: 'power3.out',
      overwrite: 'auto',
    })
  }
}

function syncModuleToScroll() {
  if (!isExpanded.value || isMorphing.value || isProgrammaticScroll) return
  const track = trackRef.value
  const count = cards.value.length
  if (!track || !count || totalTravel.value <= 0) return

  const trackStart = getTrackStart()
  const raw = (window.scrollY - trackStart) / totalTravel.value
  const clamped = Math.min(1, Math.max(0, raw))
  scrollProgress.value = clamped

  const nextIndex = Math.min(count - 1, Math.floor(clamped * count))
  if (nextIndex !== activeIndex.value) {
    transitionDirection.value = nextIndex > activeIndex.value ? 1 : -1
    activeIndex.value = nextIndex
    videoNoticeVisible.value = false
    videoPlaying.value = false
  }
}

function handleScroll() {
  if (scrollFrame) return
  scrollFrame = window.requestAnimationFrame(() => {
    scrollFrame = 0
    syncModuleToScroll()
  })
}

function handleResize() {
  measureStickyTop()
  measureScrollStages()
  syncModuleToScroll()
  nextTick(() => updateNavIndicator(false))
}

function scrollToModule(targetIndex) {
  const count = cards.value.length
  if (!count) return
  const clampedIdx = Math.min(count - 1, Math.max(0, targetIndex))
  const targetY = getStageScrollTop(clampedIdx)
  if (clampedIdx === activeIndex.value && !isMorphing.value && Math.abs(window.scrollY - targetY) < 12) {
    return
  }

  transitionDirection.value = clampedIdx >= activeIndex.value ? 1 : -1
  if (clampedIdx !== activeIndex.value) {
    activeIndex.value = clampedIdx
    videoNoticeVisible.value = false
    videoPlaying.value = false
  }

  scrollTween?.kill()

  if (reducedMotion()) {
    jumpScrollInstant(targetY)
    updateScrollProgressFromY(targetY)
    return
  }

  isProgrammaticScroll = true
  setInstantScrollMode(true)
  const distance = Math.abs(window.scrollY - targetY)
  const duration = Math.min(0.75, Math.max(0.36, distance / 1800))

  scrollTween = gsap.to(window, {
    scrollTo: { y: targetY, autoKill: true },
    duration,
    ease: 'power3.inOut',
    onUpdate: () => {
      updateScrollProgressFromY(window.scrollY)
    },
    onComplete: () => {
      isProgrammaticScroll = false
      scrollTween = null
      setInstantScrollMode(false)
      updateScrollProgressFromY(targetY)
    },
    onAutoKill: () => {
      isProgrammaticScroll = false
      scrollTween = null
      setInstantScrollMode(false)
      syncModuleToScroll()
    },
    onInterrupt: () => {
      isProgrammaticScroll = false
      scrollTween = null
      setInstantScrollMode(false)
    },
  })
}

function captureCardGeometry() {
  const rects = []
  const paddings = []
  cards.value.forEach((card, index) => {
    const el = cardElements.get(moduleKey(card, index))
    if (el) {
      rects.push(el.getBoundingClientRect())
      const cs = window.getComputedStyle(el)
      paddings.push({
        paddingTop: parseFloat(cs.paddingTop) || 0,
        paddingRight: parseFloat(cs.paddingRight) || 0,
        paddingBottom: parseFloat(cs.paddingBottom) || 0,
        paddingLeft: parseFloat(cs.paddingLeft) || 0,
        borderRadius: parseFloat(cs.borderRadius) || 14,
      })
    } else {
      rects.push(null)
      paddings.push(null)
    }
  })
  return { rects, paddings }
}

function killActiveAnimations() {
  morphTimeline?.kill()
  morphTimeline = null
  scrollTween?.kill()
  scrollTween = null
  isProgrammaticScroll = false
  setInstantScrollMode(false)

  if (headerRef.value) gsap.killTweensOf(headerRef.value)
  if (docWrapRef.value) gsap.killTweensOf(docWrapRef.value)
  if (indicatorRef.value) gsap.killTweensOf(indicatorRef.value)
  cards.value.forEach((card, index) => {
    const el = cardElements.get(moduleKey(card, index))
    if (!el) return
    gsap.killTweensOf(el)
    const body = el.querySelector('.erp-mc-body')
    if (body) gsap.killTweensOf(body)
  })
}

async function selectModule(clickedIndex) {
  if (isExpanded.value) {
    if (!isMorphing.value) scrollToModule(clickedIndex)
    return
  }

  killActiveAnimations()

  const prevHeaderRect = headerRef.value?.getBoundingClientRect() || null
  const prevGeo = captureCardGeometry()

  isExpanded.value = true
  isMorphing.value = true
  activeIndex.value = clickedIndex
  transitionDirection.value = 1
  videoNoticeVisible.value = false
  videoPlaying.value = false

  measureStickyTop()
  measureScrollStages()
  await nextTick()

  const targetY = getStageScrollTop(clickedIndex)
  jumpScrollInstant(targetY)
  updateScrollProgressFromY(targetY)
  await nextTick()

  centerHorizontalNavItem(clickedIndex, true)

  if (reducedMotion()) {
    isMorphing.value = false
    await nextTick()
    updateNavIndicator(false)
    ScrollTrigger.refresh()
    return
  }

  const nextHeaderRect = headerRef.value?.getBoundingClientRect() || null
  const nextGeo = captureCardGeometry()
  const navEl = navRef.value
  const navHeight = navEl ? navEl.getBoundingClientRect().height : 0
  if (navEl && navHeight) navEl.style.minHeight = `${navHeight}px`

  const morphTargets = []
  const bodyTargets = []

  cards.value.forEach((card, index) => {
    const el = cardElements.get(moduleKey(card, index))
    const prevRect = prevGeo.rects[index]
    const nextRect = nextGeo.rects[index]
    const prevPad = prevGeo.paddings[index]
    const nextPad = nextGeo.paddings[index]
    if (!el || !prevRect || !nextRect || !prevPad || !nextPad) return

    gsap.set(el, {
      position: 'fixed',
      left: prevRect.left,
      top: prevRect.top,
      width: prevRect.width,
      height: prevRect.height,
      paddingTop: prevPad.paddingTop,
      paddingRight: prevPad.paddingRight,
      paddingBottom: prevPad.paddingBottom,
      paddingLeft: prevPad.paddingLeft,
      borderRadius: prevPad.borderRadius,
      margin: 0,
      zIndex: index === clickedIndex ? 60 : 52 - Math.abs(index - clickedIndex),
    })

    const body = el.querySelector('.erp-mc-body')
    if (body) {
      gsap.set(body, { opacity: 1, y: 0 })
      bodyTargets.push(body)
    }

    const delay = index === clickedIndex ? 0 : Math.min(0.18, Math.abs(index - clickedIndex) * 0.036)
    morphTargets.push({
      el,
      index,
      delay,
      nextRect,
      nextPad,
    })
  })

  if (indicatorRef.value) {
    gsap.set(indicatorRef.value, { autoAlpha: 0 })
  }

  const docEl = docWrapRef.value
  if (docEl) {
    gsap.set(docEl, { opacity: 0, x: 32, scale: 0.985 })
  }

  const tl = gsap.timeline({
    onComplete: () => {
      morphTargets.forEach(({ el }) => {
        gsap.set(el, { clearProps: 'all' })
        const body = el.querySelector('.erp-mc-body')
        if (body) gsap.set(body, { clearProps: 'all' })
      })
      if (headerRef.value) gsap.set(headerRef.value, { clearProps: 'transform,opacity' })
      if (docEl) gsap.set(docEl, { clearProps: 'transform,opacity' })
      if (navEl) navEl.style.minHeight = ''

      isMorphing.value = false
      morphTimeline = null

      nextTick(() => {
        syncModuleToScroll()
        updateNavIndicator(false)
        if (indicatorRef.value) {
          gsap.fromTo(indicatorRef.value, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.22, ease: 'power2.out' })
        }
        ScrollTrigger.refresh()
      })
    },
  })
  morphTimeline = tl

  if (headerRef.value && prevHeaderRect && nextHeaderRect) {
    const dy = Math.max(-140, Math.min(180, prevHeaderRect.top - nextHeaderRect.top))
    if (Math.abs(dy) > 1) {
      tl.fromTo(
        headerRef.value,
        { y: dy },
        { y: 0, duration: 0.58, ease: 'power3.out' },
        0
      )
    }
  }

  if (bodyTargets.length) {
    tl.to(
      bodyTargets,
      {
        opacity: 0,
        y: -8,
        duration: 0.2,
        ease: 'power2.out',
      },
      0
    )
  }

  morphTargets.forEach(({ el, index, delay, nextRect, nextPad }) => {
    tl.to(
      el,
      {
        left: nextRect.left,
        top: nextRect.top,
        width: nextRect.width,
        height: nextRect.height,
        paddingTop: nextPad.paddingTop,
        paddingRight: nextPad.paddingRight,
        paddingBottom: nextPad.paddingBottom,
        paddingLeft: nextPad.paddingLeft,
        borderRadius: nextPad.borderRadius,
        duration: index === clickedIndex ? 0.72 : 0.68,
        ease: 'power3.inOut',
      },
      delay
    )
  })

  if (docEl) {
    tl.to(
      docEl,
      {
        opacity: 1,
        x: 0,
        scale: 1,
        duration: 0.56,
        ease: 'power3.out',
      },
      0.26
    )
  }
}

async function collapseToGrid() {
  if (!isExpanded.value || isMorphing.value) return
  killActiveAnimations()

  const prevHeaderRect = headerRef.value?.getBoundingClientRect() || null
  const prevGeo = captureCardGeometry()

  isMorphing.value = true
  isExpanded.value = false
  activeIndex.value = -1
  scrollProgress.value = 0
  videoNoticeVisible.value = false
  videoPlaying.value = false

  await nextTick()
  const gridTop = Math.max(0, getTrackStart() - 28)
  jumpScrollInstant(gridTop)
  await nextTick()

  if (reducedMotion()) {
    isMorphing.value = false
    ScrollTrigger.refresh()
    return
  }

  const nextHeaderRect = headerRef.value?.getBoundingClientRect() || null
  const nextGeo = captureCardGeometry()
  const morphTargets = []
  const bodyTargets = []

  cards.value.forEach((card, index) => {
    const el = cardElements.get(moduleKey(card, index))
    const prevRect = prevGeo.rects[index]
    const nextRect = nextGeo.rects[index]
    const prevPad = prevGeo.paddings[index]
    const nextPad = nextGeo.paddings[index]
    if (!el || !prevRect || !nextRect || !prevPad || !nextPad) return

    gsap.set(el, {
      position: 'fixed',
      left: prevRect.left,
      top: prevRect.top,
      width: prevRect.width,
      height: prevRect.height,
      paddingTop: prevPad.paddingTop,
      paddingRight: prevPad.paddingRight,
      paddingBottom: prevPad.paddingBottom,
      paddingLeft: prevPad.paddingLeft,
      borderRadius: prevPad.borderRadius,
      margin: 0,
      overflow: 'hidden',
      zIndex: 52 - index,
    })

    const body = el.querySelector('.erp-mc-body')
    if (body) {
      gsap.set(body, { opacity: 0, y: 10 })
      bodyTargets.push(body)
    }

    morphTargets.push({ el, index, nextRect, nextPad })
  })

  const tl = gsap.timeline({
    onComplete: () => {
      morphTargets.forEach(({ el }) => {
        gsap.set(el, { clearProps: 'all' })
        const body = el.querySelector('.erp-mc-body')
        if (body) gsap.set(body, { clearProps: 'all' })
      })
      if (headerRef.value) gsap.set(headerRef.value, { clearProps: 'transform,opacity' })
      isMorphing.value = false
      morphTimeline = null
      ScrollTrigger.refresh()
    },
  })
  morphTimeline = tl

  if (headerRef.value && prevHeaderRect && nextHeaderRect) {
    const dy = Math.max(-140, Math.min(180, prevHeaderRect.top - nextHeaderRect.top))
    if (Math.abs(dy) > 1) {
      tl.fromTo(headerRef.value, { y: dy }, { y: 0, duration: 0.5, ease: 'power3.out' }, 0)
    }
  }

  morphTargets.forEach(({ el, index, nextRect, nextPad }) => {
    tl.to(
      el,
      {
        left: nextRect.left,
        top: nextRect.top,
        width: nextRect.width,
        height: nextRect.height,
        paddingTop: nextPad.paddingTop,
        paddingRight: nextPad.paddingRight,
        paddingBottom: nextPad.paddingBottom,
        paddingLeft: nextPad.paddingLeft,
        borderRadius: nextPad.borderRadius,
        duration: 0.56,
        ease: 'power3.inOut',
      },
      index * 0.025
    )
  })

  if (bodyTargets.length) {
    tl.to(
      bodyTargets,
      {
        opacity: 1,
        y: 0,
        duration: 0.28,
        ease: 'power2.out',
      },
      0.26
    )
  }
}

function stepModule(delta) {
  const next = activeIndex.value + delta
  if (next < 0 || next >= cards.value.length) return
  scrollToModule(next)
}

function handleNavKeydown(event, index) {
  let nextIndex = index
  if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
    nextIndex = (index + 1) % cards.value.length
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
    nextIndex = (index - 1 + cards.value.length) % cards.value.length
  } else if (event.key === 'Home') {
    nextIndex = 0
  } else if (event.key === 'End') {
    nextIndex = cards.value.length - 1
  } else {
    return
  }

  event.preventDefault()
  scrollToModule(nextIndex)
  nextTick(() => cardElements.get(moduleKey(cards.value[nextIndex], nextIndex))?.focus({ preventScroll: true }))
}

function handleVideoPlay() {
  if (!activeShowcase.value) return
  if (activeShowcase.value.video.hasVideo) {
    videoPlaying.value = true
  } else {
    videoNoticeVisible.value = !videoNoticeVisible.value
  }
}

watch(activeIndex, (next) => {
  if (!isExpanded.value || next < 0) return
  nextTick(() => {
    centerHorizontalNavItem(next)
    updateNavIndicator(true)
  })
})

watch(
  () => cards.value.length,
  () => {
    measureScrollStages()
    nextTick(() => updateNavIndicator(false))
  }
)

onMounted(() => {
  measureStickyTop()
  measureScrollStages()
  ensureMatrix().catch(() => {})
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('resize', handleResize)

  if (typeof ResizeObserver !== 'undefined') {
    navResizeObserver = new ResizeObserver(() => updateNavIndicator(false))
    if (navRef.value) navResizeObserver.observe(navRef.value)
  }
})

watch(navRef, (el, prev) => {
  if (!navResizeObserver) return
  if (prev) navResizeObserver.unobserve(prev)
  if (el) navResizeObserver.observe(el)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('resize', handleResize)
  window.cancelAnimationFrame(scrollFrame)
  navResizeObserver?.disconnect()
  killActiveAnimations()
})
</script>

<template>
  <div
    class="erp-container erp-section erp-mod-container"
    :class="{ 'erp-mod-container--active': isExpanded }"
    data-no-motion
  >
    <div
      ref="trackRef"
      class="erp-mod-cat-wrapper erp-mod-scroll-track"
      :class="{ 'erp-mod-scroll-track--active': isExpanded }"
      :style="{
        '--erp-module-sticky-top': `${stickyTop}px`,
        '--erp-mod-progress': scrollProgress,
        height: isExpanded ? `${trackHeight}px` : undefined,
      }"
    >
      <div class="erp-mod-sticky" :class="{ 'erp-mod-sticky--active': isExpanded }">
        <header ref="headerRef" class="erp-mod-cat-header">
          <div class="erp-mod-cat-heading-wrap">
            <span class="erp-mod-cat-kicker">MODULE SUITE</span>
            <h2 class="erp-mod-cat-title">{{ v.section_tag || 'Business Modules' }}</h2>
          </div>

          <div v-if="isExpanded" class="erp-mod-header-actions">
            <div class="erp-mod-header-progress" aria-hidden="true">
              <span class="erp-mod-header-count">
                {{ String(Math.max(activeIndex + 1, 1)).padStart(2, '0') }} / {{ String(cards.length).padStart(2, '0') }}
              </span>
              <span class="erp-mod-header-track"><i :style="{ transform: `scaleX(${scrollProgress})` }"></i></span>
            </div>

            <p class="erp-mod-scroll-hint">
              {{ isLastModule ? 'Continue scrolling' : 'Scroll to explore' }}
              <span aria-hidden="true">↓</span>
            </p>

            <button
              type="button"
              class="erp-mod-collapse-btn"
              aria-label="Return to module grid view"
              @click="collapseToGrid"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                <rect x="2" y="2" width="5" height="5" rx="1" />
                <rect x="9" y="2" width="5" height="5" rx="1" />
                <rect x="2" y="9" width="5" height="5" rx="1" />
                <rect x="9" y="9" width="5" height="5" rx="1" />
              </svg>
              <span>Grid View</span>
            </button>
          </div>
        </header>

        <div class="erp-mod-grid" :class="{ 'erp-mod-grid--expanded': isExpanded }">
          <aside class="erp-mod-nav-rail" :class="{ 'erp-mod-nav-rail--active': isExpanded }">
            <div v-if="isExpanded" class="erp-mod-rail-progress" aria-hidden="true">
              <span class="erp-mod-rail-progress-fill" :style="{ transform: `scaleY(${scrollProgress})` }"></span>
            </div>

            <div
              ref="navRef"
              class="erp-mod-navigation"
              :role="isExpanded ? 'tablist' : undefined"
              :aria-label="isExpanded ? `${v.section_tag || 'Business Modules'} navigation` : undefined"
            >
              <span v-if="isExpanded" ref="indicatorRef" class="erp-mod-nav-indicator" aria-hidden="true"></span>

              <button
                v-for="(card, idx) in cards"
                :id="isExpanded ? tabId(idx) : undefined"
                :key="moduleKey(card, idx)"
                :ref="(element) => setCardRef(element, moduleKey(card, idx))"
                type="button"
                class="erp-mod-card"
                :class="{
                  'erp-mod-card--nav': isExpanded,
                  'erp-mod-card--morphing': isMorphing,
                  'erp-mod-card--active': activeIndex === idx,
                }"
                :data-delay="idx * 100"
                :aria-label="isExpanded ? card.card_title : `Explore ${card.card_title}`"
                :aria-current="activeIndex === idx ? 'step' : undefined"
                :aria-expanded="isExpanded ? undefined : false"
                :aria-controls="isExpanded ? panelId : undefined"
                :role="isExpanded ? 'tab' : undefined"
                :aria-selected="isExpanded ? activeIndex === idx : undefined"
                :tabindex="isExpanded && activeIndex !== idx ? -1 : undefined"
                @click="selectModule(idx)"
                @keydown="isExpanded && handleNavKeydown($event, idx)"
              >
                <span v-if="!isExpanded" class="erp-mc-cue" aria-hidden="true">
                  Explore <b>↗</b>
                </span>

                <span class="erp-mc-head">
                  <span class="erp-mc-icon">
                    <img
                      v-if="useImageIcon(card.card_icon)"
                      :src="card.card_icon"
                      alt=""
                      @error="markIconFailed(card.card_icon)"
                    />
                    <span v-else v-html="fallbackIcon(card.card_icon)"></span>
                  </span>
                  <span class="erp-mod-nav-title-wrap">
                    <span v-if="isExpanded" class="erp-mod-nav-index">{{ String(idx + 1).padStart(2, '0') }}</span>
                    <span class="erp-mc-title">{{ card.card_title }}</span>
                  </span>
                  <span v-if="isExpanded" class="erp-mod-nav-arrow" aria-hidden="true">→</span>
                </span>

                <span class="erp-mc-body">
                  <span class="erp-mc-desc">{{ card.card_desc }}</span>
                  <span v-if="tagList(card.card_tags).length" class="erp-mc-tags">
                    <span v-for="(tag, tIdx) in tagList(card.card_tags)" :key="tIdx" class="erp-mc-tag">{{ tag }}</span>
                  </span>
                </span>
              </button>
            </div>

            <div v-if="isExpanded" class="erp-mod-nav-footer">
              <button
                type="button"
                class="erp-mod-step-btn"
                :disabled="activeIndex <= 0"
                aria-label="Previous module"
                @click="stepModule(-1)"
              >
                <span aria-hidden="true">↑</span> Prev
              </button>
              <span class="erp-mod-step-counter">
                {{ String(activeIndex + 1).padStart(2, '0') }} / {{ String(cards.length).padStart(2, '0') }}
              </span>
              <button
                type="button"
                class="erp-mod-step-btn"
                :disabled="activeIndex >= cards.length - 1"
                aria-label="Next module"
                @click="stepModule(1)"
              >
                Next <span aria-hidden="true">↓</span>
              </button>
            </div>
          </aside>

          <div
            v-if="activeShowcase"
            :id="panelId"
            ref="docWrapRef"
            class="erp-mod-documentation"
            role="tabpanel"
            :aria-labelledby="tabId(activeIndex)"
          >
            <Transition :name="panelTransitionName" mode="out-in">
              <article class="erp-mod-panel" :key="moduleKey(activeCard, activeIndex)">
                <header class="erp-mod-panel-header">
                  <div class="erp-mod-panel-heading">
                    <div class="erp-mod-panel-meta">
                      <span class="erp-mod-panel-kicker">
                        MODULE {{ activeShowcase.indexNumber }} / {{ activeShowcase.totalNumber }}
                      </span>
                      <span class="erp-mod-panel-status">
                        <i aria-hidden="true"></i>
                        INTERACTIVE SHOWCASE
                      </span>
                    </div>
                    <h3>{{ activeShowcase.title }}</h3>
                    <p class="erp-mod-intro-desc">{{ activeShowcase.shortIntro }}</p>
                  </div>

                  <div v-if="activeShowcase.tags.length" class="erp-mod-intro-tags" aria-label="Module capabilities">
                    <span v-for="tag in activeShowcase.tags" :key="tag" class="erp-mc-tag">{{ tag }}</span>
                  </div>
                </header>

                <div class="erp-mod-panel-content">
                  <div class="erp-mod-doc-column">
                    <div class="erp-mod-doc-block" role="region" :aria-labelledby="overviewTitleId">
                      <h4 :id="overviewTitleId"><span>01</span> Module Overview &amp; Business Purpose</h4>
                      <p>{{ activeShowcase.overview }}</p>
                      <div class="erp-mod-purpose-callout">
                        <strong>Primary Business Purpose</strong>
                        <p>{{ activeShowcase.businessPurpose }}</p>
                      </div>
                    </div>

                    <div class="erp-mod-doc-block erp-mod-features" role="region" :aria-labelledby="featuresTitleId">
                      <h4 :id="featuresTitleId"><span>02</span> Documentation &amp; Key Features</h4>
                      <p class="erp-mod-features-intro">{{ activeShowcase.documentationIntro }}</p>
                      <ul v-if="activeShowcase.features.length">
                        <li v-for="feature in activeShowcase.features" :key="feature.name">
                          <span class="erp-mod-feature-number">{{ feature.number }}</span>
                          <span class="erp-mod-feature-copy">
                            <strong>{{ feature.name }}</strong>
                            <small>{{ feature.description }}</small>
                          </span>
                        </li>
                      </ul>
                      <p v-else>Feature documentation will be added here.</p>
                    </div>

                    <div v-if="activeModuleIndustries.length" class="erp-mod-doc-block erp-mod-sectors" role="region" aria-label="Used across industries">
                      <h4><span>03</span> Used Across Industries</h4>
                      <div class="erp-mod-sector-pills">
                        <RouterLink
                          v-for="sector in activeModuleIndustries"
                          :key="sector.slug"
                          :to="sector.href"
                          class="erp-mod-sector-pill"
                        >
                          <span>{{ sector.title }}</span>
                          <small>{{ sector.relevance }}</small>
                        </RouterLink>
                      </div>
                      <RouterLink to="/industries#erpIndustryMatrix" class="erp-mod-sector-all">
                        View full Industry × Module matrix →
                      </RouterLink>
                    </div>
                  </div>

                  <div class="erp-mod-video" role="region" :aria-label="`${activeShowcase.title} video demonstration`">
                    <div class="erp-mod-video-screen" :class="{ 'is-playing': videoPlaying }">
                      <template v-if="videoPlaying && activeShowcase.video.hasVideo">
                        <iframe
                          v-if="activeYoutubeId"
                          class="erp-mod-video-embed"
                          :src="`https://www.youtube.com/embed/${activeYoutubeId}?autoplay=1&rel=0`"
                          :title="activeShowcase.video.title"
                          allow="autoplay; encrypted-media; picture-in-picture"
                          allowfullscreen
                        ></iframe>
                        <video
                          v-else
                          class="erp-mod-video-embed"
                          :src="activeShowcase.video.url"
                          :poster="activeShowcase.video.poster || undefined"
                          controls
                          autoplay
                          playsinline
                        ></video>
                      </template>

                      <template v-else>
                        <div class="erp-mod-video-stage-bg" aria-hidden="true">
                          <span class="erp-mod-video-orbit erp-mod-video-orbit--one"></span>
                          <span class="erp-mod-video-orbit erp-mod-video-orbit--two"></span>
                          <span class="erp-mod-video-watermark">
                            <img
                              v-if="useImageIcon(activeCard.card_icon)"
                              :src="activeCard.card_icon"
                              alt=""
                              @error="markIconFailed(activeCard.card_icon)"
                            />
                            <span v-else v-html="fallbackIcon(activeCard.card_icon)"></span>
                          </span>
                        </div>

                        <div class="erp-mod-video-topbar">
                          <span class="erp-mod-video-corner">VIDEO DEMONSTRATION</span>
                          <span class="erp-mod-video-pill">
                            {{ activeShowcase.video.hasVideo ? 'READY TO PLAY' : 'PLACEHOLDER' }}
                          </span>
                        </div>

                        <div class="erp-mod-video-center">
                          <button
                            type="button"
                            class="erp-mod-video-play"
                            :aria-label="
                              activeShowcase.video.hasVideo
                                ? `Play ${activeShowcase.title} walkthrough`
                                : `${activeShowcase.title} video demonstration placeholder`
                            "
                            @click="handleVideoPlay"
                          >
                            <span class="erp-mod-video-play-ring" aria-hidden="true"></span>
                            <span class="erp-mod-video-play-tri" aria-hidden="true"></span>
                          </button>

                          <p class="erp-mod-video-stage-title">{{ activeShowcase.video.title }}</p>
                          <p class="erp-mod-video-stage-sub">{{ activeShowcase.video.subtitle }}</p>
                        </div>

                        <div v-if="videoNoticeVisible" class="erp-mod-video-notice" role="status">
                          <p>
                            Video walkthrough slot is ready for <strong>{{ activeShowcase.title }}</strong>. Add a video
                            URL when your recording is prepared.
                          </p>
                          <button type="button" @click="videoNoticeVisible = false">Dismiss</button>
                        </div>

                        <div class="erp-mod-video-playerbar" aria-hidden="true">
                          <span class="erp-mod-video-time">00:00 / --:--</span>
                          <span class="erp-mod-video-scrubber"><i></i></span>
                          <span class="erp-mod-video-quality">1080P HD</span>
                        </div>
                      </template>
                    </div>

                    <div class="erp-mod-video-caption">
                      <span class="erp-mod-video-icon" aria-hidden="true">▶</span>
                      <div class="erp-mod-video-caption-text">
                        <strong>{{ activeShowcase.title }} Walkthrough</strong>
                        <small>{{
                          activeShowcase.video.hasVideo
                            ? 'Click play to watch the module demonstration'
                            : 'Dedicated container reserved for module product video'
                        }}</small>
                      </div>
                      <span class="erp-mod-video-duration">{{ activeShowcase.video.duration }}</span>
                    </div>
                  </div>
                </div>
              </article>
            </Transition>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.erp-mod-container {
  position: relative;
}

.erp-mod-container--active {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-width: none !important;
  margin-inline: 0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  padding-inline: clamp(18px, 3.6vw, 56px) !important;
}

.erp-mod-scroll-track--active {
  margin-bottom: 0 !important;
}

.erp-mod-sticky--active {
  position: sticky;
  top: var(--erp-module-sticky-top, 70px);
  z-index: 2;
  display: flex;
  height: calc(100vh - var(--erp-module-sticky-top, 70px));
  height: calc(100dvh - var(--erp-module-sticky-top, 70px));
  flex-direction: column;
  justify-content: center;
  padding-block: clamp(14px, 2.2vh, 28px);
}

.erp-mod-sticky--active .erp-mod-cat-header {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
  margin-bottom: clamp(12px, 2vh, 22px);
  padding-bottom: clamp(10px, 1.5vh, 16px);
  text-align: left;
}

.erp-mod-sticky--active .erp-mod-cat-heading-wrap {
  margin: 0;
}

.erp-mod-header-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}

.erp-mod-header-progress {
  display: flex;
  align-items: center;
  gap: 10px;
}

.erp-mod-header-count {
  color: var(--erp-text-soft);
  font-size: .72rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: .12em;
}

.erp-mod-header-track {
  position: relative;
  display: block;
  width: 72px;
  height: 3px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--erp-border);
}

.erp-mod-header-track i {
  display: block;
  width: 100%;
  height: 100%;
  transform-origin: left;
  background: var(--erp-accent-grad);
  transition: transform .12s linear;
}

.erp-mod-scroll-hint {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin: 0;
  padding: 5px 12px;
  border: 1px solid var(--erp-border);
  border-radius: 999px;
  background: color-mix(in srgb, var(--erp-surface) 80%, transparent);
  color: var(--erp-text-soft);
  font-size: .68rem;
  font-weight: 650;
  letter-spacing: .09em;
  text-transform: uppercase;
}

.erp-mod-scroll-hint span {
  color: var(--erp-accent-2);
  font-size: .95rem;
  line-height: 1;
}

.erp-mod-collapse-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 13px;
  border: 1px solid var(--erp-border);
  border-radius: 999px;
  background: color-mix(in srgb, var(--erp-surface-2) 72%, transparent);
  color: var(--erp-text);
  cursor: pointer;
  font-size: .72rem;
  font-weight: 650;
  letter-spacing: .04em;
  transition: border-color .22s ease, background .22s ease, color .22s ease, transform .22s ease;
}

.erp-mod-collapse-btn:hover,
.erp-mod-collapse-btn:focus-visible {
  border-color: var(--erp-border-2);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  transform: translateY(-1px);
  outline: none;
}

/* Initial card affordances */
.erp-mod-card:not(.erp-mod-card--nav) {
  cursor: pointer;
  text-align: left;
}

.erp-mc-cue {
  position: absolute;
  top: 18px;
  right: 20px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border: 1px solid color-mix(in srgb, var(--erp-border-2) 70%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--erp-surface-2) 85%, transparent);
  color: var(--erp-accent-2);
  font-size: .66rem;
  font-weight: 700;
  letter-spacing: .06em;
  text-transform: uppercase;
  opacity: 0;
  transform: translate(6px, -4px);
  transition: opacity .28s ease, transform .32s cubic-bezier(.16, 1, .3, 1), border-color .25s ease;
  pointer-events: none;
}

.erp-mc-cue b {
  font-weight: 700;
  transition: transform .28s ease;
}

.erp-mod-card:not(.erp-mod-card--nav):hover .erp-mc-cue,
.erp-mod-card:not(.erp-mod-card--nav):focus-visible .erp-mc-cue {
  opacity: 1;
  transform: translate(0, 0);
}

.erp-mod-card:not(.erp-mod-card--nav):hover .erp-mc-cue b {
  transform: translate(2px, -2px);
}

.erp-mod-card:not(.erp-mod-card--nav):focus-visible {
  outline: 2px solid var(--erp-accent-2);
  outline-offset: 2px;
}

.erp-mc-body {
  display: flex;
  min-height: 0;
  flex: 1 1 auto;
  flex-direction: column;
}

.erp-mod-nav-title-wrap {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  gap: 8px;
}

/* Expanded layout */
.erp-mod-nav-rail {
  display: contents;
}

.erp-mod-navigation {
  display: contents;
}

.erp-mod-grid--expanded.erp-mod-grid {
  display: grid;
  min-height: 0;
  flex: 1;
  max-width: 1480px;
  width: 100%;
  margin-inline: auto;
  grid-template-columns: minmax(260px, .27fr) minmax(0, .73fr);
  grid-template-rows: minmax(0, 1fr);
  gap: clamp(16px, 2.2vw, 34px);
  align-items: stretch;
}

.erp-mod-nav-rail--active {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 0;
  grid-column: 1;
  grid-row: 1;
  flex-direction: column;
  justify-content: center;
  align-self: center;
  max-height: 100%;
  padding: 14px 12px 14px 16px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  background:
    radial-gradient(circle at 12% 8%, color-mix(in srgb, var(--erp-accent) 9%, transparent), transparent 46%),
    linear-gradient(155deg, color-mix(in srgb, var(--erp-surface-elevated) 94%, transparent), color-mix(in srgb, var(--erp-surface) 84%, transparent));
  box-shadow: var(--erp-shadow-1);
}

.erp-mod-rail-progress {
  position: absolute;
  top: 18px;
  bottom: 58px;
  left: 7px;
  width: 2px;
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in srgb, var(--erp-border) 75%, transparent);
}

.erp-mod-rail-progress-fill {
  display: block;
  width: 100%;
  height: 100%;
  transform-origin: top;
  border-radius: inherit;
  background: var(--erp-accent-grad);
  box-shadow: 0 0 12px color-mix(in srgb, var(--erp-accent-2) 65%, transparent);
  transition: transform .1s linear;
}

.erp-mod-grid--expanded .erp-mod-navigation {
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 6px;
}

.erp-mod-nav-indicator {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 0;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  background: linear-gradient(
    112deg,
    color-mix(in srgb, var(--erp-accent) 14%, transparent),
    color-mix(in srgb, var(--erp-accent) 4%, transparent)
  );
  box-shadow:
    inset 3px 0 0 var(--erp-accent),
    0 10px 26px rgba(0, 0, 0, .2);
  pointer-events: none;
  opacity: 0;
}

[data-erp-theme='light'] .erp-mod-nav-indicator {
  box-shadow:
    inset 3px 0 0 var(--erp-accent),
    0 8px 20px rgba(15, 20, 12, .08);
}

.erp-mod-card--nav.erp-mod-card {
  position: relative;
  z-index: 1;
  display: flex;
  width: 100%;
  min-width: 0;
  min-height: 58px !important;
  height: auto !important;
  flex: none;
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
  padding: 10px 12px !important;
  border: 1px solid transparent !important;
  border-radius: 13px !important;
  background: transparent !important;
  box-shadow: none !important;
  color: var(--erp-text-soft);
  cursor: pointer;
  text-align: left;
  transition: color .24s ease, border-color .24s ease, background .24s ease !important;
}

.erp-mod-card--nav.erp-mod-card::before,
.erp-mod-card--nav.erp-mod-card::after {
  display: none !important;
}

.erp-mod-card--nav.erp-mod-card:hover:not(.erp-mod-card--active),
.erp-mod-card--nav.erp-mod-card:focus-visible:not(.erp-mod-card--active) {
  border-color: color-mix(in srgb, var(--erp-border) 90%, transparent) !important;
  background: color-mix(in srgb, var(--erp-surface) 75%, transparent) !important;
  color: var(--erp-text);
  transform: none !important;
  outline: none;
}

.erp-mod-card--nav.erp-mod-card--active,
.erp-mod-card--nav.erp-mod-card--active:hover {
  border-color: transparent !important;
  background: transparent !important;
  color: var(--erp-text);
  transform: none !important;
}

.erp-mod-card--nav.erp-mod-card--morphing.erp-mod-card {
  align-items: stretch !important;
  justify-content: flex-start !important;
  overflow: hidden !important;
  background: linear-gradient(
    145deg,
    color-mix(in srgb, var(--erp-surface-elevated) 96%, transparent),
    color-mix(in srgb, var(--erp-surface) 90%, transparent)
  ) !important;
  border: 1px solid var(--erp-border-2) !important;
  transition: none !important;
}

.erp-mod-card--nav.erp-mod-card--morphing.erp-mod-card--active {
  box-shadow: 0 22px 54px rgba(0, 0, 0, .35), 0 0 28px var(--erp-accent-glow) !important;
}

.erp-mod-card--nav .erp-mc-head {
  display: flex;
  width: 100%;
  flex-direction: row !important;
  align-items: center !important;
  gap: 11px !important;
  margin-bottom: 0 !important;
}

.erp-mod-card--nav .erp-mc-icon {
  display: grid;
  width: 36px;
  height: 36px;
  flex: none;
  place-items: center;
  margin: 0;
  border: 1px solid var(--erp-border);
  border-radius: 10px;
  background: color-mix(in srgb, var(--erp-surface-2) 78%, transparent);
  color: var(--erp-accent-hover);
  transition: border-color .28s ease, background .28s ease, color .28s ease, transform .3s cubic-bezier(.16, 1, .3, 1);
}

.erp-mod-card--nav:hover .erp-mc-icon {
  transform: scale(1.06);
  border-color: var(--erp-border-2);
  filter: none;
}

.erp-mod-card--nav.erp-mod-card--active .erp-mc-icon {
  border-color: var(--erp-border-2);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  transform: scale(1.04);
  box-shadow: 0 0 16px color-mix(in srgb, var(--erp-accent-2) 22%, transparent);
}

.erp-mod-nav-index {
  flex: none;
  color: var(--erp-text-faint);
  font-size: .64rem;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
  letter-spacing: .06em;
  transition: color .25s ease;
}

.erp-mod-card--active .erp-mod-nav-index {
  color: var(--erp-accent-2);
}

.erp-mod-card--nav .erp-mc-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: inherit;
  font-size: .86rem;
  font-weight: 650;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.erp-mod-nav-arrow {
  margin-left: auto;
  flex: none;
  color: var(--erp-accent-2);
  font-size: .85rem;
  opacity: 0;
  transform: translateX(-5px);
  transition: opacity .24s ease, transform .26s cubic-bezier(.16, 1, .3, 1);
}

.erp-mod-card--active .erp-mod-nav-arrow,
.erp-mod-card--nav:hover .erp-mod-nav-arrow {
  opacity: 1;
  transform: translateX(0);
}

.erp-mod-card--nav .erp-mc-body {
  display: none;
}

.erp-mod-card--morphing .erp-mc-body {
  position: absolute;
  top: 96px;
  right: 36px;
  left: 36px;
  display: flex;
  pointer-events: none;
}

.erp-mod-nav-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid color-mix(in srgb, var(--erp-border) 75%, transparent);
}

.erp-mod-step-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border: 1px solid var(--erp-border);
  border-radius: 9px;
  background: color-mix(in srgb, var(--erp-surface) 75%, transparent);
  color: var(--erp-text-soft);
  cursor: pointer;
  font-size: .68rem;
  font-weight: 650;
  transition: border-color .22s ease, color .22s ease, background .22s ease;
}

.erp-mod-step-btn:hover:not(:disabled),
.erp-mod-step-btn:focus-visible:not(:disabled) {
  border-color: var(--erp-border-2);
  background: var(--erp-tag-bg);
  color: var(--erp-text);
  outline: none;
}

.erp-mod-step-btn:disabled {
  opacity: .38;
  cursor: default;
}

.erp-mod-step-counter {
  color: var(--erp-text-faint);
  font-size: .68rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: .1em;
}

/* Right documentation & video panel */
.erp-mod-documentation {
  position: relative;
  min-width: 0;
  min-height: 0;
  grid-column: 2;
  grid-row: 1;
  overflow: hidden;
}

.erp-mod-panel {
  display: flex;
  height: 100%;
  min-height: 0;
  flex-direction: column;
  padding: clamp(18px, 2.2vw, 30px);
  overflow: hidden;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  background:
    radial-gradient(ellipse at 92% 4%, color-mix(in srgb, var(--erp-accent) 13%, transparent), transparent 42%),
    radial-gradient(ellipse at 8% 96%, color-mix(in srgb, var(--erp-accent-2) 7%, transparent), transparent 40%),
    linear-gradient(145deg, color-mix(in srgb, var(--erp-surface-elevated) 95%, transparent), color-mix(in srgb, var(--erp-surface) 88%, transparent));
  box-shadow: var(--erp-shadow-1);
}

.erp-mod-panel-header {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px 20px;
  padding-bottom: clamp(12px, 1.8vh, 18px);
  margin-bottom: clamp(14px, 2vh, 20px);
  border-bottom: 1px solid color-mix(in srgb, var(--erp-border) 80%, transparent);
}

.erp-mod-panel-heading {
  min-width: 0;
  flex: 1 1 360px;
}

.erp-mod-panel-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.erp-mod-panel-kicker,
.erp-mod-panel-status,
.erp-mod-video-corner,
.erp-mod-video-duration,
.erp-mod-video-pill {
  font-size: .64rem;
  font-weight: 750;
  letter-spacing: .13em;
  text-transform: uppercase;
}

.erp-mod-panel-kicker {
  color: var(--erp-accent-2);
}

.erp-mod-panel-status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--erp-text-faint);
}

.erp-mod-panel-status i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--erp-accent-2);
  box-shadow: 0 0 12px var(--erp-accent-2);
}

.erp-mod-panel-heading h3 {
  margin: 6px 0 6px;
  color: var(--erp-text);
  font-family: var(--erp-font-display);
  font-size: clamp(1.4rem, 2.25vw, 2.05rem);
  font-weight: 750;
  letter-spacing: -.04em;
  line-height: 1.12;
}

.erp-mod-intro-desc {
  max-width: 70ch;
  margin: 0;
  color: var(--erp-text-soft);
  font-size: .88rem;
  line-height: 1.55;
}

.erp-mod-intro-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  max-width: 360px;
}

.erp-mod-intro-tags .erp-mc-tag {
  font-size: .64rem;
  padding: 4px 10px;
}

.erp-mod-panel-content {
  display: grid;
  min-height: 0;
  flex: 1;
  grid-template-columns: minmax(0, .92fr) minmax(0, 1.08fr);
  gap: clamp(16px, 2vw, 26px);
  align-items: stretch;
}

.erp-mod-doc-column {
  display: flex;
  min-height: 0;
  flex-direction: column;
  gap: clamp(12px, 1.6vh, 18px);
  overflow-y: auto;
  padding-right: 4px;
  scrollbar-color: var(--erp-border-2) transparent;
  scrollbar-width: thin;
}

.erp-mod-doc-block {
  padding: 15px 17px;
  border: 1px solid color-mix(in srgb, var(--erp-border) 82%, transparent);
  border-radius: 15px;
  background: color-mix(in srgb, var(--erp-surface) 58%, transparent);
}

.erp-mod-doc-block h4 {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0 0 9px;
  color: var(--erp-text);
  font-size: .85rem;
  font-weight: 700;
}

.erp-mod-doc-block h4 > span,
.erp-mod-feature-number {
  color: var(--erp-accent-2);
  font-size: .66rem;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
  letter-spacing: .08em;
}

.erp-mod-doc-block > p {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: .8rem;
  line-height: 1.55;
}

.erp-mod-purpose-callout {
  margin-top: 11px;
  padding: 10px 12px;
  border-left: 2px solid var(--erp-accent-2);
  border-radius: 0 10px 10px 0;
  background: color-mix(in srgb, var(--erp-accent-2) 6%, transparent);
}

.erp-mod-purpose-callout strong {
  display: block;
  margin-bottom: 3px;
  color: var(--erp-text);
  font-size: .73rem;
  font-weight: 700;
  letter-spacing: .02em;
}

.erp-mod-purpose-callout p {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: .76rem;
  line-height: 1.48;
}

.erp-mod-features-intro {
  margin-bottom: 10px !important;
  color: var(--erp-text-faint) !important;
  font-size: .76rem !important;
}

.erp-mod-features ul {
  display: grid;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.erp-mod-features li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 9px 11px;
  border: 1px solid color-mix(in srgb, var(--erp-border) 72%, transparent);
  border-radius: 11px;
  background: color-mix(in srgb, var(--erp-bg-alt) 48%, transparent);
  transition: border-color .2s ease, background .2s ease;
}

[data-erp-theme='light'] .erp-mod-features li {
  background: color-mix(in srgb, var(--erp-surface) 92%, transparent);
}

.erp-mod-features li:hover {
  border-color: var(--erp-border-2);
}

.erp-mod-feature-number {
  padding-top: 2px;
  flex: none;
}

.erp-mod-feature-copy {
  min-width: 0;
}

.erp-mod-features li strong,
.erp-mod-features li small {
  display: block;
}

.erp-mod-features li strong {
  color: var(--erp-text);
  font-size: .79rem;
  font-weight: 650;
}

.erp-mod-features li small {
  margin-top: 3px;
  color: var(--erp-text-faint);
  font-size: .72rem;
  line-height: 1.42;
}

/* Large Video Demonstration Showcase */
.erp-mod-video {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  justify-content: center;
}

.erp-mod-video-screen {
  position: relative;
  display: flex;
  width: 100%;
  aspect-ratio: 16 / 9;
  min-height: 210px;
  max-height: calc(100% - 56px);
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  padding: clamp(14px, 2vw, 20px);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-lg);
  background:
    radial-gradient(ellipse at 50% 44%, color-mix(in srgb, var(--erp-accent) 12%, transparent), transparent 60%),
    linear-gradient(155deg, #0D100B, #050605 78%);
  box-shadow: 0 22px 54px rgba(0, 0, 0, .42), inset 0 1px 0 rgba(255, 255, 255, .05);
}

[data-erp-theme='light'] .erp-mod-video-screen {
  background:
    radial-gradient(ellipse at 50% 44%, color-mix(in srgb, var(--erp-accent) 18%, transparent), transparent 60%),
    linear-gradient(155deg, #171D12, #0B0E08 78%);
  box-shadow: 0 20px 46px rgba(15, 20, 12, .18), inset 0 1px 0 rgba(255, 255, 255, .08);
}

.erp-mod-video-screen.is-playing {
  padding: 0;
}

.erp-mod-video-embed {
  width: 100%;
  height: 100%;
  border: 0;
  object-fit: cover;
}

.erp-mod-video-stage-bg {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  pointer-events: none;
}

.erp-mod-video-stage-bg::before {
  position: absolute;
  inset: 0;
  content: '';
  background-image:
    linear-gradient(rgba(235, 240, 228, .04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(235, 240, 228, .04) 1px, transparent 1px);
  background-size: 32px 32px;
  mask-image: radial-gradient(circle at center, #000 32%, transparent 80%);
}

.erp-mod-video-orbit {
  position: absolute;
  border: 1px solid rgba(0, 192, 75, .18);
  border-radius: 50%;
}

.erp-mod-video-orbit--one {
  width: 240px;
  height: 240px;
  transform: scaleX(1.55) rotate(-22deg);
  animation: erp-video-orbit-one 24s linear infinite;
}

.erp-mod-video-orbit--two {
  width: 164px;
  height: 164px;
  border-color: rgba(235, 240, 228, .18);
  transform: scaleX(1.75) rotate(28deg);
  animation: erp-video-orbit-two 18s linear infinite reverse;
}

.erp-mod-video-watermark {
  opacity: .08;
  color: #F3F5EE;
  transform: scale(2.8);
}

.erp-mod-video-watermark img {
  width: 24px;
  height: 24px;
  filter: brightness(2);
}

.erp-mod-video-topbar,
.erp-mod-video-center,
.erp-mod-video-playerbar,
.erp-mod-video-notice {
  position: relative;
  z-index: 2;
}

.erp-mod-video-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.erp-mod-video-corner {
  color: rgba(243, 245, 238, .72);
  font-family: var(--erp-font-mono);
}

.erp-mod-video-pill {
  padding: 3px 9px;
  border: 1px solid rgba(0, 192, 75, .42);
  border-radius: var(--erp-radius-sm);
  background: rgba(0, 192, 75, .1);
  color: #00C04B;
  font-family: var(--erp-font-mono);
}

.erp-mod-video-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 10px;
  margin-block: auto;
}

.erp-mod-video-play {
  position: relative;
  display: grid;
  width: 70px;
  height: 70px;
  place-items: center;
  padding: 0;
  border: 1px solid rgba(0, 192, 75, .58);
  border-radius: 50%;
  background: rgba(0, 192, 75, .16);
  box-shadow: 0 0 36px rgba(0, 192, 75, .18);
  cursor: pointer;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  transition: transform .28s cubic-bezier(.16, 1, .3, 1), border-color .28s ease, box-shadow .28s ease, background .28s ease;
}

.erp-mod-video-play:hover,
.erp-mod-video-play:focus-visible {
  border-color: #00C04B;
  background: rgba(0, 192, 75, .28);
  box-shadow: 0 0 44px rgba(0, 192, 75, .28);
  transform: scale(1.07);
  outline: none;
}

.erp-mod-video-play-ring {
  position: absolute;
  inset: -8px;
  border: 1px solid rgba(0, 192, 75, .32);
  border-radius: 50%;
  animation: erp-video-pulse 2.8s ease-in-out infinite;
}

.erp-mod-video-play-tri {
  width: 0;
  height: 0;
  margin-left: 5px;
  border-top: 9px solid transparent;
  border-bottom: 9px solid transparent;
  border-left: 15px solid #00C04B;
}

.erp-mod-video-stage-title {
  margin: 2px 0 0;
  color: #F3F5EE;
  font-family: var(--erp-font-display);
  font-size: clamp(.88rem, 1.15vw, 1.04rem);
  font-weight: 700;
  letter-spacing: -.02em;
}

.erp-mod-video-stage-sub {
  max-width: 38ch;
  margin: 0;
  color: rgba(243, 245, 238, .66);
  font-size: .74rem;
  line-height: 1.4;
}

.erp-mod-video-notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  border: 1px solid rgba(0, 192, 75, .42);
  border-radius: var(--erp-radius-md);
  background: rgba(5, 6, 5, .92);
}

.erp-mod-video-notice p {
  margin: 0;
  color: #F3F5EE;
  font-size: .71rem;
  line-height: 1.35;
}

.erp-mod-video-notice button {
  flex: none;
  padding: 4px 9px;
  border: 1px solid rgba(255, 255, 255, .24);
  border-radius: var(--erp-radius-sm);
  background: transparent;
  color: #00C04B;
  cursor: pointer;
  font-size: .66rem;
  font-weight: 650;
}

.erp-mod-video-playerbar {
  display: flex;
  align-items: center;
  gap: 12px;
}

.erp-mod-video-time,
.erp-mod-video-quality {
  flex: none;
  color: rgba(243, 245, 238, .7);
  font-family: var(--erp-font-mono);
  font-size: .62rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: .08em;
}

.erp-mod-video-quality {
  color: #00C04B;
}

.erp-mod-video-scrubber {
  position: relative;
  flex: 1;
  height: 3px;
  border-radius: 999px;
  background: rgba(255, 255, 255, .16);
}

.erp-mod-video-scrubber i {
  position: relative;
  display: block;
  width: 24%;
  height: 100%;
  border-radius: inherit;
  background: #00C04B;
}

.erp-mod-video-scrubber i::after {
  position: absolute;
  top: 50%;
  right: -4px;
  width: 9px;
  height: 9px;
  content: '';
  border-radius: 50%;
  background: #F3F5EE;
  box-shadow: 0 0 8px #00C04B;
  transform: translateY(-50%);
}

.erp-mod-video-caption {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 4px 0;
}

.erp-mod-video-icon {
  display: grid;
  width: 34px;
  height: 34px;
  flex: none;
  place-items: center;
  border: 1px solid var(--erp-border);
  border-radius: 10px;
  background: color-mix(in srgb, var(--erp-surface-2) 70%, transparent);
  color: var(--erp-accent-2);
  font-size: .64rem;
}

.erp-mod-video-caption-text {
  min-width: 0;
  flex: 1;
}

.erp-mod-video-caption strong,
.erp-mod-video-caption small {
  display: block;
}

.erp-mod-video-caption strong {
  overflow: hidden;
  color: var(--erp-text);
  font-size: .8rem;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.erp-mod-video-caption small {
  margin-top: 2px;
  color: var(--erp-text-faint);
  font-size: .7rem;
}

.erp-mod-video-duration {
  flex: none;
  padding: 4px 10px;
  border: 1px solid var(--erp-border);
  border-radius: 999px;
  background: color-mix(in srgb, var(--erp-surface) 75%, transparent);
  color: var(--erp-text-soft);
}

/* Directional panel transitions */
.erp-mod-panel-forward-enter-active,
.erp-mod-panel-forward-leave-active,
.erp-mod-panel-backward-enter-active,
.erp-mod-panel-backward-leave-active {
  transition: opacity .26s ease, transform .36s cubic-bezier(.2, .85, .2, 1);
}

.erp-mod-panel-forward-leave-active,
.erp-mod-panel-backward-leave-active {
  position: absolute;
  inset: 0;
}

.erp-mod-panel-forward-leave-active .erp-mod-panel,
.erp-mod-panel-backward-leave-active .erp-mod-panel {
  height: 100%;
}

.erp-mod-panel-forward-enter-from {
  opacity: 0;
  transform: translateY(18px);
}

.erp-mod-panel-forward-leave-to {
  opacity: 0;
  transform: translateY(-14px);
}

.erp-mod-panel-backward-enter-from {
  opacity: 0;
  transform: translateY(-18px);
}

.erp-mod-panel-backward-leave-to {
  opacity: 0;
  transform: translateY(14px);
}

@keyframes erp-video-orbit-one {
  to { transform: scaleX(1.55) rotate(338deg); }
}

@keyframes erp-video-orbit-two {
  to { transform: scaleX(1.75) rotate(388deg); }
}

@keyframes erp-video-pulse {
  0%, 100% { transform: scale(.96); opacity: .45; }
  50% { transform: scale(1.1); opacity: .9; }
}

@media (max-width: 1120px) {
  .erp-mod-panel-content {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    gap: 14px;
    overflow-y: auto;
    padding-right: 4px;
  }

  .erp-mod-video {
    order: -1;
  }

  .erp-mod-doc-column {
    overflow: visible;
    padding-right: 0;
  }
}

@media (max-width: 900px) {
  .erp-mod-container--active {
    padding-inline: 18px !important;
  }

  .erp-mod-grid--expanded.erp-mod-grid {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    gap: 12px;
  }

  .erp-mod-nav-rail--active {
    grid-column: 1;
    grid-row: 1;
    align-self: stretch;
    padding: 8px;
  }

  .erp-mod-rail-progress,
  .erp-mod-nav-footer {
    display: none;
  }

  .erp-mod-grid--expanded .erp-mod-navigation {
    flex-direction: row;
    overflow-x: auto;
    gap: 6px;
    scrollbar-width: none;
  }

  .erp-mod-grid--expanded .erp-mod-navigation::-webkit-scrollbar {
    display: none;
  }

  .erp-mod-card--nav.erp-mod-card {
    width: auto;
    min-width: max-content;
    min-height: 46px !important;
    flex: none;
    padding: 7px 12px !important;
  }

  .erp-mod-card--nav .erp-mc-head {
    width: auto;
    gap: 8px;
  }

  .erp-mod-card--nav .erp-mc-icon {
    width: 30px;
    height: 30px;
  }

  .erp-mod-card--nav .erp-mc-title {
    font-size: .8rem;
  }

  .erp-mod-documentation {
    grid-column: 1;
    grid-row: 2;
  }
}

@media (max-width: 640px) {
  .erp-mod-container--active {
    padding-inline: 14px !important;
  }

  .erp-mod-sticky--active {
    justify-content: flex-start;
    padding-block: 12px;
  }

  .erp-mod-sticky--active .erp-mod-cat-header {
    gap: 8px 12px;
    margin-bottom: 10px;
    padding-bottom: 10px;
  }

  .erp-mod-sticky--active .erp-mod-cat-title {
    font-size: 1.32rem;
  }

  .erp-mod-header-progress,
  .erp-mod-scroll-hint {
    display: none;
  }

  .erp-mod-panel {
    padding: 15px;
  }

  .erp-mod-panel-header {
    gap: 8px;
    margin-bottom: 12px;
    padding-bottom: 10px;
  }

  .erp-mod-panel-heading h3 {
    font-size: 1.25rem;
  }

  .erp-mod-intro-desc {
    font-size: .8rem;
  }

  .erp-mod-intro-tags {
    display: none;
  }

  .erp-mod-video-screen {
    min-height: 175px;
  }

  .erp-mod-video-play {
    width: 56px;
    height: 56px;
  }

  .erp-mod-video-stage-sub {
    display: none;
  }

  .erp-mod-card--morphing .erp-mc-body {
    top: 76px;
    right: 20px;
    left: 20px;
  }
}

@media (max-height: 680px) and (min-width: 901px) {
  .erp-mod-sticky--active {
    padding-block: 10px;
  }

  .erp-mod-sticky--active .erp-mod-cat-header {
    margin-bottom: 10px;
    padding-bottom: 8px;
  }

  .erp-mod-card--nav.erp-mod-card {
    min-height: 48px !important;
    padding: 7px 10px !important;
  }

  .erp-mod-panel {
    padding: 16px 20px;
  }

  .erp-mod-panel-header {
    margin-bottom: 12px;
    padding-bottom: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-mod-panel-forward-enter-active,
  .erp-mod-panel-forward-leave-active,
  .erp-mod-panel-backward-enter-active,
  .erp-mod-panel-backward-leave-active,
  .erp-mod-nav-arrow,
  .erp-mc-cue,
  .erp-mod-header-track i,
  .erp-mod-rail-progress-fill,
  .erp-mod-card--nav .erp-mc-icon {
    transition-duration: .01ms !important;
  }

  .erp-mod-video-orbit,
  .erp-mod-video-play-ring {
    animation: none !important;
  }
}

.erp-mod-sector-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.erp-mod-sector-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-size: 0.78rem;
  font-weight: 500;
  text-decoration: none;
  transition: border-color 150ms ease, color 150ms ease;
}

.erp-mod-sector-pill small {
  color: var(--erp-accent-2);
  font-family: var(--erp-font-mono);
  font-size: 0.68rem;
  font-weight: 600;
}

.erp-mod-sector-pill:hover {
  border-color: var(--erp-accent-2);
  color: var(--erp-accent-2);
}

.erp-mod-sector-all {
  display: inline-block;
  margin-top: 12px;
  color: var(--erp-accent-2);
  font-size: 0.8rem;
  font-weight: 600;
  text-decoration: none;
}

.erp-mod-sector-all:hover {
  text-decoration: underline;
}
</style>
