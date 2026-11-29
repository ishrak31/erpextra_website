<script setup>
import { computed, ref, watch } from 'vue'
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  FileText,
  Layers,
  Play,
  Video,
} from 'lucide-vue-next'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { normalizeTone, parseVideoSource } from '@/utils/industrySearch'

const props = defineProps({
  steps: { type: Array, default: () => [] },
  tone: { type: String, default: 'forest' },
  compact: { type: Boolean, default: false },
  heading: { type: String, default: '' },
  industryTitle: { type: String, default: '' },
  industrySlug: { type: String, default: '' },
})

const activeIdx = ref(0)
const videoModalOpen = ref(false)

watch(
  () => props.steps,
  (list) => {
    if (!Array.isArray(list) || activeIdx.value >= list.length) {
      activeIdx.value = 0
    }
    videoModalOpen.value = false
  }
)

const resolvedTone = computed(() => normalizeTone(props.tone))
const activeStep = computed(() => props.steps[activeIdx.value] || null)
const activeVideo = computed(() => parseVideoSource(activeStep.value?.video_url))

const modalTitle = computed(() => {
  if (!activeStep.value) return 'Stage Walkthrough'
  return `${String(activeIdx.value + 1).padStart(2, '0')} · ${activeStep.value.title}`
})

const modalDescription = computed(() => {
  const parts = []
  if (props.industryTitle) parts.push(props.industryTitle)
  if (activeStep.value?.module) parts.push(activeStep.value.module)
  if (activeStep.value?.video_duration) parts.push(activeStep.value.video_duration)
  return parts.join(' · ')
})

const liveDemoHref = computed(() => {
  const params = new URLSearchParams()
  if (props.industrySlug) params.set('industry', props.industrySlug)
  if (activeStep.value?.title) params.set('stage', activeStep.value.title)
  const qs = params.toString()
  return qs ? `/request-a-demo?${qs}` : '/request-a-demo'
})

function hasVideo(step) {
  return parseVideoSource(step?.video_url).kind !== 'none'
}

function selectStep(idx) {
  if (idx >= 0 && idx < props.steps.length) {
    activeIdx.value = idx
  }
}

function openVideoForStep(idx) {
  selectStep(idx)
  videoModalOpen.value = true
}

function closeVideoModal() {
  videoModalOpen.value = false
}

function onTabKeydown(event, idx) {
  if (!props.steps.length) return
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
    event.preventDefault()
    selectStep((idx + 1) % props.steps.length)
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
    event.preventDefault()
    selectStep((idx - 1 + props.steps.length) % props.steps.length)
  } else if (event.key === 'Home') {
    event.preventDefault()
    selectStep(0)
  } else if (event.key === 'End') {
    event.preventDefault()
    selectStep(props.steps.length - 1)
  }
}
</script>

