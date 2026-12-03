<script>
const playedDemoIds = new Set()
</script>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Film,
  GripVertical,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-vue-next'
import { youtubeVideoId } from '../sectionHelpers'
import CustomizationDemos from './CustomizationDemos.vue'
import WorkflowDemos from './WorkflowDemos.vue'
import DataAnalyticsDemos from './DataAnalyticsDemos.vue'
import CollaborationDemos from './CollaborationDemos.vue'
import PrintFormatStudioDemo from './demos/PrintFormatStudioDemo.vue'
import ReportDesignerStudioDemo from './demos/ReportDesignerStudioDemo.vue'

const props = defineProps({
  showcase: { type: Object, required: true },
})

const PILLAR_COMPONENTS = {
  customization: CustomizationDemos,
  workflow: WorkflowDemos,
  data: DataAnalyticsDemos,
  collaboration: CollaborationDemos,
}

const DEMO_OVERRIDES = {
  'print-formats': PrintFormatStudioDemo,
  'report-designer': ReportDesignerStudioDemo,
}

const AUTO_STEP_MS = 2200
const DRAG_STEP_MS = 2000

const activeTab = ref('demo')
const resetSeed = ref(0)
const isExpanded = ref(false)
const tourOpen = ref(false)
const tourStepIdx = ref(0)
const autoPlay = ref(false)

const stageColRef = ref(null)
const bodyRef = ref(null)
const demoCompRef = ref(null)

const spotRect = ref(null)
const cursorState = ref({
  visible: false,
  x: 24,
  y: 24,
  clicking: false,
  dragging: false,
  dragChip: '',
  label: '',
  flipX: false,
})

const isVisibleInViewport = ref(false)

let timers = []
let autoAdvanceTimer = null
let entryTimer = null
let measureFrame = 0
let intersectionObserver = null
let bodyResizeObserver = null

const tourSteps = computed(() => props.showcase?.demo?.tourSteps || [])
const currentTourStep = computed(
  () => tourSteps.value[Math.min(tourStepIdx.value, Math.max(tourSteps.value.length - 1, 0))] || null
)
const activeStepDurationMs = computed(() =>
  currentTourStep.value?.dropSelector ? DRAG_STEP_MS : AUTO_STEP_MS
)
const hasChoreography = computed(() => tourSteps.value.some((s) => Boolean(s.actionKey)))

const activeDemoComponent = computed(
  () =>
    DEMO_OVERRIDES[props.showcase?.demo?.id] ||
    PILLAR_COMPONENTS[props.showcase?.demo?.pillar] ||
    CustomizationDemos
)
const activeYoutubeId = computed(() => youtubeVideoId(props.showcase?.media?.videoUrl || ''))

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function addTimer(fn, ms) {
  const id = setTimeout(fn, ms)
  timers.push(id)
  return id
}

function clearChoreographyTimers() {
  for (const id of timers) clearTimeout(id)
  timers = []
  if (autoAdvanceTimer) {
    clearTimeout(autoAdvanceTimer)
    autoAdvanceTimer = null
  }
  cancelAnimationFrame(measureFrame)
}

function computeFlipX(x) {
  return x > (bodyRef.value?.clientWidth || 640) * 0.58
}

function hideCursor() {
  cursorState.value = {
    ...cursorState.value,
    visible: false,
    clicking: false,
    dragging: false,
    dragChip: '',
    flipX: false,
  }
}

function resolveElement(selectorList) {
  if (!bodyRef.value) return null
  for (const sel of selectorList) {
    if (!sel) continue
    const el = bodyRef.value.querySelector(sel)
    if (el && el.offsetWidth > 0 && el.offsetHeight > 0) return el
  }
  return null
}

function coordsInBody(el) {
  const bodyEl = bodyRef.value
  if (!bodyEl || !el || el.offsetWidth === 0 || el.offsetHeight === 0) return null
  const bRect = bodyEl.getBoundingClientRect()
  const eRect = el.getBoundingClientRect()
  return {
    top: eRect.top - bRect.top + bodyEl.scrollTop,
    left: eRect.left - bRect.left + bodyEl.scrollLeft,
    width: eRect.width,
    height: eRect.height,
  }
}

