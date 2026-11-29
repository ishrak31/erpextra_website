<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeftRight, Check, Layers, PackageCheck, ShieldCheck } from 'lucide-vue-next'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import { formatStepNum } from './sectionHelpers.js'
import {
  JOURNEY_TRACKS,
  normalizeJourneySteps,
  normalizeTrackId,
  resolveStepForTrack,
} from '@/utils/journeyProcess.js'

gsap.registerPlugin(ScrollTrigger)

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
const isStuck = ref(false)

const stickyWrapRef = ref(null)
const panelsStageRef = ref(null)
const tabRefs = ref([])

let railCtx = null
let stepTriggers = []
let stepObserver = null
let stickyObserver = null

const activeTrackMeta = computed(
  () => JOURNEY_TRACKS.find((t) => t.id === activeTrack.value) || JOURNEY_TRACKS[0]
)

const oppositeTrackMeta = computed(
  () => JOURNEY_TRACKS.find((t) => t.id !== activeTrack.value) || JOURNEY_TRACKS[1]
)

const stepsByTrack = computed(() => ({
  ready: normalizedSteps.value.map((s) => resolveStepForTrack(s, 'ready')),
  custom: normalizedSteps.value.map((s) => resolveStepForTrack(s, 'custom')),
}))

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
    const currentPanel = panelsStageRef.value.querySelector(
      `[data-track-panel="${activeTrack.value}"]`
    )
    const currentStepEl = currentPanel?.querySelectorAll('.erp-etep-step')?.[anchorIndex]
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
    const nextPanel = panelsStageRef.value.querySelector(
      `[data-track-panel="${normalized}"]`
    )
    const nextStepEl = nextPanel?.querySelectorAll('.erp-etep-step')?.[anchorIndex]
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
  const panel = stage.querySelector(`[data-track-panel="${activeTrack.value}"]`)
  const stepEl = panel?.querySelectorAll('.erp-etep-step')?.[idx]
  if (!stepEl) return
  activeStepIdx.value = idx
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  stepEl.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' })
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

  const panel = stage.querySelector(`[data-track-panel="${activeTrack.value}"]`)
  if (!panel) return
  const timelineEl = panel.querySelector('.erp-etep-timeline')
  const fillEl = panel.querySelector('.erp-etep-rail-fill')
  const items = Array.from(panel.querySelectorAll('.erp-etep-step'))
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

function setupStickyFallbackObserver() {
  const stickyEl = stickyWrapRef.value
  if (!stickyEl || typeof IntersectionObserver === 'undefined') return
  const topOffset = parseFloat(window.getComputedStyle(stickyEl).top) || 60

  stickyObserver = new IntersectionObserver(
    ([entry]) => {
      if (entry) {
        isStuck.value = entry.intersectionRatio < 1 && entry.boundingClientRect.top <= topOffset + 2
      }
    },
    {
      threshold: [1],
      rootMargin: `-${Math.round(topOffset) + 1}px 0px 0px 0px`,
    }
  )
  stickyObserver.observe(stickyEl)
}

watch(
  () => route?.query?.track,
  (nextQueryTrack) => {
    if (!nextQueryTrack) return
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
  setupStickyFallbackObserver()
  bindActivePanelStepTracking()
})