<template>
  <div
    v-if="steps.length"
    class="erp-vc"
    :class="{ 'erp-vc--compact': compact }"
    :style="{ '--ind-group-tone': `var(--ind-tone-${resolvedTone})` }"
  >
    <div v-if="heading" class="erp-vc-topbar">
      <span class="erp-vc-kicker">{{ heading }}</span>
      <span class="erp-vc-progress erp-mono">
        Step {{ String(activeIdx + 1).padStart(2, '0') }} / {{ String(steps.length).padStart(2, '0') }}
      </span>
    </div>

    <!-- Desktop / Tablet Horizontal Stepper -->
    <div class="erp-vc-track" role="tablist" aria-label="Operational value chain stages">
      <button
        v-for="(step, idx) in steps"
        :key="`${step.title}-${idx}`"
        type="button"
        role="tab"
        :aria-selected="activeIdx === idx ? 'true' : 'false'"
        class="erp-vc-step"
        :class="{ 'is-active': activeIdx === idx, 'is-done': idx < activeIdx }"
        @click="selectStep(idx)"
        @keydown="onTabKeydown($event, idx)"
      >
        <span class="erp-vc-step-top">
          <span class="erp-vc-step-num erp-mono">{{ String(idx + 1).padStart(2, '0') }}</span>
          <span v-if="idx < steps.length - 1" class="erp-vc-connector" aria-hidden="true"></span>
        </span>
        <span class="erp-vc-step-title">{{ step.title }}</span>
        <span class="erp-vc-step-foot">
          <span v-if="step.module" class="erp-vc-step-mod">{{ step.module }}</span>
          <span
            class="erp-vc-step-video-hint"
            :class="{ 'is-ready': hasVideo(step) }"
            :title="hasVideo(step) ? 'Walkthrough video available' : 'Watch walkthrough'"
            aria-hidden="true"
          >
            <Play :size="11" />
          </span>
        </span>
      </button>
    </div>

    <!-- Active Stage Inspector -->
    <div
      v-if="activeStep"
      class="erp-vc-panel"
      role="tabpanel"
      :aria-label="activeStep.title"
    >
      <div class="erp-vc-panel-main">
        <div class="erp-vc-panel-head">
          <span class="erp-vc-panel-idx erp-mono">
            Stage {{ String(activeIdx + 1).padStart(2, '0') }}
          </span>
          <UiBadge v-if="activeStep.module" tone="brand">
            <Layers :size="12" aria-hidden="true" />
            <span>{{ activeStep.module }}</span>
          </UiBadge>
        </div>

        <h4 class="erp-vc-panel-title">{{ activeStep.title }}</h4>
        <p v-if="activeStep.detail" class="erp-vc-panel-detail">{{ activeStep.detail }}</p>

        <div class="erp-vc-panel-actions">
          <button
            type="button"
            class="erp-vc-watch-btn"
            @click="openVideoForStep(activeIdx)"
          >
            <span class="erp-vc-watch-icon" aria-hidden="true">
              <Play :size="13" />
            </span>
            <span>Watch Video</span>
            <span v-if="activeStep.video_duration" class="erp-vc-watch-dur erp-mono">
              {{ activeStep.video_duration }}
            </span>
          </button>
        </div>
      </div>

      <div class="erp-vc-panel-aside">
        <div v-if="activeStep.documents?.length" class="erp-vc-docs">
          <span class="erp-vc-docs-label">Documents produced</span>
          <ul class="erp-vc-docs-list">
            <li v-for="doc in activeStep.documents" :key="doc">
              <FileText :size="13" aria-hidden="true" />
              <span>{{ doc }}</span>
            </li>
          </ul>
        </div>

        <div class="erp-vc-nav">
          <button
            type="button"
            class="erp-vc-nav-btn"
            :disabled="activeIdx === 0"
            @click="selectStep(activeIdx - 1)"
          >
            <ArrowLeft :size="14" aria-hidden="true" />
            <span>Previous</span>
          </button>
          <button
            type="button"
            class="erp-vc-nav-btn"
            :disabled="activeIdx === steps.length - 1"
            @click="selectStep(activeIdx + 1)"
          >
            <span>Next stage</span>
            <ArrowRight :size="14" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>

    <!-- Stage Walkthrough Video Modal -->
    <UiModal
      :open="videoModalOpen"
      :title="modalTitle"
      :description="modalDescription"
      max-width="820px"
      @close="closeVideoModal"
    >
      <div v-if="activeStep" class="erp-vc-modal-body">
        <!-- Embedded YouTube / Vimeo Player -->
        <div
          v-if="activeVideo.kind === 'youtube' || activeVideo.kind === 'vimeo'"
          class="erp-vc-player-frame"
        >
          <iframe
            :key="activeVideo.embedUrl"
            :src="activeVideo.embedUrl"
            :title="`${activeStep.title} video walkthrough`"
            class="erp-vc-player-embed"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowfullscreen
          ></iframe>
        </div>

        <!-- Direct MP4 / WebM Video File -->
        <div v-else-if="activeVideo.kind === 'file'" class="erp-vc-player-frame">
          <video
            :key="activeVideo.src"
            :src="activeVideo.src"
            class="erp-vc-player-embed"
            controls
            autoplay
            playsinline
          ></video>
        </div>

        <!-- Honest Fallback When Stage Video Has Not Been Published Yet -->
        <div v-else class="erp-vc-placeholder">
          <div class="erp-vc-placeholder-icon" aria-hidden="true">
            <Video :size="24" />
          </div>
          <div class="erp-vc-placeholder-copy">
            <strong>Walkthrough video coming soon for {{ activeStep.title }}</strong>
            <p>
              A recorded clip for this stage has not been published yet. Book a live walkthrough with an ERPExtra specialist to see
              <strong>{{ activeStep.title }}</strong> running end-to-end
              <template v-if="activeStep.module"> in {{ activeStep.module }}</template>.
            </p>
          </div>
          <div class="erp-vc-placeholder-actions">
            <UiButton variant="primary" size="sm" :to="liveDemoHref" @click="closeVideoModal">
              <span>Book a Live {{ activeStep.title }} Demo</span>
              <ArrowRight :size="14" aria-hidden="true" />
            </UiButton>
            <UiButton variant="secondary" size="sm" to="/resources" @click="closeVideoModal">
              Browse Video Tutorials
            </UiButton>
          </div>
        </div>

        <!-- Stage Context Strip inside Modal -->
        <div class="erp-vc-modal-context">
          <p v-if="activeStep.detail" class="erp-vc-modal-detail">{{ activeStep.detail }}</p>
          <div v-if="activeStep.documents?.length" class="erp-vc-modal-docs">
            <span class="erp-vc-docs-label">Documents produced</span>
            <ul class="erp-vc-docs-list">
              <li v-for="doc in activeStep.documents" :key="`m-${doc}`">
                <FileText :size="12" aria-hidden="true" />
                <span>{{ doc }}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="erp-vc-modal-foot">
          <div class="erp-vc-nav">
            <button
              type="button"
              class="erp-vc-nav-btn"
              :disabled="activeIdx === 0"
              @click="selectStep(activeIdx - 1)"
            >
              <ArrowLeft :size="14" aria-hidden="true" />
              <span>Previous stage</span>
            </button>
            <button
              type="button"
              class="erp-vc-nav-btn"
              :disabled="activeIdx === steps.length - 1"
              @click="selectStep(activeIdx + 1)"
            >
              <span>Next stage</span>
              <ArrowRight :size="14" aria-hidden="true" />
            </button>
          </div>

          <div class="erp-vc-modal-foot-right">
            <a
              v-if="activeVideo.watchUrl"
              :href="activeVideo.watchUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="erp-vc-ext-link"
            >
              <span>Open video source</span>
              <ExternalLink :size="13" aria-hidden="true" />
            </a>
            <UiButton variant="secondary" size="sm" @click="closeVideoModal">Close</UiButton>
          </div>
        </div>
      </template>
    </UiModal>
  </div>
