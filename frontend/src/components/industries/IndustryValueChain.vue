<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowRight, Play } from 'lucide-vue-next'
import UiButton from '@/components/ui/UiButton.vue'
import { buildWalkthroughNarrative } from '@/utils/industryWalkthrough'
import { normalizeTone } from '@/utils/industrySearch'

const props = defineProps({
  steps: { type: Array, default: () => [] },
  tone: { type: String, default: 'forest' },
  compact: { type: Boolean, default: false },
  heading: { type: String, default: '' },
  industryTitle: { type: String, default: '' },
  industrySummary: { type: String, default: '' },
  industrySlug: { type: String, default: '' },
})

const localWalkthroughVideoUrl = `${import.meta.env.BASE_URL}videos/demo-walkthrough.mp4`
const videoElRef = ref(null)
const videoPlaying = ref(false)
const videoDuration = ref('')
const playbackError = ref('')
let videoAutoplayObserver = null

const resolvedTone = computed(() => normalizeTone(props.tone))

const narrative = computed(() =>
  buildWalkthroughNarrative({
    summary: props.industrySummary,
    steps: props.steps,
    industryTitle: props.industryTitle,
  })
)

const walkthroughLabel = computed(() =>
  props.industryTitle
    ? `${props.industryTitle} end-to-end walkthrough`
    : 'End-to-end operational walkthrough'
)