function scrollIntoBody(el) {
  const bodyEl = bodyRef.value
  if (!bodyEl || !el || el.offsetWidth === 0 || el.offsetHeight === 0) return
  const bRect = bodyEl.getBoundingClientRect()
  const eRect = el.getBoundingClientRect()
  const relTop = eRect.top - bRect.top + bodyEl.scrollTop
  const relBottom = relTop + eRect.height
  const viewTop = bodyEl.scrollTop
  const viewBottom = viewTop + bodyEl.clientHeight
  const pad = 14
  const isTall = eRect.height > bodyEl.clientHeight - pad * 2

  let nextTop = viewTop
  if (isTall) {
    // For tall elements (e.g., A4 print sheet), only scroll if its visible top isn't in view
    if (relTop > viewBottom - 96 || relBottom < viewTop + 96) {
      nextTop = Math.max(0, relTop - pad)
    }
  } else if (relTop < viewTop + pad) {
    nextTop = Math.max(0, relTop - pad)
  } else if (relBottom > viewBottom - pad) {
    nextTop = Math.max(0, relBottom - bodyEl.clientHeight + pad)
  }

  if (Math.abs(nextTop - viewTop) > 4) {
    bodyEl.scrollTo({
      top: nextTop,
      behavior: reducedMotion() ? 'auto' : 'smooth',
    })
  }
}

function spotElementBox(el, shouldScroll = false) {
  if (!tourOpen.value || activeTab.value !== 'demo' || !bodyRef.value || !el) {
    spotRect.value = null
    return
  }

  if (shouldScroll) {
    scrollIntoBody(el)
  }

  const apply = () => {
    const bodyEl = bodyRef.value
    const box = coordsInBody(el)
    if (!bodyEl || !box) {
      spotRect.value = null
      return
    }
    const maxVisibleHeight = Math.max(48, bodyEl.clientHeight - 16)
    const top = Math.max(2, box.top - 4)
    const height =
      box.height + 8 > maxVisibleHeight
        ? Math.min(box.height + 8, Math.max(72, bodyEl.scrollTop + bodyEl.clientHeight - top - 8))
        : box.height + 8
    spotRect.value = {
      top,
      left: Math.max(2, box.left - 4),
      width: box.width + 8,
      height,
    }
  }

  cancelAnimationFrame(measureFrame)
  measureFrame = requestAnimationFrame(apply)
  if (shouldScroll) addTimer(apply, 220)
}

function measureSpotTarget(targetKey, shouldScroll = false) {
  if (!tourOpen.value || activeTab.value !== 'demo' || !bodyRef.value || !targetKey) {
    spotRect.value = null
    return
  }

  const el = resolveElement([
    `[data-tour="${targetKey}"]`,
    targetKey === 'pf-palette' ? '.erp-pfd-mobile-tabs' : '',
  ])
  spotElementBox(el, shouldScroll)
}

function scheduleAutoAdvance(clamped, delayMs) {
  autoAdvanceTimer = setTimeout(() => {
    if (!autoPlay.value || !tourOpen.value) return
    if (clamped >= tourSteps.value.length - 1) {
      finishTourCleanly()
    } else {
      executeStep(clamped + 1, true)
    }
  }, delayMs)
}