onBeforeUnmount(() => {
  clearStepTracking()
  stickyObserver?.disconnect()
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
        <div class="erp-etep-header-copy">
          <h2>{{ v.main_title || 'Your Journey to Go-Live' }}</h2>
          <p class="erp-etep-lead">
            {{
              v.section_desc ||
              'Select your implementation track below and scroll through each milestone. Steps 01 and 08 apply to every project; Steps 02 through 07 show the exact deliverables for Ready Modules versus Custom Modules.'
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
            <span><strong>Steps 02–07</strong> Tailored to {{ activeTrackMeta.label }}</span>
          </span>
        </div>
      </header>

      <UiEmptyState
        v-if="!normalizedSteps.length"
        title="Implementation steps are being updated"
        description="Contact our team to walk through the complete ERPExtra delivery roadmap for your organization."
      />

      <template v-else>
        <!-- Sticky single-track switcher + scroll progress readout -->
        <div
          ref="stickyWrapRef"
          class="erp-etep-sticky-wrap"
          :class="{ 'is-stuck': isStuck }"
        >
          <div class="erp-etep-toolbar">
            <div class="erp-etep-toolbar-status" aria-live="polite">
              <div class="erp-etep-status-main">
                <span class="erp-etep-status-step">
                  {{ formatStepNum(currentResolvedStep?.serial_number, activeStepIdx) }} /
                  {{ String(normalizedSteps.length).padStart(2, '0') }}
                </span>
                <span class="erp-etep-status-divider" aria-hidden="true"></span>
                <span class="erp-etep-status-title">
                  {{ currentResolvedStep?.title || 'Discovery & Business Understanding' }}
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
                  {{
                    currentResolvedStep.scope === 'shared'
                      ? 'Shared Stage'
                      : activeTrackMeta.label
                  }}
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
                  :aria-label="`Jump to Step ${formatStepNum(stepItem.serial_number, sIdx)}: ${
                    stepsByTrack[activeTrack]?.[sIdx]?.title || stepItem.baseTitle
                  }`"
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

        <!-- Unified searchable tabpanels: brief + 8-step timeline per track -->
        <div ref="panelsStageRef" class="erp-etep-panels">
          <div
            v-for="track in JOURNEY_TRACKS"
            :key="track.id"
            role="tabpanel"
            class="erp-etep-tabpanel"
            :data-track-panel="track.id"
            :aria-labelledby="tabDomId(track.id)"
            :hidden="activeTrack !== track.id ? 'until-found' : undefined"
            @beforematch="selectTrack(track.id, { preserveScroll: false })"
          >
            <div class="erp-etep-panel-inner" :class="`erp-etep-panel-inner--${track.id}`">
              <!-- Track specification overview strip -->
              <div class="erp-etep-track-brief">
                <div class="erp-etep-track-brief-head">
                  <div class="erp-etep-track-identity">
                    <span class="erp-etep-track-code">{{ track.code }}</span>
                    <strong class="erp-etep-track-name">{{ track.label }} Journey</strong>
                  </div>
                  <p class="erp-etep-track-summary">{{ track.summary }}</p>
                </div>

                <dl class="erp-etep-pillars">
                  <div
                    v-for="pillar in track.pillars"
                    :key="pillar.label"
                    class="erp-etep-pillar"
                  >
                    <dt>{{ pillar.label }}</dt>
                    <dd>{{ pillar.value }}</dd>
                  </div>
                </dl>
              </div>

              <div class="erp-etep-timeline">
                <div class="erp-etep-rail" aria-hidden="true">
                  <span class="erp-etep-rail-fill"></span>
                </div>

                <div class="erp-etep-list">
                  <article
                    v-for="(step, idx) in stepsByTrack[track.id]"
                    :id="activeTrack === track.id ? stepDomId(track.id, idx) : undefined"
                    :key="`${track.id}-${idx}`"
                    class="erp-etep-step"
                    :class="{
                      'is-reached': idx <= activeStepIdx,
                      'is-current': idx === activeStepIdx,
                      'is-shared': step.scope === 'shared',
                      'is-track': step.scope === 'track',
                    }"
                  >
                    <div class="erp-etep-marker">
                      <span class="erp-etep-num">{{ formatStepNum(step.serial_number, idx) }}</span>
                      <span class="erp-etep-scope-caption">
                        {{ step.scope === 'shared' ? 'Shared' : track.code }}
                      </span>
                    </div>

                    <div class="erp-etep-body">
                      <div class="erp-etep-step-top">
                        <div class="erp-etep-badges">
                          <span
                            class="erp-etep-badge"
                            :class="
                              step.scope === 'shared'
                                ? 'erp-etep-badge--shared'
                                : 'erp-etep-badge--track'
                            "
                          >
                            <PackageCheck
                              v-if="step.scope === 'track' && track.id === 'ready'"
                              :size="13"
                              aria-hidden="true"
                            />
                            <Layers
                              v-else-if="step.scope === 'track' && track.id === 'custom'"
                              :size="13"
                              aria-hidden="true"
                            />
                            <span>{{ step.badgePrimary }}</span>
                          </span>

                          <span v-if="step.badgeSecondary" class="erp-etep-badge erp-etep-badge--meta">
                            {{ step.badgeSecondary }}
                          </span>
                        </div>

                        <button
                          v-if="step.scope === 'track'"
                          type="button"
                          class="erp-etep-inline-switch"
                          @click="selectTrack(oppositeTrackMeta.id, { anchorIdx: idx })"
                        >
                          <ArrowLeftRight :size="13" aria-hidden="true" />
                          <span>See {{ oppositeTrackMeta.label }}</span>
                        </button>
                      </div>

                      <h3>{{ step.title }}</h3>
                      <p>{{ step.desc }}</p>

                      <div v-if="step.points.length" class="erp-etep-deliverables">
                        <div class="erp-etep-deliverables-label">{{ step.pointsLabel }}</div>
                        <ul class="erp-etep-points">
                          <li
                            v-for="(point, pIdx) in step.points"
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

                      <div v-if="step.gate" class="erp-etep-gate">
                        <ShieldCheck :size="15" class="erp-etep-gate-icon" aria-hidden="true" />
                        <span class="erp-etep-gate-label">Milestone outcome:</span>
                        <span class="erp-etep-gate-value">{{ step.gate }}</span>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            </div>
          </div>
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
  background: var(--erp-bg-alt);
  border-block-start: 1px solid var(--erp-border);
  border-block-end: 1px solid var(--erp-border);
  padding-block: clamp(4rem, 7vw, 6.5rem);
}

.erp-etep-section--custom {
  --etep-track-accent: var(--ind-tone-ocean);
  --etep-track-accent-ink: var(--ind-tone-ocean);
  --etep-track-tint: color-mix(in srgb, var(--ind-tone-ocean) 9%, var(--erp-surface));
  --etep-track-border: color-mix(in srgb, var(--ind-tone-ocean) 28%, var(--erp-border));
}

.erp-etep-container {
  max-inline-size: var(--erp-container-max);
  margin-inline: auto;
  padding-inline: var(--erp-container-pad-x);
}

/* Header */
.erp-etep-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-6);
  margin-block-end: var(--space-8);
}

.erp-etep-header-copy {
  max-inline-size: 64ch;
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
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-5);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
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

/* Sticky Track Switcher & Scroll Readout */
.erp-etep-sticky-wrap {
  position: sticky;
  inset-block-start: var(--erp-nav-height, 60px);
  z-index: 20;
  container-type: scroll-state;
  container-name: etep-sticky;
  margin-block-end: var(--space-6);
  padding-block: var(--space-2);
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

@container etep-sticky scroll-state(stuck: top) {
  .erp-etep-toolbar {
    border-color: var(--etep-track-border);
    box-shadow: var(--erp-shadow-md);
  }
}

.erp-etep-sticky-wrap.is-stuck .erp-etep-toolbar {
  border-color: var(--etep-track-border);
  box-shadow: var(--erp-shadow-md);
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

/* Step Jump Dots (wide viewports) */
.erp-etep-step-dots {
  display: flex;
  align-items: center;
  gap: 3px;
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
  outline: 2px solid var(--etep-track-accent);
  outline-offset: 1px;
}

.erp-etep-step-jump.is-passed {
  color: var(--erp-text-soft);
}

.erp-etep-step-jump.is-current {
  background: var(--etep-track-tint);
  border-color: var(--etep-track-border);
  color: var(--etep-track-accent-ink);
}

.erp-etep-step-jump.is-shared.is-current {
  background: var(--erp-surface-2);
  border-color: var(--erp-border-2);
  color: var(--erp-text);
}

/* Segmented Single-Row Tablist */
.erp-etep-tablist {
  display: flex;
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
  outline: 2px solid var(--etep-track-accent);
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

/* Stacked Tabpanels (hidden="until-found" safe: zero box styles on [role="tabpanel"]) */
.erp-etep-panels {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.erp-etep-tabpanel {
  grid-area: 1 / 1;
  min-inline-size: 0;
}

/* Track Brief Strip */
.erp-etep-track-brief {
  margin-block-end: var(--space-8);
  border: 1px solid var(--etep-track-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
  overflow: clip;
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

.erp-etep-pillars {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0;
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

/* Vertical Timeline */
.erp-etep-timeline {
  --etep-gutter: clamp(28px, 4vw, 48px);
  position: relative;
  padding-inline-start: var(--etep-gutter);
}

.erp-etep-rail {
  position: absolute;
  inset-block: 20px;
  inset-inline-start: 7px;
  inline-size: 2px;
  background: var(--erp-border);
  overflow: clip;
}

.erp-etep-rail-fill {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  transform-origin: top;
  background: var(--etep-track-accent);
  transition: background-color var(--erp-dur-base) var(--erp-ease-out);
}

.erp-etep-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
}

.erp-etep-step {
  position: relative;
  scroll-margin-block-start: calc(var(--erp-nav-height, 60px) + 5.75rem);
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

.erp-etep-step.is-shared {
  background: var(--erp-bg);
}

/* Rail node dot */
.erp-etep-step::before {
  position: absolute;
  inset-block-start: 30px;
  inset-inline-start: calc(-1 * var(--etep-gutter) + 1px);
  inline-size: 14px;
  block-size: 14px;
  content: '';
  border: 2px solid var(--erp-border-2);
  border-radius: 50%;
  background: var(--erp-bg-alt);
  transition:
    border-color var(--erp-dur-base) var(--erp-ease-out),
    background-color var(--erp-dur-base) var(--erp-ease-out);
}

.erp-etep-step.is-track.is-reached {
  border-color: var(--etep-track-border);
}

.erp-etep-step.is-shared.is-reached {
  border-color: var(--erp-border-2);
}

.erp-etep-step.is-track.is-reached::before {
  border-color: var(--etep-track-accent);
  background: var(--etep-track-accent);
}

.erp-etep-step.is-shared.is-reached::before {
  border-color: var(--erp-text-soft);
  background: var(--erp-surface);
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

.erp-etep-inline-switch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-block-size: 28px;
  padding: 3px var(--space-2);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-family: var(--erp-font-body);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-etep-inline-switch:hover {
  border-color: var(--erp-border-2);
  background: var(--erp-surface-2);
  color: var(--erp-text);
}

.erp-etep-inline-switch:focus-visible {
  outline: 2px solid var(--etep-track-accent);
  outline-offset: 1px;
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
  margin-block-start: var(--space-4);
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
@media (max-width: 1020px) {
  .erp-etep-step-dots {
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
  .erp-etep-toolbar {
    padding: var(--space-2) var(--space-3);
  }

  .erp-etep-toolbar-status {
    flex-basis: 100%;
  }

  .erp-etep-tablist {
    inline-size: 100%;
  }

  .erp-etep-tab {
    flex: 1 1 0;
    justify-content: center;
  }

  .erp-etep-step {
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
</style>