</template>

<style scoped>
.erp-vc {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: var(--space-4);
}

.erp-vc-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.erp-vc-kicker {
  color: var(--ind-group-tone);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.erp-vc-progress {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

.erp-vc-track {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr));
  gap: 1px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  overflow: hidden;
  background: var(--erp-border);
}

.erp-vc-step {
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-4);
  border: 0;
  background: var(--erp-surface);
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition: background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-vc-step:hover {
  background: var(--erp-bg-alt);
}

.erp-vc-step.is-active {
  background: var(--erp-bg-alt);
  box-shadow: inset 0 -2px 0 var(--ind-group-tone);
}

.erp-vc-step-top {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
}

.erp-vc-step-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 22px;
  padding: 0 var(--space-1);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg);
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-weight: 600;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-vc-step.is-active .erp-vc-step-num {
  border-color: var(--ind-group-tone);
  background: var(--ind-group-tone);
  color: var(--erp-on-accent);
}

.erp-vc-step.is-done .erp-vc-step-num {
  border-color: color-mix(in srgb, var(--ind-group-tone) 45%, var(--erp-border));
  color: var(--ind-group-tone);
}

.erp-vc-connector {
  flex: 1;
  height: 1px;
  background: var(--erp-border);
}

.erp-vc-step-title {
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: var(--leading-snug);
}

.erp-vc-step-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  width: 100%;
  margin-top: auto;
}

.erp-vc-step-mod {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  line-height: 1.3;
}