function executeStep(idx, shouldAutoAdvance = autoPlay.value) {
  clearChoreographyTimers()
  if (!tourOpen.value || activeTab.value !== 'demo') return

  const clamped = Math.max(0, Math.min(tourSteps.value.length - 1, idx))
  tourStepIdx.value = clamped
  const step = tourSteps.value[clamped]
  if (!step) return

  if (!step.actionKey || reducedMotion()) {
    hideCursor()
    measureSpotTarget(step.target, true)
    if (shouldAutoAdvance) scheduleAutoAdvance(clamped, AUTO_STEP_MS)
    return
  }

  const actionEl = resolveElement([
    step.actionSelector ? `[data-tour-action="${step.actionSelector}"]` : '',
    `[data-tour="${step.target}"]`,
    step.target === 'pf-palette' ? '.erp-pfd-mobile-tabs' : '',
  ])

  const dropEl = step.dropSelector
    ? resolveElement([`[data-tour-drop="${step.dropSelector}"]`])
    : null

  if (actionEl) {
    scrollIntoBody(actionEl)
  }

  // Phase 1: Glide Ghost Cursor to action control or drag source
  addTimer(() => {
    const srcBox = coordsInBody(actionEl)
    if (srcBox) {
      const nx = Math.round(srcBox.left + Math.min(srcBox.width * 0.52, srcBox.width - 10))
      const ny = Math.round(srcBox.top + srcBox.height * 0.55)
      cursorState.value = {
        visible: true,
        x: nx,
        y: ny,
        clicking: false,
        dragging: false,
        dragChip: '',
        label: step.cursorLabel || step.title,
        flipX: computeFlipX(nx),
      }
    } else {
      hideCursor()
    }
    measureSpotTarget(step.target, false)
  }, 50)

  if (dropEl) {
    // Drag-and-drop choreography: grab chip -> spotlight visible drop zone -> glide -> drop
    addTimer(() => {
      if (!tourOpen.value) return
      cursorState.value = {
        ...cursorState.value,
        clicking: true,
        dragging: true,
        dragChip: step.dragChipLabel || step.title,
      }
      const bodyEl = bodyRef.value
      const dstNow = coordsInBody(dropEl)
      if (
        bodyEl &&
        dstNow &&
        (dstNow.top > bodyEl.scrollTop + bodyEl.clientHeight - 72 ||
          dstNow.top + dstNow.height < bodyEl.scrollTop + 48)
      ) {
        scrollIntoBody(dropEl)
      }
      spotElementBox(dropEl, false)
    }, 440)

    addTimer(() => {
      if (!tourOpen.value) return
      const bodyEl = bodyRef.value
      const dstBox = coordsInBody(dropEl)
      if (bodyEl && dstBox) {
        const visTop = Math.max(dstBox.top, bodyEl.scrollTop + 20)
        const visBottom = Math.min(dstBox.top + dstBox.height, bodyEl.scrollTop + bodyEl.clientHeight - 36)
        const span = Math.max(24, visBottom - visTop)
        const nx = Math.round(dstBox.left + dstBox.width * 0.45)
        const ny = Math.round(visTop + Math.min(span * 0.45, 84))
        cursorState.value = {
          ...cursorState.value,
          clicking: false,
          x: nx,
          y: ny,
          flipX: computeFlipX(nx),
        }
      } else {
        cursorState.value = { ...cursorState.value, clicking: false }
      }
      spotElementBox(dropEl, false)
    }, 600)

    addTimer(async () => {
      if (!tourOpen.value) return
      cursorState.value = {
        ...cursorState.value,
        dragging: false,
        dragChip: '',
        clicking: true,
      }
      demoCompRef.value?.runTourAction?.(step.actionKey)
      await nextTick()
      spotElementBox(dropEl, false)
    }, 1080)

    addTimer(() => {
      if (!tourOpen.value) return
      cursorState.value = { ...cursorState.value, clicking: false }
      spotElementBox(dropEl, false)
    }, 1340)

    if (shouldAutoAdvance) scheduleAutoAdvance(clamped, DRAG_STEP_MS)
    return
  }

  // Standard click choreography: click pulse -> trigger real demo action -> release
  addTimer(async () => {
    if (!tourOpen.value) return
    cursorState.value = { ...cursorState.value, clicking: true }
    demoCompRef.value?.runTourAction?.(step.actionKey)
    await nextTick()
    measureSpotTarget(step.target, false)
  }, 440)

  addTimer(() => {
    if (!tourOpen.value) return
    cursorState.value = { ...cursorState.value, clicking: false }
    measureSpotTarget(step.target, false)
  }, 720)

  if (shouldAutoAdvance) scheduleAutoAdvance(clamped, AUTO_STEP_MS)
}

async function startLiveTour(withAutoPlay = true, resetDemoFirst = false) {
  clearChoreographyTimers()
  if (entryTimer) {
    clearTimeout(entryTimer)
    entryTimer = null
  }
  if (resetDemoFirst) {
    resetSeed.value += 1
    await nextTick()
  }
  tourStepIdx.value = 0
  tourOpen.value = true
  autoPlay.value = withAutoPlay
  await nextTick()
  executeStep(0, withAutoPlay)
}

function finishTourCleanly() {
  clearChoreographyTimers()
  autoPlay.value = false
  hideCursor()
  spotRect.value = null
  tourOpen.value = false
  demoCompRef.value?.runTourAction?.('finish')
}

function stopTourKeepState() {
  clearChoreographyTimers()
  autoPlay.value = false
  hideCursor()
  spotRect.value = null
  tourOpen.value = false
}

function handleUserTakeover() {
  if (!tourOpen.value && !cursorState.value.visible && !autoPlay.value) return
  clearChoreographyTimers()
  autoPlay.value = false
  hideCursor()
  spotRect.value = null
}

function toggleAutoPlay() {
  if (autoPlay.value) {
    clearChoreographyTimers()
    autoPlay.value = false
    hideCursor()
  } else {
    const startAt = tourStepIdx.value >= tourSteps.value.length - 1 ? 0 : tourStepIdx.value
    autoPlay.value = true
    executeStep(startAt, true)
  }
}

function selectTourStep(idx) {
  autoPlay.value = false
  executeStep(idx, false)
}

