<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowDown, Check, Layers, PackageCheck, Play, ShieldCheck } from 'lucide-vue-next'
import { gsap } from 'gsap'
import { registerScrollTrigger } from '@/lib/scrollTriggerRegistry'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import { formatStepNum } from './sectionHelpers.js'
import {
  JOURNEY_TRACKS,
  normalizeJourneySteps,
  normalizeTrackId,
  resolveStepForTrack,
} from '@/utils/journeyProcess.js'

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin)
registerScrollTrigger(ScrollTrigger)

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const uid = useId()
const route = useRoute()
const router = useRouter()

const v = computed(() => props.values || {})
const normalizedSteps = computed(() => normalizeJourneySteps(v.value.process_steps))

const activeTrack = ref(normalizeTrackId(route?.query?.track))
const activeStepIdx = ref(0)
const journeyVideoUrl = `${import.meta.env.BASE_URL}videos/go-live-journey.mp4`
const journeyVideoRef = ref(null)
const journeyVideoPlaying = ref(false)
const journeyVideoDuration = ref('')
const journeyVideoError = ref('')

const panelsStageRef = ref(null)
const tabRefs = ref([])

let railCtx = null
let stepTriggers = []
let stepObserver = null
let journeyVideoObserver = null

const activeTrackMeta = computed(
  () => JOURNEY_TRACKS.find((t) => t.id === activeTrack.value) || JOURNEY_TRACKS[0]
)

const stepsByTrack = computed(() => ({
  ready: normalizedSteps.value.map((s) => resolveStepForTrack(s, 'ready')),
  custom: normalizedSteps.value.map((s) => resolveStepForTrack(s, 'custom')),
}))

const sharedOpeningStep = computed(
  () => normalizedSteps.value.find((step) => step.scope === 'shared' && Number(step.serial_number) === 1) || null
)
const sharedClosingStep = computed(
  () => normalizedSteps.value.find((step) => step.scope === 'shared' && Number(step.serial_number) === 8) || null
)
const trackSteps = computed(() => normalizedSteps.value.filter((step) => step.scope === 'track'))

const currentResolvedStep = computed(() => {
  const list = stepsByTrack.value[activeTrack.value] || []
  return list[activeStepIdx.value] || list[0] || null
})

function tabDomId(trackId) {
  return `${uid}-tab-${trackId}`
}

function stepDomId(trackId, idx) {
  return `journey-${trackId}-step-${idx + 1}`
}

function formatVideoDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return ''
  const totalSeconds = Math.floor(seconds)
  const minutes = Math.floor(totalSeconds / 60)
  const remainingSeconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${remainingSeconds}`
}

function handleJourneyVideoMetadata(event) {
  journeyVideoDuration.value = formatVideoDuration(event.currentTarget.duration)
}

function handleJourneyVideoPlay() {
  journeyVideoError.value = ''
  journeyVideoPlaying.value = true
}

async function playJourneyVideo() {
  const video = journeyVideoRef.value
  if (!video) return

  journeyVideoError.value = ''
  if (video.ended) video.currentTime = 0
  journeyVideoPlaying.value = true

  try {
    await video.play()
  } catch (error) {
    journeyVideoPlaying.value = false
    journeyVideoError.value = 'Video playback could not start. Please try again.'
    console.error('Could not start the go-live journey video.', error)
  }
}

function handleJourneyVideoEnded() {
  journeyVideoPlaying.value = false
  if (journeyVideoRef.value) journeyVideoRef.value.currentTime = 0
}

function handleJourneyVideoError() {
  journeyVideoPlaying.value = false
  journeyVideoError.value = 'The go-live journey video could not be loaded.'
}

function setupJourneyVideoAutoplay() {
  const video = journeyVideoRef.value
  if (!video || typeof IntersectionObserver === 'undefined') return

  journeyVideoObserver = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting || !video.paused || video.ended) return
      video.muted = true
      video.play().catch((error) => {
        if (error.name === 'NotAllowedError' || error.name === 'AbortError') return
        journeyVideoError.value = 'Video playback could not start. Please use the play button to try again.'
        console.error('Could not autoplay the go-live journey video.', error)
      })
    },
    { threshold: 0.25 }
  )
  journeyVideoObserver.observe(video)
}

function setTabRef(el, idx) {
  if (el) tabRefs.value[idx] = el
}

function syncQueryTrack(trackId) {
  if (!router || !route) return
  if (route.query?.track === trackId) return
  router.replace({ query: { ...route.query, track: trackId } }).catch(() => {})
}

async function selectTrack(nextTrack, options = {}) {
  const normalized = normalizeTrackId(nextTrack)
  if (normalized === activeTrack.value) return

  const anchorIndex =
    typeof options.anchorIdx === 'number' ? options.anchorIdx : activeStepIdx.value
  let previousViewportOffset = null

  if (options.preserveScroll !== false && panelsStageRef.value) {
    const currentStepEl = panelsStageRef.value.querySelector(
      `[data-step-index="${anchorIndex}"]`
    )
    if (currentStepEl) {
      const rect = currentStepEl.getBoundingClientRect()
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        previousViewportOffset = rect.top
      }
    }
  }

  activeTrack.value = normalized
  syncQueryTrack(normalized)

  await nextTick()

  if (previousViewportOffset !== null && panelsStageRef.value) {
    const nextStepEl = panelsStageRef.value.querySelector(
      `[data-step-index="${anchorIndex}"]`
    )
    if (nextStepEl) {
      const nextTop = nextStepEl.getBoundingClientRect().top
      const delta = nextTop - previousViewportOffset
      if (Math.abs(delta) > 2) {
        window.scrollBy({ top: delta, behavior: 'instant' })
      }
    }
  }

  bindActivePanelStepTracking()
  ScrollTrigger.refresh()
}

function handleTabKeydown(event, idx) {
  const total = JOURNEY_TRACKS.length
  let nextIdx = -1

  if (event.key === 'ArrowRight') nextIdx = (idx + 1) % total
  else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + total) % total
  else if (event.key === 'Home') nextIdx = 0
  else if (event.key === 'End') nextIdx = total - 1

  if (nextIdx === -1) return
  event.preventDefault()

  const targetTrack = JOURNEY_TRACKS[nextIdx]
  if (!targetTrack) return
  tabRefs.value[nextIdx]?.focus()
  selectTrack(targetTrack.id)
}

function scrollToStep(idx) {
  const stage = panelsStageRef.value
  if (!stage) return
  const stepEl = stage.querySelector(`[data-step-index="${idx}"]`)
  if (!stepEl) return
  activeStepIdx.value = idx
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const scrollMargin = Number.parseFloat(getComputedStyle(stepEl).scrollMarginBlockStart) || 0
  const scrollPadding =
    Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart) || 0
  const targetY = Math.max(
    0,
    window.scrollY + stepEl.getBoundingClientRect().top - scrollMargin - scrollPadding
  )

  gsap.killTweensOf(window, 'scrollTo')
  gsap.to(window, {
    duration: prefersReduced ? 0 : 0.65,
    ease: 'power2.out',
    overwrite: 'auto',
    scrollTo: { y: targetY, autoKill: true },
  })
}

function clearStepTracking() {
  stepTriggers.forEach((t) => t.kill())
  stepTriggers = []
  stepObserver?.disconnect()
  stepObserver = null
  railCtx?.revert()
  railCtx = null
}

function bindActivePanelStepTracking() {
  clearStepTracking()
  const stage = panelsStageRef.value
  if (!stage) return

  const timelineEl = stage.querySelector('.erp-etep-journey-flow')
  const fillEl = stage.querySelector('.erp-etep-rail-fill')
  const items = Array.from(stage.querySelectorAll('[data-step-index]'))
  if (!items.length) return

  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (prefersReduced || typeof ScrollTrigger === 'undefined') {
    if (fillEl) gsap.set(fillEl, { scaleY: 1 })
    stepObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const foundIdx = items.indexOf(entry.target)
            if (foundIdx !== -1) activeStepIdx.value = foundIdx
          }
        }
      },
      { rootMargin: '-28% 0px -52% 0px', threshold: 0 }
    )
    items.forEach((el) => stepObserver.observe(el))
    return
  }

  if (timelineEl && fillEl) {
    railCtx = gsap.context(() => {
      gsap.fromTo(
        fillEl,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: timelineEl,
            start: 'top 64%',
            end: 'bottom 72%',
            scrub: true,
          },
        }
      )
    }, timelineEl)
  }

  items.forEach((el, idx) => {
    stepTriggers.push(
      ScrollTrigger.create({
        trigger: el,
        start: 'top 62%',
        end: 'bottom 42%',
        onEnter: () => {
          activeStepIdx.value = idx
        },
        onEnterBack: () => {
          activeStepIdx.value = idx
        },
      })
    )
  })
}

watch(
  () => route?.query?.track,
  (nextQueryTrack) => {
    const normalized = normalizeTrackId(nextQueryTrack)
    if (normalized !== activeTrack.value) {
      activeTrack.value = normalized
      nextTick(() => {
        bindActivePanelStepTracking()
        ScrollTrigger.refresh()
      })
    }
  }
)

watch(normalizedSteps, async () => {
  await nextTick()
  bindActivePanelStepTracking()
  ScrollTrigger.refresh()
})

onMounted(async () => {
  await nextTick()
  setupJourneyVideoAutoplay()
  bindActivePanelStepTracking()
})

onBeforeUnmount(() => {
  clearStepTracking()
  journeyVideoObserver?.disconnect()
})
</script>

<template>
  <section
    id="erpEndToEndProcess"
    class="erp-etep-section"
    :class="`erp-etep-section--${activeTrack}`"
    data-no-motion
  >
    <div class="erp-etep-container">
      <header id="erpEtepHeader" class="erp-etep-header">
        <div class="erp-etep-header-intro">
          <div class="erp-etep-header-copy">
            <span class="erp-etep-eyebrow">Implementation roadmap</span>
            <h2>{{ v.main_title || 'Your Journey to Go-Live' }}</h2>
            <p class="erp-etep-lead">
              {{
                v.section_desc ||
                'Follow the shared foundation and ongoing support around two implementation journeys. Compare Ready Modules and Custom Modules milestone by milestone, including each track’s deliverables and outcomes.'
              }}
            </p>
          </div>

          <div class="erp-etep-scope-legend" aria-label="Stage scope breakdown">
            <span class="erp-etep-legend-item">
              <span class="erp-etep-legend-swatch erp-etep-legend-swatch--shared" aria-hidden="true"></span>
              <span><strong>Steps 01 &amp; 08</strong> Shared foundation &amp; support</span>
            </span>
            <span class="erp-etep-legend-item">
              <span class="erp-etep-legend-swatch erp-etep-legend-swatch--track" aria-hidden="true"></span>
              <span><strong>Steps 02–07</strong> Ready vs. Custom side-by-side</span>
            </span>
          </div>
        </div>

        <div class="erp-etep-video-card">
          <div class="erp-etep-video-frame">
            <video
              ref="journeyVideoRef"
              :src="journeyVideoUrl"
              class="erp-etep-video"
              :controls="journeyVideoPlaying"
              width="1280"
              height="720"
              preload="metadata"
              autoplay
              muted
              playsinline
              aria-label="Your Journey to Go-Live video walkthrough"
              @loadedmetadata="handleJourneyVideoMetadata"
              @play="handleJourneyVideoPlay"
              @ended="handleJourneyVideoEnded"
              @error="handleJourneyVideoError"
            ></video>
            <div v-if="!journeyVideoPlaying" class="erp-etep-video-poster">
              <button
                type="button"
                class="erp-etep-video-play"
                aria-label="Play the go-live journey video"
                @click="playJourneyVideo"
              >
                <span class="erp-etep-video-play-icon" aria-hidden="true">
                  <Play :size="23" fill="currentColor" />
                </span>
              </button>
              <span class="erp-etep-video-duration">
                {{ journeyVideoDuration || 'Video walkthrough' }}
              </span>
            </div>
            <p v-if="journeyVideoError" class="erp-etep-video-error" role="alert">
              {{ journeyVideoError }}
            </p>
          </div>
          <div class="erp-etep-video-caption">
            <span class="erp-etep-video-caption-title">
              <span class="erp-etep-video-live-dot" aria-hidden="true"></span>
              Walkthrough · Ready vs. Custom Go-Live
            </span>
            <button type="button" class="erp-etep-video-jump" @click="scrollToStep(0)">
              Jump to Step 01
              <ArrowDown :size="14" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <UiEmptyState
        v-if="!normalizedSteps.length"
        title="Implementation steps are being updated"
        description="Contact our team to walk through the complete ERPExtra delivery roadmap for your organization."
      />

      <template v-else>
        <!-- Milestone navigation and responsive track switcher -->
        <div class="erp-etep-toolbar-wrap">
          <div class="erp-etep-toolbar">
            <div class="erp-etep-toolbar-status" aria-live="polite">
              <div class="erp-etep-status-main">
                <span class="erp-etep-status-step">
                  {{ formatStepNum(normalizedSteps[activeStepIdx]?.serial_number, activeStepIdx) }} /
                  {{ String(normalizedSteps.length).padStart(2, '0') }}
                </span>
                <span class="erp-etep-status-divider" aria-hidden="true"></span>
                <span class="erp-etep-status-title">
                  {{ normalizedSteps[activeStepIdx]?.baseTitle || currentResolvedStep?.title || 'Discovery & Business Understanding' }}
                </span>
                <span
                  v-if="currentResolvedStep"
                  class="erp-etep-status-pill"
                  :class="
                    currentResolvedStep.scope === 'shared'
                      ? 'erp-etep-status-pill--shared'
                      : 'erp-etep-status-pill--track'
                  "
                >
                  <span class="erp-etep-status-track-desktop">
                    {{ currentResolvedStep?.scope === 'shared' ? 'Shared Stage' : 'Ready & Custom Modules' }}
                  </span>
                  <span class="erp-etep-status-track-mobile">
                    {{
                    currentResolvedStep?.scope === 'shared'
                      ? 'Shared Stage'
                      : activeTrackMeta.label
                    }}
                  </span>
                </span>
              </div>

              <nav class="erp-etep-step-dots" aria-label="Jump to implementation step">
                <button
                  v-for="(stepItem, sIdx) in normalizedSteps"
                  :key="sIdx"
                  type="button"
                  class="erp-etep-step-jump"
                  :class="{
                    'is-current': sIdx === activeStepIdx,
                    'is-passed': sIdx < activeStepIdx,
                    'is-shared': stepItem.scope === 'shared',
                  }"
                  :aria-label="`Jump to Step ${formatStepNum(stepItem.serial_number, sIdx)}: ${stepItem.baseTitle}`"
                  :aria-current="sIdx === activeStepIdx ? 'step' : undefined"
                  @click="scrollToStep(sIdx)"
                >
                  {{ formatStepNum(stepItem.serial_number, sIdx) }}
                </button>
              </nav>
            </div>

            <div
              class="erp-etep-tablist"
              role="tablist"
              aria-label="Implementation delivery track"
              v-bind="{ focusgroup: 'tablist nomemory' }"
            >
              <button
                v-for="(track, tIdx) in JOURNEY_TRACKS"
                :id="tabDomId(track.id)"
                :key="track.id"
                :ref="(el) => setTabRef(el, tIdx)"
                type="button"
                role="tab"
                class="erp-etep-tab"
                :data-track="track.id"
                :aria-controls="`${uid}-journey-track-${track.id}`"
                :aria-selected="activeTrack === track.id ? 'true' : 'false'"
                :tabindex="activeTrack === track.id ? 0 : -1"
                v-bind="activeTrack === track.id ? { focusgroupstart: '' } : {}"
                @click="selectTrack(track.id)"
                @keydown="handleTabKeydown($event, tIdx)"
              >
                <PackageCheck
                  v-if="track.id === 'ready'"
                  :size="15"
                  class="erp-etep-tab-icon"
                  aria-hidden="true"
                />
                <Layers
                  v-else
                  :size="15"
                  class="erp-etep-tab-icon"
                  aria-hidden="true"
                />
                <span class="erp-etep-tab-label">{{ track.label }}</span>
              </button>
            </div>
          </div>
        </div>

        <div ref="panelsStageRef" class="erp-etep-journey">
          <article
            v-if="sharedOpeningStep"
            :id="stepDomId('shared', 0)"
            class="erp-etep-step erp-etep-step--shared"
            :class="{ 'is-reached': activeStepIdx >= 0, 'is-current': activeStepIdx === 0, 'is-shared': true }"
            :data-step-index="normalizedSteps.indexOf(sharedOpeningStep)"
          >
            <div class="erp-etep-marker">
              <span class="erp-etep-num">{{ formatStepNum(sharedOpeningStep.serial_number, 0) }}</span>
              <span class="erp-etep-scope-caption">Shared</span>
            </div>
            <div class="erp-etep-body">
              <div class="erp-etep-step-top">
                <div class="erp-etep-badges">
                  <span class="erp-etep-badge erp-etep-badge--shared">{{ sharedOpeningStep.sharedKind }}</span>
                  <span class="erp-etep-badge erp-etep-badge--meta">Ready &amp; Custom Modules</span>
                </div>
              </div>
              <h3>{{ sharedOpeningStep.baseTitle }}</h3>
              <p>{{ sharedOpeningStep.desc }}</p>
              <div v-if="sharedOpeningStep.points.length" class="erp-etep-deliverables">
                <div class="erp-etep-deliverables-label">Applies to every implementation</div>
                <ul class="erp-etep-points">
                  <li v-for="(point, pIdx) in sharedOpeningStep.points" :key="pIdx" class="erp-etep-point">
                    <span class="erp-etep-point-check" aria-hidden="true">
                      <Check :size="13" :stroke-width="2.5" />
                    </span>
                    <span>{{ point }}</span>
                  </li>
                </ul>
              </div>
              <div v-if="sharedOpeningStep.gate" class="erp-etep-gate">
                <ShieldCheck :size="15" class="erp-etep-gate-icon" aria-hidden="true" />
                <span class="erp-etep-gate-label">Milestone outcome:</span>
                <span class="erp-etep-gate-value">{{ sharedOpeningStep.gate }}</span>
              </div>
            </div>
          </article>

          <div class="erp-etep-branch">
            <div class="erp-etep-track-summaries">
              <article
                v-for="track in JOURNEY_TRACKS"
                :id="`${uid}-journey-track-${track.id}`"
                :key="track.id"
                class="erp-etep-track-brief"
                :class="`erp-etep-track-brief--${track.id}`"
              >
                <div class="erp-etep-track-brief-head">
                  <div class="erp-etep-track-identity">
                    <span class="erp-etep-track-code">{{ track.code }}</span>
                    <strong class="erp-etep-track-name">{{ track.label }} Journey</strong>
                  </div>
                  <p class="erp-etep-track-tagline">{{ track.tagline }}</p>
                  <p class="erp-etep-track-summary">{{ track.summary }}</p>
                </div>
                <dl class="erp-etep-pillars">
                  <div v-for="pillar in track.pillars" :key="pillar.label" class="erp-etep-pillar">
                    <dt>{{ pillar.label }}</dt>
                    <dd>{{ pillar.value }}</dd>
                  </div>
                </dl>
              </article>
            </div>

            <div class="erp-etep-column-labels" aria-hidden="true">
              <span class="erp-etep-column-label erp-etep-column-label--ready">Ready Modules</span>
              <span class="erp-etep-column-label erp-etep-column-label--custom">Custom Modules</span>
            </div>

            <div class="erp-etep-journey-flow">
              <div class="erp-etep-rail" aria-hidden="true">
                <span class="erp-etep-rail-fill"></span>
              </div>
              <div
                v-for="step in trackSteps"
                :id="stepDomId('paired', normalizedSteps.indexOf(step))"
                :key="step.serial_number"
                class="erp-etep-journey-row"
                :class="{ 'is-reached': normalizedSteps.indexOf(step) <= activeStepIdx }"
                :data-step-index="normalizedSteps.indexOf(step)"
              >
                <article
                  v-for="track in JOURNEY_TRACKS"
                  :key="`${track.id}-${step.serial_number}`"
                  class="erp-etep-step erp-etep-step--track"
                  :class="[
                    `erp-etep-step--${track.id}`,
                    {
                      'is-track': true,
                      'is-reached': normalizedSteps.indexOf(step) <= activeStepIdx,
                      'is-current': normalizedSteps.indexOf(step) === activeStepIdx,
                    },
                  ]"
                >
                  <div class="erp-etep-step-top">
                    <div class="erp-etep-badges">
                      <span class="erp-etep-badge erp-etep-badge--track">
                        <PackageCheck v-if="track.id === 'ready'" :size="13" aria-hidden="true" />
                        <Layers v-else :size="13" aria-hidden="true" />
                        <span>{{ track.label }}</span>
                      </span>
                      <span class="erp-etep-badge erp-etep-badge--meta">
                        {{ stepsByTrack[track.id][normalizedSteps.indexOf(step)].badgeSecondary }}
                      </span>
                    </div>
                  </div>
                  <div class="erp-etep-body">
                    <h3>{{ stepsByTrack[track.id][normalizedSteps.indexOf(step)].title }}</h3>
                    <p>{{ stepsByTrack[track.id][normalizedSteps.indexOf(step)].desc }}</p>
                    <div
                      v-if="stepsByTrack[track.id][normalizedSteps.indexOf(step)].points.length"
                      class="erp-etep-deliverables"
                    >
                      <div class="erp-etep-deliverables-label">
                        {{ stepsByTrack[track.id][normalizedSteps.indexOf(step)].pointsLabel }}
                      </div>
                      <ul class="erp-etep-points">
                        <li
                          v-for="(point, pIdx) in stepsByTrack[track.id][normalizedSteps.indexOf(step)].points"
                          :key="pIdx"
                          class="erp-etep-point"
                        >
                          <span class="erp-etep-point-check" aria-hidden="true">
                            <Check :size="13" :stroke-width="2.5" />
                          </span>
                          <span>{{ point }}</span>
                        </li>
                      </ul>
                    </div>
                    <div
                      v-if="stepsByTrack[track.id][normalizedSteps.indexOf(step)].gate"
                      class="erp-etep-gate"
                    >
                      <ShieldCheck :size="15" class="erp-etep-gate-icon" aria-hidden="true" />
                      <span class="erp-etep-gate-label">Milestone outcome:</span>
                      <span class="erp-etep-gate-value">
                        {{ stepsByTrack[track.id][normalizedSteps.indexOf(step)].gate }}
                      </span>
                    </div>
                  </div>
                </article>

                <div class="erp-etep-spine-node" aria-hidden="true">
                  {{ formatStepNum(step.serial_number, normalizedSteps.indexOf(step)) }}
                </div>
              </div>
            </div>
          </div>

          <article
            v-if="sharedClosingStep"
            :id="stepDomId('shared', 7)"
            class="erp-etep-step erp-etep-step--shared"
            :class="{ 'is-reached': activeStepIdx >= 7, 'is-current': activeStepIdx === 7, 'is-shared': true }"
            :data-step-index="normalizedSteps.indexOf(sharedClosingStep)"
          >
            <div class="erp-etep-marker">
              <span class="erp-etep-num">{{ formatStepNum(sharedClosingStep.serial_number, 7) }}</span>
              <span class="erp-etep-scope-caption">Ongoing</span>
            </div>
            <div class="erp-etep-body">
              <div class="erp-etep-step-top">
                <div class="erp-etep-badges">
                  <span class="erp-etep-badge erp-etep-badge--shared">{{ sharedClosingStep.sharedKind }}</span>
                  <span class="erp-etep-badge erp-etep-badge--meta">Ready &amp; Custom Modules</span>
                </div>
              </div>
              <h3>{{ sharedClosingStep.baseTitle }}</h3>
              <p>{{ sharedClosingStep.desc }}</p>
              <div v-if="sharedClosingStep.points.length" class="erp-etep-deliverables">
                <div class="erp-etep-deliverables-label">Applies to every implementation</div>
                <ul class="erp-etep-points">
                  <li v-for="(point, pIdx) in sharedClosingStep.points" :key="pIdx" class="erp-etep-point">
                    <span class="erp-etep-point-check" aria-hidden="true">
                      <Check :size="13" :stroke-width="2.5" />
                    </span>
                    <span>{{ point }}</span>
                  </li>
                </ul>
              </div>
              <div v-if="sharedClosingStep.gate" class="erp-etep-gate">
                <ShieldCheck :size="15" class="erp-etep-gate-icon" aria-hidden="true" />
                <span class="erp-etep-gate-label">Milestone outcome:</span>
                <span class="erp-etep-gate-value">{{ sharedClosingStep.gate }}</span>
              </div>
            </div>
          </article>
        </div>
      </template>
    </div>
  </section>
</template>

<style scoped>
.erp-etep-section {
  --etep-track-accent: var(--erp-accent);
  --etep-track-accent-ink: var(--erp-accent-2);
  --etep-track-tint: var(--erp-tag-bg);
  --etep-track-border: var(--erp-tag-border);

  overflow-anchor: none;
  scroll-margin-block-start: calc(var(--erp-nav-height, 60px) + 0.75rem);
  background: var(--erp-bg-alt);
  border-block-start: 1px solid var(--erp-border);
  border-block-end: 1px solid var(--erp-border);
  padding-block: clamp(4rem, 7vw, 6.5rem);
}

.erp-etep-section--custom {
  --etep-active-track-accent: var(--ind-tone-ocean);
}

.erp-etep-container {
  max-inline-size: 1280px;
  margin-inline: auto;
  padding-inline: var(--erp-container-pad-x);
}

/* Header */
.erp-etep-header {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  align-items: center;
  gap: clamp(2rem, 4vw, 2.5rem);
  margin-block-end: var(--space-8);
}

.erp-etep-header-intro {
  display: grid;
  gap: var(--space-5);
  min-inline-size: 0;
}

.erp-etep-header-copy {
  max-inline-size: 48ch;
}

.erp-etep-eyebrow {
  display: inline-flex;
  align-items: center;
  margin-block-end: var(--space-3);
  padding: 0.4rem 0.7rem;
  border: 1px solid var(--erp-tag-border);
  border-radius: 999px;
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.11em;
  line-height: 1;
  text-transform: uppercase;
}

.erp-etep-header h2 {
  margin: 0 0 var(--space-3);
  font-family: var(--erp-font-display);
  font-size: clamp(1.85rem, 3.2vw, 2.5rem);
  font-weight: 600;
  line-height: var(--leading-tight);
  letter-spacing: -0.025em;
  color: var(--erp-text);
  text-wrap: balance;
}

.erp-etep-lead {
  margin: 0;
  max-inline-size: 64ch;
  color: var(--erp-text-soft);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.erp-etep-scope-legend {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  font-size: var(--text-xs);
  color: var(--erp-text-soft);
}

.erp-etep-legend-item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.erp-etep-legend-item strong {
  color: var(--erp-text);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.erp-etep-legend-swatch {
  inline-size: 8px;
  block-size: 8px;
  border-radius: 50%;
  flex: none;
}

.erp-etep-legend-swatch--shared {
  background: var(--erp-text-faint);
}

.erp-etep-legend-swatch--track {
  background: var(--etep-track-accent);
  transition: background-color var(--erp-dur-base) var(--erp-ease-out);
}

.erp-etep-video-card {
  min-inline-size: 0;
  padding: var(--space-2);
  border: 1px solid color-mix(in srgb, var(--erp-accent-2) 12%, var(--erp-border));
  border-radius: var(--erp-radius-xl, 1.25rem);
  background: var(--erp-surface);
  box-shadow: var(--erp-shadow-md);
}

.erp-etep-video-frame {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: var(--erp-radius-lg);
  background: #062b22;
  isolation: isolate;
}

.erp-etep-video {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
}

.erp-etep-video-poster {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, rgb(3 23 19 / 20%), rgb(3 23 19 / 50%));
}

.erp-etep-video-play {
  display: grid;
  place-items: center;
  inline-size: clamp(3.75rem, 6vw, 4.75rem);
  aspect-ratio: 1;
  padding: 0;
  border: 1px solid rgb(255 255 255 / 70%);
  border-radius: 50%;
  background: var(--erp-accent);
  box-shadow: 0 0 0 8px rgb(255 255 255 / 15%), 0 12px 32px rgb(0 0 0 / 28%);
  color: #fff;
  cursor: pointer;
  transition:
    transform var(--erp-dur-base) var(--erp-ease-out),
    box-shadow var(--erp-dur-base) var(--erp-ease-out),
    background-color var(--erp-dur-base) var(--erp-ease-out);
}

.erp-etep-video-play:hover {
  transform: scale(1.07);
  box-shadow: 0 0 0 11px rgb(255 255 255 / 18%), 0 16px 38px rgb(0 0 0 / 32%);
}

.erp-etep-video-play:focus-visible,
.erp-etep-video-jump:focus-visible {
  outline: 3px solid var(--erp-accent);
  outline-offset: 3px;
}

.erp-etep-video-play-icon {
  display: grid;
  place-items: center;
  margin-inline-start: 3px;
}

.erp-etep-video-duration {
  position: absolute;
  inset-inline-end: var(--space-3);
  inset-block-end: var(--space-3);
  padding: 0.35rem 0.6rem;
  border: 1px solid rgb(255 255 255 / 22%);
  border-radius: 999px;
  background: rgb(5 26 21 / 65%);
  color: #fff;
  font-size: var(--text-xs);
  font-weight: 600;
  backdrop-filter: blur(8px);
}

.erp-etep-video-caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-block-size: 2.75rem;
  padding-inline: var(--space-2);
}

.erp-etep-video-caption-title {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-inline-size: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-etep-video-live-dot {
  inline-size: 7px;
  block-size: 7px;
  flex: none;
  border-radius: 50%;
  background: var(--erp-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--erp-accent) 15%, transparent);
}

.erp-etep-video-jump {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  flex: none;
  padding: var(--space-2);
  border: 0;
  border-radius: var(--erp-radius-sm);
  background: transparent;
  color: var(--erp-accent-2);
  font: inherit;
  font-size: var(--text-xs);
  font-weight: 700;
  cursor: pointer;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-etep-video-jump:hover {
  background: var(--erp-tag-bg);
  color: var(--erp-text);
}

.erp-etep-video-error {
  position: absolute;
  inset-inline: var(--space-3);
  inset-block-end: var(--space-3);
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--erp-radius-sm);
  background: rgb(80 20 20 / 88%);
  color: #fff;
  font-size: var(--text-xs);
}

/* Milestone Navigation & Responsive Track Switcher */
.erp-etep-toolbar-wrap {
  margin-block-end: var(--space-6);
}

.erp-etep-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3) var(--space-5);
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
  transition:
    box-shadow var(--erp-dur-base) var(--erp-ease-out),
    border-color var(--erp-dur-base) var(--erp-ease-out);
}

.erp-etep-toolbar-status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3) var(--space-4);
  min-inline-size: 0;
  flex: 1 1 280px;
}

.erp-etep-status-main {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-inline-size: 0;
}

.erp-etep-status-step {
  flex: none;
  font-family: var(--erp-font-mono);
  font-size: var(--text-xs);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--etep-track-accent-ink);
}

.erp-etep-status-divider {
  inline-size: 1px;
  block-size: 14px;
  background: var(--erp-border-2);
  flex: none;
}

.erp-etep-status-title {
  min-inline-size: 0;
  overflow: clip;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--erp-text);
}

.erp-etep-status-pill {
  flex: none;
  padding: 2px var(--space-2);
  border-radius: var(--erp-radius-sm);
  border: 1px solid var(--erp-border);
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1.3;
}

.erp-etep-status-pill--shared {
  background: var(--erp-surface-2);
  color: var(--erp-text-soft);
}

.erp-etep-status-pill--track {
  background: var(--etep-track-tint);
  border-color: var(--etep-track-border);
  color: var(--etep-track-accent-ink);
}

.erp-etep-status-track-mobile {
  display: none;
}

/* Step Jump Dots (wide viewports) */
.erp-etep-step-dots {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 3px;
  min-inline-size: min(100%, 248px);
}

.erp-etep-step-jump {
  display: inline-grid;
  place-items: center;
  min-inline-size: 28px;
  min-block-size: 28px;
  padding: 0 var(--space-1);
  border: 1px solid transparent;
  border-radius: var(--erp-radius-sm);
  background: transparent;
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    border-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-etep-step-jump:hover {
  background: var(--erp-surface-2);
  color: var(--erp-text);
}

.erp-etep-step-jump:focus-visible {
  outline: 2px solid var(--etep-active-track-accent, var(--etep-track-accent));
  outline-offset: 1px;
}

.erp-etep-step-jump.is-passed {
  color: var(--erp-text-soft);
}

.erp-etep-step-jump.is-current {
  background: var(--erp-tag-bg);
  border-color: var(--erp-tag-border);
  color: var(--erp-accent-2);
}

.erp-etep-step-jump.is-shared.is-current {
  background: var(--erp-surface-2);
  border-color: var(--erp-border-2);
  color: var(--erp-text);
}

/* Track switcher is reserved for tablet and mobile layouts */
.erp-etep-tablist {
  display: none;
  align-items: center;
  gap: var(--space-1);
  padding: 3px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
  overflow-x: auto;
  scrollbar-width: none;
  flex: none;
}

.erp-etep-tablist::-webkit-scrollbar {
  display: none;
}

.erp-etep-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  flex: none;
  min-block-size: 36px;
  padding: var(--space-2) var(--space-4);
  border: 1px solid transparent;
  border-radius: var(--erp-radius-sm);
  background: transparent;
  color: var(--erp-text-soft);
  font-family: var(--erp-font-body);
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    border-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-etep-tab:hover {
  color: var(--erp-text);
}

.erp-etep-tab:focus-visible {
  outline: 2px solid var(--etep-active-track-accent, var(--etep-track-accent));
  outline-offset: 1px;
}

.erp-etep-tab[aria-selected='true'] {
  background: var(--erp-surface);
  border-color: var(--etep-track-border);
  color: var(--etep-track-accent-ink);
}

/* Non-color indicator (WCAG 1.4.1 & forced-colors safe) */
.erp-etep-tab[aria-selected='true']::after {
  position: absolute;
  inset: auto var(--space-3) 0;
  content: '';
  border-block-end: 2px solid var(--etep-track-accent);
}

.erp-etep-tab-icon {
  flex: none;
}

.erp-etep-tab[data-track='custom'] {
  --etep-track-accent: var(--ind-tone-ocean);
  --etep-track-accent-ink: var(--ind-tone-ocean);
  --etep-track-tint: color-mix(in srgb, var(--ind-tone-ocean) 9%, var(--erp-surface));
  --etep-track-border: color-mix(in srgb, var(--ind-tone-ocean) 30%, var(--erp-border));
}

/* Shared → paired tracks → shared */
.erp-etep-journey {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8);
}

.erp-etep-branch {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
}

.erp-etep-track-summaries {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-6);
}

/* Track Brief Strip */
.erp-etep-track-brief {
  min-inline-size: 0;
  border: 1px solid var(--etep-track-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
  overflow: clip;
}

.erp-etep-track-brief--custom,
.erp-etep-step--custom {
  --etep-track-accent: var(--ind-tone-ocean);
  --etep-track-accent-ink: var(--ind-tone-ocean);
  --etep-track-tint: color-mix(in srgb, var(--ind-tone-ocean) 9%, var(--erp-surface));
  --etep-track-border: color-mix(in srgb, var(--ind-tone-ocean) 30%, var(--erp-border));
}

.erp-etep-track-brief--custom .erp-etep-track-brief-head {
  background: color-mix(in srgb, var(--ind-tone-ocean) 9%, var(--erp-surface));
}

.erp-etep-track-brief--custom .erp-etep-track-code {
  color: var(--ind-tone-ocean);
}

.erp-etep-track-brief-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2) var(--space-6);
  padding: var(--space-5) var(--space-6);
  background: var(--etep-track-tint);
  border-block-end: 1px solid var(--etep-track-border);
}

.erp-etep-track-identity {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.erp-etep-track-code {
  padding: 2px var(--space-2);
  border-radius: var(--erp-radius-sm);
  border: 1px solid var(--etep-track-border);
  background: var(--erp-surface);
  color: var(--etep-track-accent-ink);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  font-variant-numeric: tabular-nums;
}

.erp-etep-track-name {
  font-family: var(--erp-font-display);
  font-size: var(--text-lg);
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--erp-text);
}

.erp-etep-track-summary {
  margin: 0;
  max-inline-size: 62ch;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.erp-etep-track-tagline {
  margin: 0;
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: var(--leading-normal);
}

.erp-etep-pillars {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0;
}

.erp-etep-column-labels {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 56px minmax(0, 1fr);
  gap: 0;
}

.erp-etep-column-label {
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--erp-tag-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.05em;
  text-align: center;
  text-transform: uppercase;
}

.erp-etep-column-label--ready {
  grid-column: 1;
}

.erp-etep-column-label--custom {
  grid-column: 3;
  border-color: color-mix(in srgb, var(--ind-tone-ocean) 30%, var(--erp-border));
  background: color-mix(in srgb, var(--ind-tone-ocean) 9%, var(--erp-surface));
  color: var(--ind-tone-ocean);
}

.erp-etep-journey-flow {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
}

.erp-etep-pillar {
  padding: var(--space-4) var(--space-6);
  border-inline-start: 1px solid var(--erp-border);
}

.erp-etep-pillar:first-child {
  border-inline-start: 0;
}

.erp-etep-pillar dt {
  margin-block-end: var(--space-1);
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-weight: 500;
}

.erp-etep-pillar dd {
  margin: 0;
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: var(--leading-snug);
}

/* Paired milestone rows and their center spine */
.erp-etep-journey-flow .erp-etep-rail {
  position: absolute;
  inset-block: var(--space-4);
  inset-inline-start: 50%;
  inline-size: 2px;
  transform: translateX(-50%);
}

.erp-etep-journey-row {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 56px minmax(0, 1fr);
  align-items: stretch;
  gap: 0;
  scroll-margin-block-start: calc(var(--erp-nav-height, 60px) + 1.5rem);
}

.erp-etep-rail-fill {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  transform-origin: top;
  background: var(--etep-track-accent);
  transition: background-color var(--erp-dur-base) var(--erp-ease-out);
}

.erp-etep-spine-node {
  position: relative;
  z-index: 1;
  grid-column: 2;
  grid-row: 1;
  place-self: start center;
  display: grid;
  place-items: center;
  inline-size: 40px;
  block-size: 40px;
  margin-block-start: var(--space-5);
  border: 1px solid var(--erp-border-2);
  border-radius: 50%;
  background: var(--erp-surface);
  box-shadow: var(--erp-shadow-sm);
  color: var(--erp-text);
  font-family: var(--erp-font-mono);
  font-size: var(--text-xs);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.erp-etep-step {
  position: relative;
  min-inline-size: 0;
  scroll-margin-block-start: calc(var(--erp-nav-height, 60px) + 1.5rem);
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: clamp(1rem, 2.5vw, 2rem);
  padding: clamp(1.35rem, 2.8vw, 2rem);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
  transition:
    border-color var(--erp-dur-base) var(--erp-ease-out),
    background-color var(--erp-dur-base) var(--erp-ease-out);
}

.erp-etep-step--shared {
  grid-template-columns: 76px minmax(0, 1fr);
  background: var(--erp-surface);
}

.erp-etep-step--track {
  grid-column: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  block-size: 100%;
  padding: clamp(1.25rem, 2vw, 1.75rem);
}

.erp-etep-step--track.erp-etep-step--custom {
  grid-column: 3;
}

.erp-etep-step--track .erp-etep-body {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.erp-etep-step--track .erp-etep-body h3 {
  font-size: clamp(1.1rem, 1.55vw, 1.35rem);
}

.erp-etep-step--track .erp-etep-body p {
  max-inline-size: none;
}

.erp-etep-step--track .erp-etep-points {
  grid-template-columns: minmax(0, 1fr);
}

.erp-etep-step--track .erp-etep-gate {
  margin-block-start: auto;
  padding-block-start: var(--space-4);
}

.erp-etep-step:hover {
  transform: translateY(-2px);
  box-shadow: var(--erp-shadow-sm);
}

.erp-etep-step.is-track.is-reached {
  border-color: var(--etep-track-border);
}

.erp-etep-step.is-shared.is-reached {
  border-color: var(--erp-border-2);
}

/* Step Number Marker */
.erp-etep-marker {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-1);
}

.erp-etep-num {
  display: inline-block;
  font-family: var(--erp-font-display);
  font-size: clamp(1.9rem, 2.8vw, 2.45rem);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
  color: var(--erp-text-faint);
  transition: color var(--erp-dur-base) var(--erp-ease-out);
}

.erp-etep-step.is-track.is-reached .erp-etep-num {
  color: var(--etep-track-accent-ink);
}

.erp-etep-step.is-shared.is-reached .erp-etep-num {
  color: var(--erp-text);
}

.erp-etep-scope-caption {
  font-family: var(--erp-font-mono);
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--erp-text-faint);
  font-variant-numeric: tabular-nums;
}

/* Step Body */
.erp-etep-body {
  min-inline-size: 0;
}

.erp-etep-step--shared .erp-etep-body {
  display: flex;
  flex-direction: column;
}

.erp-etep-step-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  margin-block-end: var(--space-3);
}

.erp-etep-badges {
  display: flex;
  flex-wrap: wrap;
  flex-wrap: balance;
  gap: var(--space-2);
}

.erp-etep-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px var(--space-2);
  border-radius: var(--erp-radius-sm);
  border: 1px solid var(--erp-border);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 1.3;
}

.erp-etep-badge--track {
  background: var(--etep-track-tint);
  border-color: var(--etep-track-border);
  color: var(--etep-track-accent-ink);
}

.erp-etep-badge--shared {
  background: var(--erp-surface-2);
  border-color: var(--erp-border-2);
  color: var(--erp-text);
}

.erp-etep-badge--meta {
  background: transparent;
  border-color: var(--erp-border);
  color: var(--erp-text-soft);
  font-weight: 500;
}

.erp-etep-body h3 {
  margin: 0 0 var(--space-2);
  font-family: var(--erp-font-display);
  font-size: clamp(1.2rem, 1.9vw, 1.48rem);
  font-weight: 600;
  line-height: var(--leading-snug);
  letter-spacing: -0.02em;
  color: var(--erp-text);
}

.erp-etep-body p {
  margin: 0 0 var(--space-5);
  max-inline-size: 66ch;
  color: var(--erp-text-soft);
  font-size: 0.95rem;
  line-height: 1.65;
}

/* Deliverables Block */
.erp-etep-deliverables {
  padding-block-start: var(--space-4);
  border-block-start: 1px solid var(--erp-border);
}

.erp-etep-deliverables-label {
  margin-block-end: var(--space-3);
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-etep-points {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3) var(--space-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.erp-etep-point {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: 1.5;
}

.erp-etep-point-check {
  display: inline-grid;
  place-items: center;
  inline-size: 18px;
  block-size: 18px;
  margin-block-start: 1px;
  flex: none;
  border-radius: 4px;
  background: var(--etep-track-tint);
  color: var(--etep-track-accent-ink);
}

.erp-etep-step.is-shared .erp-etep-point-check {
  background: var(--erp-surface-2);
  color: var(--erp-text);
}

/* Milestone Outcome Gate */
.erp-etep-gate {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px var(--space-2);
  margin-block-start: auto;
  padding-block-start: var(--space-3);
  border-block-start: 1px dashed var(--erp-border);
  font-size: var(--text-xs);
}

.erp-etep-gate-icon {
  flex: none;
  color: var(--etep-track-accent-ink);
}

.erp-etep-step.is-shared .erp-etep-gate-icon {
  color: var(--erp-text-soft);
}

.erp-etep-gate-label {
  color: var(--erp-text-faint);
  font-weight: 500;
}

.erp-etep-gate-value {
  color: var(--erp-text);
  font-weight: 600;
}

/* Responsive Breakpoints */
@media (max-width: 1023px) {
  .erp-etep-header {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-6);
  }

  .erp-etep-header-intro {
    gap: var(--space-4);
  }

  .erp-etep-header-copy {
    max-inline-size: 64ch;
  }

  .erp-etep-video-card {
    inline-size: 100%;
  }

  .erp-etep-toolbar-status {
    flex-basis: 100%;
    justify-content: space-between;
  }

  .erp-etep-tablist {
    display: flex;
  }

  .erp-etep-status-track-desktop {
    display: none;
  }

  .erp-etep-status-track-mobile {
    display: inline;
  }

  .erp-etep-track-summaries {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-etep-section--custom .erp-etep-track-brief--ready,
  .erp-etep-section--ready .erp-etep-track-brief--custom {
    display: none;
  }

  .erp-etep-column-labels {
    display: none;
  }

  .erp-etep-journey-flow {
    gap: var(--space-5);
  }

  .erp-etep-journey-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-etep-journey-flow .erp-etep-rail,
  .erp-etep-spine-node {
    display: none;
  }

  .erp-etep-step--track,
  .erp-etep-step--track.erp-etep-step--custom {
    grid-column: 1;
  }

  .erp-etep-section--ready .erp-etep-step--custom,
  .erp-etep-section--custom .erp-etep-step--ready {
    display: none;
  }

  .erp-etep-pillars {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-etep-pillar {
    border-inline-start: 0;
    border-block-start: 1px solid var(--erp-border);
  }

  .erp-etep-pillar:first-child {
    border-block-start: 0;
  }
}

@media (max-width: 780px) {
  .erp-etep-scope-legend {
    gap: var(--space-2);
  }

  .erp-etep-video-caption {
    align-items: flex-start;
    padding-block: var(--space-2);
  }

  .erp-etep-video-caption-title {
    line-height: var(--leading-snug);
  }

  .erp-etep-toolbar {
    padding: var(--space-2) var(--space-3);
  }

  .erp-etep-toolbar-status {
    flex-basis: 100%;
    gap: var(--space-2);
  }

  .erp-etep-status-main {
    inline-size: 100%;
  }

  .erp-etep-step-dots {
    inline-size: 100%;
  }

  .erp-etep-status-pill {
    margin-inline-start: auto;
  }

  .erp-etep-tablist {
    inline-size: 100%;
  }

  .erp-etep-tab {
    flex: 1 1 0;
    justify-content: center;
  }

  .erp-etep-step--shared {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-3);
  }

  .erp-etep-marker {
    flex-direction: row;
    align-items: baseline;
    justify-content: space-between;
  }

  .erp-etep-points {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (min-width: 1024px) {
  .erp-etep-column-labels {
    margin-block-end: calc(var(--space-2) * -1);
  }
}
</style>