const liveDemoHref = computed(() => {
  if (props.industrySlug) {
    return `/request-a-demo?industry=${encodeURIComponent(props.industrySlug)}`
  }
  return '/request-a-demo'
})

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return ''
  const totalSeconds = Math.floor(seconds)
  const minutes = Math.floor(totalSeconds / 60)
  const remainingSeconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${remainingSeconds}`
}

function handleVideoMetadata(event) {
  videoDuration.value = formatDuration(event.currentTarget.duration)
}

function handleVideoPlay() {
  playbackError.value = ''
  videoPlaying.value = true
}

async function playWalkthrough() {
  const video = videoElRef.value
  if (!video) return

  playbackError.value = ''
  if (video.ended) video.currentTime = 0
  videoPlaying.value = true

  try {
    await video.play()
  } catch (error) {
    videoPlaying.value = false
    playbackError.value = 'Video playback could not start. Please try again or request a live walkthrough.'
    console.error('Could not start the local walkthrough video.', error)
  }
}

function handleVideoEnded() {
  videoPlaying.value = false
  if (videoElRef.value) videoElRef.value.currentTime = 0
}

function handleVideoError() {
  videoPlaying.value = false
  playbackError.value = 'The walkthrough video could not be loaded. Please try again or request a live walkthrough.'
}

function setupVideoAutoplay() {
  const video = videoElRef.value
  if (!video || typeof IntersectionObserver === 'undefined') return

  videoAutoplayObserver = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting || !video.paused || video.ended) return
      video.muted = true
      video.play().catch((error) => {
        if (error.name === 'NotAllowedError' || error.name === 'AbortError') return
        playbackError.value = 'Video playback could not start. Please use the play button to try again.'
        console.error('Could not autoplay the industry walkthrough video.', error)
      })
    },
    { threshold: 0.25 }
  )
  videoAutoplayObserver.observe(video)
}

onMounted(setupVideoAutoplay)
onBeforeUnmount(() => videoAutoplayObserver?.disconnect())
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
    </div>

    <section class="erp-vc-showcase" :aria-label="walkthroughLabel">
      <div class="erp-vc-showcase-copy">
        <div class="erp-vc-showcase-eyebrow">
          <span class="erp-vc-live-dot" aria-hidden="true"></span>
          <span class="erp-mono">INTERACTIVE WALKTHROUGH</span>
        </div>
        <p class="erp-vc-showcase-title">
          {{ industryTitle ? `See how ${industryTitle} operations connect` : 'See your operations connect' }}
        </p>
        <p class="erp-vc-showcase-desc">
          Explore how work moves from the first commitment through execution and final delivery—with every handoff visible in ERPExtra.
        </p>
        <div class="erp-vc-showcase-actions">
          <UiButton variant="inverse" size="sm" :to="liveDemoHref">
            <span>Request Live Walkthrough</span>
            <ArrowRight :size="15" aria-hidden="true" />
          </UiButton>
          <UiButton variant="inverse-outline" size="sm" to="/resources">
            <span>Video Tutorials</span>
          </UiButton>
        </div>
      </div>

      <div class="erp-vc-preview-shell">
        <div class="erp-vc-preview-topline">
          <div class="erp-vc-video-meta">
            <span class="erp-vc-video-tag erp-mono">END-TO-END</span>
            <span v-if="industryTitle" class="erp-vc-video-sep" aria-hidden="true">·</span>
            <span v-if="industryTitle" class="erp-vc-video-sector">{{ industryTitle }}</span>
          </div>
          <div class="erp-vc-video-right">
          </div>
        </div>

        <div class="erp-vc-player-frame">
          <video
            ref="videoElRef"
            :src="localWalkthroughVideoUrl"
            class="erp-vc-player-embed"
            :controls="videoPlaying"
            width="1280"
            height="720"
            preload="metadata"
            autoplay
            muted
            playsinline
            :aria-label="walkthroughLabel"
            @loadedmetadata="handleVideoMetadata"
            @play="handleVideoPlay"
            @ended="handleVideoEnded"
            @error="handleVideoError"
          ></video>
          <div v-if="!videoPlaying" class="erp-vc-poster">
            <button type="button" class="erp-vc-play-btn" @click="playWalkthrough">
              <span class="erp-vc-play-circle" aria-hidden="true">
                <Play :size="20" />
              </span>
              <span class="erp-vc-play-copy">
                <strong>Play walkthrough</strong>
                <span class="erp-mono">
                  {{ videoDuration ? `${videoDuration} · ` : '' }}{{ steps.length }} connected stages
                </span>
              </span>
            </button>
          </div>
          <span v-if="videoDuration" class="erp-vc-frame-duration erp-mono">{{ videoDuration }}</span>
          <p v-if="playbackError" class="erp-vc-playback-error" role="alert">{{ playbackError }}</p>
        </div>
      </div>
    </section>

    <section class="erp-vc-narrative" aria-label="Operational workflow narrative">
      <div class="erp-vc-narrative-lead">
        <span class="erp-vc-narrative-kicker erp-mono">CONNECTED WORKFLOW</span>
        <p>From the first commitment to measurable outcomes.</p>
      </div>
      <div class="erp-vc-narrative-copy">
        <p v-for="(paragraph, idx) in narrative" :key="idx">
          <template v-for="(part, partIdx) in paragraph" :key="partIdx">
            <strong v-if="part.emphasis">{{ part.text }}</strong>
            <template v-else>{{ part.text }}</template>
          </template>
        </p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.erp-vc {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-inline-size: 0;
  gap: clamp(var(--space-6), 4vw, var(--space-10));
}

.erp-vc--compact {
  gap: clamp(var(--space-5), 3vw, var(--space-8));
}

.erp-vc-topbar {
  display: flex;
  align-items: flex-start;
}

.erp-vc-kicker {
  color: var(--ind-group-tone);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.erp-vc-showcase {
  display: grid;
  grid-template-columns: minmax(15rem, 0.78fr) minmax(0, 1.22fr);
  align-items: center;
  gap: clamp(var(--space-6), 5vw, var(--space-12));
  min-inline-size: 0;
  padding: clamp(var(--space-6), 5vw, var(--space-12));
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: var(--erp-radius-lg);
  background:
    radial-gradient(ellipse at 12% 0%, rgba(0, 229, 160, 0.18), transparent 42%),
    linear-gradient(rgba(255, 255, 255, 0.035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.035) 1px, transparent 1px),
    #003d06;
  background-size: auto, 40px 40px, 40px 40px, 100% 100%;
  box-shadow: 0 24px 60px rgba(0, 31, 5, 0.18);
  color: #ffffff;
}

.erp-vc-video-meta {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  min-inline-size: 0;
}

.erp-vc-video-tag {
  color: #83f5c5;
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
}

.erp-vc-video-sep {
  color: rgba(255, 255, 255, 0.5);
}

.erp-vc-video-sector {
  color: rgba(255, 255, 255, 0.9);
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-vc-video-right,
.erp-vc-showcase-eyebrow {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.erp-vc-video-right {
  justify-content: flex-end;
  gap: var(--space-3);
}

.erp-vc-video-dur {
  color: rgba(255, 255, 255, 0.86);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.erp-vc-showcase-copy {
  display: grid;
  justify-items: start;
  gap: var(--space-5);
  min-inline-size: 0;
  max-inline-size: 34rem;
}

.erp-vc-showcase-eyebrow {
  color: #83f5c5;
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.09em;
}

.erp-vc-live-dot {
  inline-size: 0.5rem;
  block-size: 0.5rem;
  border-radius: 50%;
  background: #00e5a0;
  box-shadow: 0 0 0 4px rgba(0, 229, 160, 0.14);
}

.erp-vc-showcase-title {
  margin: 0;
  color: #ffffff;
  font-family: var(--erp-font-display);
  font-size: clamp(var(--text-xl), 2.4vw, 2rem);
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: var(--leading-tight);
}

.erp-vc-showcase-desc {
  max-inline-size: 42ch;
  margin: 0;
  color: rgba(255, 255, 255, 0.78);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.erp-vc-showcase-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  padding-top: var(--space-1);
}

.erp-vc-preview-shell {
  min-inline-size: 0;
  padding: clamp(0.5rem, 1.25vw, 0.875rem);
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: calc(var(--erp-radius-lg) + 2px);
  background: rgba(255, 255, 255, 0.09);
  box-shadow:
    0 22px 50px rgba(0, 12, 2, 0.35),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(12px);
}

.erp-vc-preview-topline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: 0 var(--space-2) var(--space-3);
}

.erp-vc-player-frame {
  position: relative;
  inline-size: 100%;
  aspect-ratio: 16 / 9;
  max-block-size: 34rem;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: var(--erp-radius-md);
  background: #070b09;
}

.erp-vc-player-embed {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  border: 0;
  object-fit: cover;
  background: #070b09;
}

.erp-vc-poster {
  position: absolute;
  z-index: 1;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(var(--space-4), 5vw, var(--space-10));
  background:
    radial-gradient(ellipse at 50% 40%, rgba(0, 229, 160, 0.16), transparent 52%),
    linear-gradient(rgba(1, 13, 4, 0.12), rgba(1, 13, 4, 0.5));
}

.erp-vc-play-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-4);
  min-block-size: 3.5rem;
  padding: var(--space-3) var(--space-6) var(--space-3) var(--space-3);
  border: 1px solid rgba(255, 255, 255, 0.26);
  border-radius: var(--erp-radius-lg);
  background: rgba(3, 18, 7, 0.7);
  color: #ffffff;
  text-align: start;
  cursor: pointer;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-vc-play-btn:hover,
.erp-vc-play-btn:focus-visible {
  border-color: #83f5c5;
  background: rgba(3, 18, 7, 0.9);
  transform: translateY(-2px);
}

.erp-vc-play-circle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: 2.75rem;
  block-size: 2.75rem;
  flex-shrink: 0;
  border-radius: 50%;
  background: linear-gradient(135deg, #9cf7d5, #00d996);
  color: #003d06;
  box-shadow: 0 6px 18px rgba(0, 229, 160, 0.24);
}

.erp-vc-play-copy {
  display: grid;
  gap: 2px;
}

.erp-vc-play-copy strong {
  font-size: var(--text-sm);
  font-weight: 600;
  color: #ffffff;
}

.erp-vc-play-copy span {
  font-size: var(--text-xs);
  color: rgba(255, 255, 255, 0.76);
}

.erp-vc-frame-duration {
  position: absolute;
  z-index: 2;
  inset-block-start: var(--space-3);
  inset-inline-end: var(--space-3);
  padding: 0.25rem 0.5rem;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: var(--erp-radius-sm);
  background: rgba(0, 0, 0, 0.62);
  color: #ffffff;
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}

.erp-vc-playback-error {
  position: absolute;
  z-index: 3;
  inset-inline: var(--space-3);
  inset-block-end: var(--space-3);
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: var(--erp-radius-sm);
  background: rgba(0, 0, 0, 0.78);
  color: #ffffff;
  font-size: var(--text-xs);
  line-height: var(--leading-normal);
}

.erp-vc-narrative {
  display: grid;
  grid-template-columns: minmax(12rem, 0.62fr) minmax(0, 1.38fr);
  gap: clamp(var(--space-6), 6vw, var(--space-12));
  padding-block: clamp(var(--space-6), 4vw, var(--space-10));
  border-block: 1px solid var(--erp-border);
}

.erp-vc-narrative-lead {
  display: grid;
  align-content: start;
  gap: var(--space-3);
}

.erp-vc-narrative-kicker {
  color: var(--ind-group-tone);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
}

.erp-vc-narrative-lead p {
  max-inline-size: 18ch;
  margin: 0;
  color: var(--erp-text);
  font-family: var(--erp-font-display);
  font-size: clamp(var(--text-lg), 2vw, var(--text-xl));
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: var(--leading-snug);
}

.erp-vc-narrative-copy {
  max-inline-size: 74ch;
}

.erp-vc-narrative-copy p {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-base);
  line-height: 1.8;
}

.erp-vc-narrative-copy p + p {
  margin-block-start: var(--space-4);
}

.erp-vc-narrative-copy strong {
  color: var(--erp-text);
  font-weight: 600;
}

@media (forced-colors: active) {
  .erp-vc-showcase,
  .erp-vc-poster {
    border-block-start: 1px solid CanvasText;
    background: Canvas;
    color: CanvasText;
  }

  .erp-vc-play-btn {
    border-color: ButtonText;
    background: ButtonFace;
    color: ButtonText;
  }
}

@media (max-width: 720px) {
  .erp-vc-showcase {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-6);
    padding: clamp(var(--space-5), 6vw, var(--space-8));
  }

  .erp-vc-showcase-copy {
    max-inline-size: none;
  }

  .erp-vc-showcase-actions {
    inline-size: 100%;
  }

  .erp-vc-preview-shell {
    inline-size: 100%;
  }

  .erp-vc-narrative {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
  }

  .erp-vc-narrative-lead p {
    max-inline-size: 36ch;
  }
}

@media (max-width: 480px) {
  .erp-vc-showcase-actions {
    align-items: stretch;
    flex-direction: column;
  }

  .erp-vc-showcase-actions :deep(.erp-ui-btn) {
    inline-size: 100%;
    justify-content: center;
  }

  .erp-vc-preview-topline {
    align-items: flex-start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-vc-play-btn {
    transition: none;
  }
}
</style>