function nextTourStep() {
  autoPlay.value = false
  if (tourStepIdx.value >= tourSteps.value.length - 1) {
    finishTourCleanly()
  } else {
    executeStep(tourStepIdx.value + 1, false)
  }
}

function prevTourStep() {
  autoPlay.value = false
  if (tourStepIdx.value > 0) {
    executeStep(tourStepIdx.value - 1, false)
  }
}

function maybeAutoStartTour() {
  const demoId = props.showcase?.demo?.id
  if (
    !demoId ||
    !isVisibleInViewport.value ||
    activeTab.value !== 'demo' ||
    !hasChoreography.value ||
    reducedMotion() ||
    playedDemoIds.has(demoId) ||
    tourOpen.value
  ) {
    return
  }

  if (entryTimer) clearTimeout(entryTimer)
  entryTimer = setTimeout(() => {
    if (!isVisibleInViewport.value || activeTab.value !== 'demo' || playedDemoIds.has(demoId)) return
    playedDemoIds.add(demoId)
    startLiveTour(true, false)
  }, 350)
}

watch(
  () => [props.showcase?.demo?.id, props.showcase?.media?.hasMedia, props.showcase?.media?.preferred],
  async () => {
    clearChoreographyTimers()
    if (entryTimer) {
      clearTimeout(entryTimer)
      entryTimer = null
    }
    const media = props.showcase?.media
    activeTab.value = media?.hasMedia && media?.preferred === 'media' ? 'media' : 'demo'
    resetSeed.value = 0
    tourStepIdx.value = 0
    tourOpen.value = false
    autoPlay.value = false
    hideCursor()
    spotRect.value = null

    await nextTick()
    maybeAutoStartTour()
  },
  { immediate: true }
)

watch(isExpanded, () => {
  if (tourOpen.value) {
    nextTick(() => measureSpotTarget(currentTourStep.value?.target, false))
  }
})

watch(bodyRef, (el, prev) => {
  if (!bodyResizeObserver) return
  if (prev) bodyResizeObserver.unobserve(prev)
  if (el) bodyResizeObserver.observe(el)
})

function resetSandbox() {
  stopTourKeepState()
  resetSeed.value += 1
}

function toggleExpand() {
  isExpanded.value = !isExpanded.value
}

function closeExpand() {
  isExpanded.value = false
}

function onKeydown(e) {
  if (e.key === 'Escape' && isExpanded.value) {
    isExpanded.value = false
  }
}

function handleResize() {
  if (tourOpen.value) measureSpotTarget(currentTourStep.value?.target, false)
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', handleResize)

  if (typeof IntersectionObserver !== 'undefined' && stageColRef.value) {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting)
        isVisibleInViewport.value = visible
        if (visible) {
          maybeAutoStartTour()
        } else if (!isExpanded.value && (autoPlay.value || cursorState.value.visible)) {
          clearChoreographyTimers()
          autoPlay.value = false
          hideCursor()
          spotRect.value = null
        }
      },
      { threshold: 0.35 }
    )
    intersectionObserver.observe(stageColRef.value)
  } else {
    isVisibleInViewport.value = true
    maybeAutoStartTour()
  }

  if (typeof ResizeObserver !== 'undefined') {
    bodyResizeObserver = new ResizeObserver(() => {
      if (tourOpen.value) measureSpotTarget(currentTourStep.value?.target, false)
    })
    if (bodyRef.value) bodyResizeObserver.observe(bodyRef.value)
  }
})

onBeforeUnmount(() => {
  clearChoreographyTimers()
  if (entryTimer) clearTimeout(entryTimer)
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', handleResize)
  intersectionObserver?.disconnect()
  bodyResizeObserver?.disconnect()
})
</script>