.erp-vc-step.is-active .erp-vc-step-mod {
  color: var(--ind-group-tone);
}

.erp-vc-step-video-hint {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  border: 1px solid var(--erp-border);
  border-radius: 50%;
  color: var(--erp-text-faint);
  opacity: 0.72;
}

.erp-vc-step.is-active .erp-vc-step-video-hint,
.erp-vc-step-video-hint.is-ready {
  border-color: color-mix(in srgb, var(--ind-group-tone) 45%, var(--erp-border));
  color: var(--ind-group-tone);
  opacity: 1;
}

/* Detail Panel */
.erp-vc-panel {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(240px, 0.85fr);
  gap: var(--space-6);
  padding: var(--space-6);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-vc--compact .erp-vc-panel {
  padding: var(--space-5);
}

.erp-vc-panel-main {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.erp-vc-panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.erp-vc-panel-idx {
  color: var(--ind-group-tone);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.erp-vc-panel-title {
  margin: 0 0 var(--space-2);
  color: var(--erp-text);
  font-size: var(--text-lg);
  font-weight: 600;
}

.erp-vc-panel-detail {
  margin: 0;
  max-width: 60ch;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.erp-vc-panel-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-5);
}

.erp-vc-watch-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 38px;
  padding: 0 var(--space-4) 0 var(--space-2);
  border: 1px solid color-mix(in srgb, var(--ind-group-tone) 38%, var(--erp-border));
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-vc-watch-btn:hover {
  border-color: var(--ind-group-tone);
  background: var(--erp-surface-2);
  color: var(--ind-group-tone);
}

.erp-vc-watch-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ind-group-tone);
  color: var(--erp-on-accent);
}

.erp-vc-watch-dur {
  padding-left: var(--space-2);
  border-left: 1px solid var(--erp-border);
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-weight: 500;
}

.erp-vc-panel-aside {
  display: flex;
  min-width: 0;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--space-5);
  padding-left: var(--space-6);
  border-left: 1px solid var(--erp-border);
}

.erp-vc-docs-label {
  display: block;
  margin-bottom: var(--space-2);
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.erp-vc-docs-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.erp-vc-docs-list li {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-family: var(--erp-font-mono);
  font-size: var(--text-xs);
}

.erp-vc-nav {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-top: auto;
}

.erp-vc-nav-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 34px;
  padding: 0 var(--space-3);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-vc-nav-btn:hover:not(:disabled) {
  border-color: var(--ind-group-tone);
  color: var(--ind-group-tone);
}

.erp-vc-nav-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Modal Video Stage */
.erp-vc-modal-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
}

.erp-vc-player-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  overflow: hidden;
  background: var(--n-950);
}

.erp-vc-player-embed {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
}

.erp-vc-placeholder {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
  padding: var(--space-8);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
}

.erp-vc-placeholder-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-accent-2);
}

.erp-vc-placeholder-copy strong {
  display: block;
  margin-bottom: var(--space-2);
  color: var(--erp-text);
  font-size: var(--text-base);
  font-weight: 600;
}

.erp-vc-placeholder-copy p {
  margin: 0;
  max-width: 58ch;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.erp-vc-placeholder-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.erp-vc-modal-context {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
  padding-top: var(--space-4);
  border-top: 1px solid var(--erp-border);
}

.erp-vc-modal-detail {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.erp-vc-modal-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
}

.erp-vc-modal-foot-right {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
}

.erp-vc-ext-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
  text-decoration: none;
}

.erp-vc-ext-link:hover {
  color: var(--erp-accent-2);
}

@media (max-width: 820px) {
  .erp-vc-track {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .erp-vc-panel {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-5);
  }

  .erp-vc-panel-aside {
    padding-left: 0;
    padding-top: var(--space-4);
    border-left: 0;
    border-top: 1px solid var(--erp-border);
  }
}

@media (max-width: 520px) {
  .erp-vc-track {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-vc-connector {
    display: none;
  }

  .erp-vc-placeholder {
    padding: var(--space-5);
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-vc-step,
  .erp-vc-step-num,
  .erp-vc-watch-btn,
  .erp-vc-nav-btn {
    transition: none;
  }
}
</style>