<template>
  <div
    ref="stageColRef"
    class="erp-ws-col"
    role="region"
    :aria-label="`${showcase.title} interactive walkthrough`"
  >
    <Teleport to="body" :disabled="!isExpanded">
      <div
        :class="{ 'erp-ws-modal-backdrop': isExpanded }"
        @click.self="isExpanded && closeExpand()"
      >
        <div class="erp-ws-card" :class="{ 'is-expanded': isExpanded }">
          <header class="erp-ws-topbar">
            <div class="erp-ws-status">
              <span class="erp-ws-dot" :class="{ 'is-media': activeTab === 'media' }" aria-hidden="true"></span>
              <span class="erp-ws-kicker">
                {{ activeTab === 'media' ? 'WALKTHROUGH CLIP' : 'TRY IT LIVE' }}
              </span>
              <span class="erp-ws-badge">{{ showcase.demo.badge }}</span>
            </div>

            <div class="erp-ws-actions">
              <div v-if="showcase.media.hasMedia" class="erp-ws-mode-switch" role="group" aria-label="Walkthrough mode">
                <button
                  type="button"
                  class="erp-ws-mode-btn"
                  :class="{ active: activeTab === 'demo' }"
                  @click="activeTab = 'demo'"
                >
                  Interactive Demo
                </button>
                <button
                  type="button"
                  class="erp-ws-mode-btn"
                  :class="{ active: activeTab === 'media' }"
                  @click="activeTab = 'media'"
                >
                  <Film :size="12" aria-hidden="true" />
                  <span>Watch Clip</span>
                </button>
              </div>

              <button
                v-if="activeTab === 'demo' && tourSteps.length"
                type="button"
                class="erp-ws-action-btn"
                :class="{ 'is-active': tourOpen }"
                @click="tourOpen ? stopTourKeepState() : startLiveTour(true, hasChoreography)"
              >
                <Compass :size="12" aria-hidden="true" />
                <span>{{ tourOpen ? 'Stop Tour' : 'Replay Tour' }}</span>
              </button>

              <button
                v-if="activeTab === 'demo'"
                type="button"
                class="erp-ws-action-btn"
                aria-label="Reset interactive demo"
                @click="resetSandbox"
              >
                <RotateCcw :size="12" aria-hidden="true" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                class="erp-ws-action-btn is-primary-btn"
                :aria-label="isExpanded ? 'Exit fullscreen workbench' : 'Open full studio view'"
                @click="toggleExpand"
              >
                <Minimize2 v-if="isExpanded" :size="12" aria-hidden="true" />
                <Maximize2 v-else :size="12" aria-hidden="true" />
                <span>{{ isExpanded ? 'Close' : 'Full Studio' }}</span>
              </button>
            </div>
          </header>

          <!-- Zero-CLS Unified Guidance & Live Action Bar -->
          <div
            v-if="activeTab === 'demo'"
            class="erp-ws-guide-bar"
            :class="{ 'is-touring': tourOpen && currentTourStep }"
            role="region"
            aria-label="Live interactive walkthrough"
          >
            <template v-if="tourOpen && currentTourStep">
              <Transition name="erp-ws-step-fade" mode="out-in">
                <div :key="`${showcase.demo.id}-${tourStepIdx}`" class="erp-ws-tour-copy">
                  <span class="erp-ws-tour-step">
                    STEP {{ String(tourStepIdx + 1).padStart(2, '0') }} / {{ String(tourSteps.length).padStart(2, '0') }}
                  </span>
                  <strong>{{ currentTourStep.title }}</strong>
                  <span v-if="autoPlay" class="erp-ws-live-pill">LIVE DEMO</span>
                  <span v-if="autoPlay" class="erp-ws-takeover-hint">Click anywhere to take control</span>
                  <p>{{ currentTourStep.text }}</p>
                </div>
              </Transition>

              <div class="erp-ws-tour-controls">
                <button
                  type="button"
                  class="erp-ws-tour-btn"
                  :class="{ 'is-playing': autoPlay }"
                  :aria-pressed="autoPlay"
                  @click="toggleAutoPlay"
                >
                  <Pause v-if="autoPlay" :size="11" aria-hidden="true" />
                  <Play v-else :size="11" aria-hidden="true" />
                  <span>{{ autoPlay ? 'Pause' : 'Play' }}</span>
                </button>

                <div class="erp-ws-tour-dots" aria-label="Tour step progress">
                  <button
                    v-for="(st, sIdx) in tourSteps"
                    :key="st.title"
                    type="button"
                    class="erp-ws-tour-dot"
                    :class="{ active: sIdx === tourStepIdx }"
                    :aria-label="`Go to step ${sIdx + 1}`"
                    @click="selectTourStep(sIdx)"
                  ></button>
                </div>

                <button
                  type="button"
                  class="erp-ws-tour-btn"
                  :disabled="tourStepIdx === 0"
                  @click="prevTourStep"
                >
                  <ChevronLeft :size="12" aria-hidden="true" />
                  <span>Prev</span>
                </button>

                <button type="button" class="erp-ws-tour-btn is-next" @click="nextTourStep">
                  <span>{{ tourStepIdx >= tourSteps.length - 1 ? 'Try Yourself' : 'Next' }}</span>
                  <ChevronRight v-if="tourStepIdx < tourSteps.length - 1" :size="12" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  class="erp-ws-tour-close"
                  aria-label="Close tour guide"
                  @click="stopTourKeepState"
                >
                  <X :size="13" />
                </button>
              </div>

              <div v-if="autoPlay" class="erp-ws-autoplay-track" aria-hidden="true">
                <i :key="`ap-${tourStepIdx}`" :style="{ animationDuration: `${activeStepDurationMs}ms` }"></i>
              </div>
            </template>

            <div v-else class="erp-ws-idle-guide">
              <p class="erp-ws-prompt">
                <Sparkles :size="13" aria-hidden="true" />
                <span>{{ showcase.demo.taskPrompt }}</span>
              </p>

              <button
                v-if="tourSteps.length"
                type="button"
                class="erp-ws-tour-btn is-next"
                @click="startLiveTour(true, hasChoreography)"
              >
                <Play :size="11" aria-hidden="true" />
                <span>Watch Guided Tour</span>
              </button>
            </div>
          </div>

          <div ref="bodyRef" class="erp-ws-body" @pointerdown.capture="handleUserTakeover">
            <component
              :is="activeDemoComponent"
              v-if="activeTab === 'demo'"
              ref="demoCompRef"
              :key="`${showcase.demo.id}-${resetSeed}`"
              :demo-id="showcase.demo.id"
            />

            <div v-else class="erp-ws-media">
              <img
                v-if="showcase.media.hasGif"
                :src="showcase.media.gifUrl"
                :alt="`${showcase.title} walkthrough recording`"
                class="erp-ws-media-el"
              />
              <iframe
                v-else-if="activeYoutubeId"
                class="erp-ws-media-el"
                :src="`https://www.youtube.com/embed/${activeYoutubeId}?autoplay=1&mute=1&rel=0`"
                :title="showcase.media.title"
                allow="encrypted-media; picture-in-picture"
                allowfullscreen
              ></iframe>
              <video
                v-else
                class="erp-ws-media-el"
                :src="showcase.media.videoUrl"
                :poster="showcase.media.poster || undefined"
                controls
                autoplay
                muted
                playsinline
              ></video>
            </div>

            <!-- Animated Non-Blocking Spotlight Ring -->
            <div
              v-if="tourOpen && activeTab === 'demo' && spotRect"
              class="erp-ws-spot-ring"
              :style="{
                transform: `translate3d(${spotRect.left}px, ${spotRect.top}px, 0)`,
                width: `${spotRect.width}px`,
                height: `${spotRect.height}px`,
              }"
              aria-hidden="true"
            ></div>

            <!-- Animated Ghost Cursor Performing Live Actions -->
            <div
              v-if="cursorState.visible && activeTab === 'demo'"
              class="erp-ws-ghost-cursor"
              :class="{
                'is-clicking': cursorState.clicking,
                'is-dragging': cursorState.dragging,
                'is-flip-x': cursorState.flipX,
              }"
              :style="{
                transform: `translate3d(${cursorState.x}px, ${cursorState.y}px, 0)`,
              }"
              aria-hidden="true"
            >
              <span class="erp-ws-click-ripple"></span>
              <svg class="erp-ws-cursor-svg" width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4.5 3.5L19.5 11.5L12.8 13.8L10.5 20.5L4.5 3.5Z"
                  fill="var(--erp-accent)"
                  stroke="#ffffff"
                  stroke-width="1.8"
                  stroke-linejoin="round"
                />
              </svg>
              <div class="erp-ws-cursor-stack">
                <span v-if="cursorState.dragging && cursorState.dragChip" class="erp-ws-drag-chip">
                  <GripVertical :size="11" aria-hidden="true" />
                  <span>{{ cursorState.dragChip }}</span>
                </span>
                <span v-if="cursorState.label" class="erp-ws-cursor-pill">{{ cursorState.label }}</span>
              </div>
            </div>
          </div>

          <footer class="erp-ws-footer">
            <span class="erp-ws-footer-note">Interactive sandbox · changes stay local</span>

            <div class="erp-ws-footer-links">
              <RouterLink to="/request-a-demo" class="erp-ws-demo-link" @click="isExpanded && closeExpand()">
                <span>Book full demo</span>
                <ArrowUpRight :size="13" aria-hidden="true" />
              </RouterLink>
            </div>
          </footer>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.erp-ws-col {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.erp-ws-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(7, 11, 9, 0.72);
  backdrop-filter: blur(6px);
}

.erp-ws-card {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-bg-alt);
  box-shadow: var(--erp-shadow-sm);
}

.erp-ws-card.is-expanded {
  width: min(1240px, calc(100vw - 32px));
  max-height: calc(100dvh - 32px);
  box-shadow: var(--erp-shadow-md);
}

.erp-ws-topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 9px 14px;
  border-bottom: 1px solid var(--erp-border);
  background: var(--erp-surface);
}

.erp-ws-status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.erp-ws-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--erp-success);
  box-shadow: 0 0 8px color-mix(in srgb, var(--erp-success) 60%, transparent);
}

.erp-ws-dot.is-media {
  background: var(--erp-accent-2);
}

.erp-ws-kicker {
  color: var(--erp-accent-2);
  font-family: var(--erp-font-mono);
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.erp-ws-badge {
  padding: 2px 7px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-family: var(--erp-font-mono);
  font-size: 0.67rem;
  font-weight: 600;
}

.erp-ws-actions {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.erp-ws-mode-switch {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
}

.erp-ws-mode-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--erp-text-soft);
  font-size: 0.69rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-ws-mode-btn.active {
  background: var(--erp-surface);
  color: var(--erp-accent-2);
}

.erp-ws-action-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: 0.69rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
}

.erp-ws-action-btn:hover,
.erp-ws-action-btn.is-active {
  border-color: var(--erp-tag-border);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-ws-action-btn.is-primary-btn {
  border-color: var(--erp-tag-border);
  color: var(--erp-accent-2);
}

/* Guided Tour & Zero-CLS Guidance Bar */
.erp-ws-guide-bar {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
  min-height: 52px;
  padding: 9px 14px 11px;
  border-bottom: 1px solid var(--erp-border);
  background: var(--erp-surface);
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.erp-ws-guide-bar.is-touring {
  border-bottom-color: var(--erp-tag-border);
  background: var(--erp-tag-bg);
}

.erp-ws-idle-guide {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
  width: 100%;
}

.erp-ws-tour-copy {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  flex: 1;
  min-width: 240px;
}

.erp-ws-tour-step {
  color: var(--erp-accent-2);
  font-family: var(--erp-font-mono);
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.erp-ws-tour-copy strong {
  color: var(--erp-text);
  font-size: 0.76rem;
  font-weight: 700;
}

.erp-ws-live-pill {
  padding: 1px 6px;
  border-radius: var(--erp-radius-pill);
  background: var(--erp-accent);
  color: var(--erp-on-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.58rem;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.erp-ws-takeover-hint {
  color: var(--erp-text-faint);
  font-size: 0.65rem;
  font-weight: 500;
}

.erp-ws-tour-copy p {
  margin: 0;
  flex-basis: 100%;
  color: var(--erp-text-soft);
  font-size: 0.72rem;
  line-height: 1.4;
}

.erp-ws-tour-controls {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.erp-ws-tour-dots {
  display: inline-flex;
  gap: 4px;
  margin-inline: 4px;
}

.erp-ws-tour-dot {
  width: 6px;
  height: 6px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--erp-border-2);
  cursor: pointer;
  transition: width 0.2s ease, background-color 0.2s ease;
}

.erp-ws-tour-dot.active {
  width: 14px;
  border-radius: 999px;
  background: var(--erp-accent-2);
}

.erp-ws-tour-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: 0.68rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-ws-tour-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.erp-ws-tour-btn.is-playing {
  border-color: var(--erp-accent-2);
  color: var(--erp-accent-2);
}

.erp-ws-tour-btn.is-next {
  border-color: var(--erp-accent);
  background: var(--erp-accent);
  color: var(--erp-on-accent);
}

.erp-ws-tour-close {
  display: grid;
  place-items: center;
  padding: 3px;
  border: 0;
  background: transparent;
  color: var(--erp-text-soft);
  cursor: pointer;
}

.erp-ws-autoplay-track {
  position: absolute;
  inset: auto 0 0 0;
  height: 2px;
  background: color-mix(in srgb, var(--erp-accent-2) 20%, transparent);
}

.erp-ws-autoplay-track i {
  display: block;
  width: 0%;
  height: 100%;
  background: var(--erp-accent-2);
  animation-name: erp-ws-autoplay-fill;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}

/* Compact default inline preview vs unrestricted fullscreen modal */
.erp-ws-body {
  position: relative;
  flex: 1;
  min-width: 0;
  max-height: 440px;
  padding: 12px 14px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.erp-ws-card.is-expanded .erp-ws-body {
  max-height: none;
  padding: 14px;
}

/* Animated Non-Blocking Spotlight Ring */
.erp-ws-spot-ring {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 15;
  box-sizing: border-box;
  border: 2px solid var(--erp-accent-2);
  border-radius: var(--erp-radius-md);
  background: color-mix(in srgb, var(--erp-accent-2) 5%, transparent);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--erp-accent-2) 18%, transparent);
  pointer-events: none;
  transition:
    transform 0.36s cubic-bezier(0.22, 1, 0.36, 1),
    width 0.36s cubic-bezier(0.22, 1, 0.36, 1),
    height 0.36s cubic-bezier(0.22, 1, 0.36, 1);
  animation: erp-ws-ring-pulse 2s ease-in-out infinite;
}

/* Animated Ghost Cursor */
.erp-ws-ghost-cursor {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 25;
  display: inline-flex;
  align-items: flex-start;
  gap: 4px;
  pointer-events: none;
  transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}

.erp-ws-cursor-svg {
  filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.35));
  transition: transform 0.14s ease;
}

.erp-ws-ghost-cursor.is-clicking .erp-ws-cursor-svg {
  transform: scale(0.84);
}

.erp-ws-ghost-cursor.is-dragging .erp-ws-cursor-svg {
  transform: scale(0.9);
}

.erp-ws-click-ripple {
  position: absolute;
  top: -8px;
  left: -8px;
  width: 24px;
  height: 24px;
  border: 2px solid var(--erp-accent-2);
  border-radius: 50%;
  opacity: 0;
}

.erp-ws-ghost-cursor.is-clicking .erp-ws-click-ripple {
  animation: erp-ws-click-burst 0.45s ease-out forwards;
}

.erp-ws-cursor-stack {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  margin-top: 12px;
}

.erp-ws-ghost-cursor.is-flip-x .erp-ws-cursor-stack {
  position: absolute;
  top: 14px;
  right: 20px;
  margin-top: 0;
  align-items: flex-end;
}

.erp-ws-drag-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border: 1.5px solid var(--erp-accent-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: 0.71rem;
  font-weight: 700;
  white-space: nowrap;
  box-shadow:
    0 10px 24px rgba(0, 0, 0, 0.28),
    0 0 0 3px color-mix(in srgb, var(--erp-accent-2) 18%, transparent);
  transform: rotate(-2deg);
}

.erp-ws-drag-chip svg {
  color: var(--erp-accent-2);
}

.erp-ws-cursor-pill {
  padding: 4px 9px;
  border: 1px solid var(--erp-accent);
  border-radius: var(--erp-radius-pill);
  background: var(--erp-accent);
  color: var(--erp-on-accent);
  font-size: 0.67rem;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.24);
}

.erp-ws-media {
  overflow: hidden;
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  aspect-ratio: 16 / 10;
}

.erp-ws-media-el {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  object-fit: cover;
}

.erp-ws-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
  padding: 8px 14px;
  border-top: 1px solid var(--erp-border);
  background: var(--erp-surface);
}

.erp-ws-prompt {
  display: flex;
  flex: 1;
  min-width: 220px;
  align-items: center;
  gap: 7px;
  margin: 0;
  color: var(--erp-text-soft);
  font-size: 0.72rem;
  line-height: 1.4;
}

.erp-ws-prompt svg {
  flex: none;
  color: var(--erp-accent-2);
}

.erp-ws-footer-note {
  color: var(--erp-text-faint);
  font-size: 0.7rem;
}

.erp-ws-footer-links {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  margin-left: auto;
}

.erp-ws-demo-link {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 4px;
  color: var(--erp-accent-2);
  font-size: 0.72rem;
  font-weight: 600;
  text-decoration: none;
}

.erp-ws-demo-link:hover {
  text-decoration: underline;
}

/* Transitions & Animations */
.erp-ws-step-fade-enter-active,
.erp-ws-step-fade-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.erp-ws-step-fade-enter-from {
  opacity: 0;
  transform: translateX(8px);
}

.erp-ws-step-fade-leave-to {
  opacity: 0;
  transform: translateX(-8px);
}

@keyframes erp-ws-ring-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--erp-accent-2) 18%, transparent);
  }
  50% {
    box-shadow: 0 0 0 7px color-mix(in srgb, var(--erp-accent-2) 28%, transparent);
  }
}

@keyframes erp-ws-click-burst {
  0% {
    transform: scale(0.5);
    opacity: 0.95;
  }
  100% {
    transform: scale(1.85);
    opacity: 0;
  }
}

@keyframes erp-ws-autoplay-fill {
  from {
    width: 0%;
  }
  to {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-ws-guide-bar,
  .erp-ws-spot-ring,
  .erp-ws-ghost-cursor,
  .erp-ws-cursor-svg,
  .erp-ws-step-fade-enter-active,
  .erp-ws-step-fade-leave-active,
  .erp-ws-tour-dot {
    transition: none;
  }

  .erp-ws-spot-ring,
  .erp-ws-click-ripple,
  .erp-ws-autoplay-track i {
    animation: none;
  }
}
</style>
