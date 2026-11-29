<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArrowRight, ExternalLink, Play, Video } from 'lucide-vue-next'
import UiButton from '@/components/ui/UiButton.vue'
import { normalizeTone, parseVideoSource } from '@/utils/industrySearch'

const props = defineProps({
  steps: { type: Array, default: () => [] },
  tone: { type: String, default: 'forest' },
  compact: { type: Boolean, default: false },
  heading: { type: String, default: '' },
  industryTitle: { type: String, default: '' },
  industrySlug: { type: String, default: '' },
  videoUrl: { type: String, default: '' },
  videoDuration: { type: String, default: '' },
})

const embedPlaying = ref(false)
const videoElRef = ref(null)
let mediaObserver = null

const resolvedTone = computed(() => normalizeTone(props.tone))

const fallbackStepWithVideo = computed(
  () => props.steps.find((s) => parseVideoSource(s?.video_url).kind !== 'none') || null
)

const effectiveVideoUrl = computed(
  () =>
    String(props.videoUrl || '').trim() ||
    String(fallbackStepWithVideo.value?.video_url || '').trim()
)

const effectiveVideoDuration = computed(
  () =>
    String(props.videoDuration || '').trim() ||
    String(fallbackStepWithVideo.value?.video_duration || '').trim()
)

const videoSource = computed(() => parseVideoSource(effectiveVideoUrl.value))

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

function disconnectMediaObserver() {
  if (mediaObserver) {
    mediaObserver.disconnect()
    mediaObserver = null
  }
}

function setupLazyFileVideoFallback() {
  disconnectMediaObserver()
  if (
    typeof window === 'undefined' ||
    typeof HTMLMediaElement === 'undefined' ||
    typeof IntersectionObserver === 'undefined'
  ) {
    return
  }

  const media = videoElRef.value
  if (!media || Object.hasOwn(HTMLMediaElement.prototype, 'loading')) {
    return
  }

  const targetSrc = videoSource.value.kind === 'file' ? videoSource.value.src : ''
  if (!targetSrc) return

  media.dataset.preload = 'metadata'
  media.dataset.src = targetSrc
  media.removeAttribute('src')
  media.preload = 'none'

  mediaObserver = new IntersectionObserver(
    (entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const el = entry.target
        if (el.dataset.preload) {
          el.preload = el.dataset.preload
          delete el.dataset.preload
        }
        if (el.dataset.src) {
          el.src = el.dataset.src
          delete el.dataset.src
        }
        el.load()
        observer.unobserve(el)
      }
    },
    { rootMargin: '200px 0px' }
  )

  mediaObserver.observe(media)
}

watch(
  () => [effectiveVideoUrl.value, props.industrySlug],
  async () => {
    embedPlaying.value = false
    await nextTick()
    if (videoSource.value.kind === 'file') {
      setupLazyFileVideoFallback()
    } else {
      disconnectMediaObserver()
    }
  }
)

onMounted(() => {
  if (videoSource.value.kind === 'file') {
    setupLazyFileVideoFallback()
  }
})

onBeforeUnmount(() => {
  disconnectMediaObserver()
})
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
      <span class="erp-vc-count erp-mono">
        {{ String(steps.length).padStart(2, '0') }} stages
      </span>
    </div>

    <!-- Single Top End-to-End Walkthrough Video -->
    <div class="erp-vc-video-card">
      <div class="erp-vc-video-head">
        <div class="erp-vc-video-meta">
          <span class="erp-vc-video-tag erp-mono">END-TO-END WALKTHROUGH</span>
          <span v-if="industryTitle" class="erp-vc-video-sep" aria-hidden="true">·</span>
          <span v-if="industryTitle" class="erp-vc-video-sector">{{ industryTitle }}</span>
        </div>

        <div class="erp-vc-video-right">
          <span v-if="effectiveVideoDuration" class="erp-vc-video-dur erp-mono">
            {{ effectiveVideoDuration }}
          </span>
          <span class="erp-vc-video-count erp-mono">
            01–{{ String(steps.length).padStart(2, '0') }}
          </span>
          <a
            v-if="videoSource.watchUrl"
            :href="videoSource.watchUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="erp-vc-ext-link"
          >
            <span>Open video source</span>
            <ExternalLink :size="13" aria-hidden="true" />
          </a>
        </div>
      </div>

      <!-- YouTube / Vimeo Embed (Click-to-Play to avoid eager third-party iframe weight) -->
      <div
        v-if="videoSource.kind === 'youtube' || videoSource.kind === 'vimeo'"
        class="erp-vc-player-frame"
      >
        <iframe
          v-if="embedPlaying"
          :key="videoSource.embedUrl"
          :src="videoSource.embedUrl"
          :title="walkthroughLabel"
          class="erp-vc-player-embed"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowfullscreen
        ></iframe>

        <div v-else class="erp-vc-poster">
          <button
            type="button"
            class="erp-vc-play-btn"
            @click="embedPlaying = true"
          >
            <span class="erp-vc-play-circle" aria-hidden="true">
              <Play :size="20" />
            </span>
            <span class="erp-vc-play-copy">
              <strong>Watch {{ walkthroughLabel }}</strong>
              <span class="erp-mono">
                {{ effectiveVideoDuration ? `${effectiveVideoDuration} · ` : '' }}Covers all {{ steps.length }} stages
              </span>
            </span>
          </button>
        </div>
      </div>

      <!-- Direct MP4 / WebM Video File -->
      <div v-else-if="videoSource.kind === 'file'" class="erp-vc-player-frame">
        <video
          ref="videoElRef"
          :key="videoSource.src"
          :src="videoSource.src"
          class="erp-vc-player-embed"
          controls
          loading="lazy"
          width="1280"
          height="720"
          preload="metadata"
          playsinline
        ></video>
      </div>

      <!-- Honest Walkthrough Stage When Recording URL Is Not Set Yet -->
      <div v-else class="erp-vc-standby">
        <div class="erp-vc-standby-main">
          <span class="erp-vc-standby-icon" aria-hidden="true">
            <Video :size="20" />
          </span>
          <div class="erp-vc-standby-copy">
            <p class="erp-vc-standby-title">
              {{ industryTitle ? `${industryTitle} end-to-end walkthrough` : 'End-to-end operational walkthrough' }}
            </p>
            <p class="erp-vc-standby-desc">
              Walk through all {{ steps.length }} operational stages below in one connected ERPExtra session tailored to your workflows.
            </p>
          </div>
        </div>

        <div class="erp-vc-standby-actions">
          <UiButton variant="inverse" size="sm" :to="liveDemoHref">
            <span>Request Live Walkthrough</span>
            <ArrowRight :size="15" aria-hidden="true" />
          </UiButton>
          <UiButton variant="inverse-outline" size="sm" to="/resources">
            <span>Video Tutorials</span>
          </UiButton>
        </div>
      </div>
    </div>

    <!-- Minimal Line-by-Line Operational Stages -->
    <ol class="erp-vc-list" role="list">
      <li
        v-for="(step, idx) in steps"
        :key="`${step.title}-${idx}`"
        class="erp-vc-row"
      >
        <span class="erp-vc-row-num erp-mono">
          {{ String(idx + 1).padStart(2, '0') }}
        </span>
        <h3 class="erp-vc-row-title">{{ step.title }}</h3>
        <p v-if="step.detail" class="erp-vc-row-desc">{{ step.detail }}</p>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.erp-vc {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-inline-size: 0;
  gap: var(--space-8);
}

.erp-vc--compact {
  gap: var(--space-6);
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

.erp-vc-count {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

/* Single Top Video Card */
.erp-vc-video-card {
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  overflow: hidden;
  background: var(--erp-surface);
}

.erp-vc-video-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-5);
  border-block-end: 1px solid var(--erp-border);
  background: var(--erp-bg-alt);
}

.erp-vc-video-meta {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  min-inline-size: 0;
}

.erp-vc-video-tag {
  color: var(--ind-group-tone);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
}

.erp-vc-video-sep {
  color: var(--erp-text-faint);
}

.erp-vc-video-sector {
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-vc-video-right {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.erp-vc-video-dur,
.erp-vc-video-count {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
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

.erp-vc-player-frame {
  position: relative;
  inline-size: 100%;
  aspect-ratio: 16 / 9;
  max-block-size: 32rem;
  background: #070b09;
}

.erp-vc-player-embed {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  border: 0;
  object-fit: contain;
}

.erp-vc-poster {
  display: flex;
  align-items: center;
  justify-content: center;
  inline-size: 100%;
  block-size: 100%;
  padding: var(--space-6);
  background:
    linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    #003d06;
  background-size: 48px 48px, 48px 48px, 100% 100%;
}

.erp-vc-play-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-4);
  min-block-size: 3.5rem;
  padding: var(--space-3) var(--space-6) var(--space-3) var(--space-3);
  border: 1px solid rgba(0, 229, 160, 0.36);
  border-radius: var(--erp-radius-pill);
  background: rgba(7, 11, 9, 0.55);
  color: #ffffff;
  text-align: start;
  cursor: pointer;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-vc-play-btn:hover,
.erp-vc-play-btn:focus-visible {
  border-color: #00e5a0;
  background: rgba(7, 11, 9, 0.78);
}

.erp-vc-play-circle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: 2.75rem;
  block-size: 2.75rem;
  flex-shrink: 0;
  border-radius: 50%;
  background: #00e5a0;
  color: #003d06;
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

.erp-vc-standby {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-6);
  min-block-size: clamp(11rem, 20vw, 14.5rem);
  padding: clamp(1.5rem, 3vw, 2.5rem);
  background:
    linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    #003d06;
  background-size: 48px 48px, 48px 48px, 100% 100%;
  color: #ffffff;
}

.erp-vc-standby-main {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  min-inline-size: 0;
  max-inline-size: 42rem;
}

.erp-vc-standby-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: 2.75rem;
  block-size: 2.75rem;
  flex-shrink: 0;
  border: 1px solid rgba(0, 229, 160, 0.32);
  border-radius: var(--erp-radius-md);
  background: rgba(0, 229, 160, 0.12);
  color: #00e5a0;
}

.erp-vc-standby-copy {
  min-inline-size: 0;
}

.erp-vc-standby-title {
  margin: 0 0 var(--space-1);
  color: #ffffff;
  font-family: var(--erp-font-display);
  font-size: var(--text-lg);
  font-weight: 600;
  line-height: var(--leading-snug);
}

.erp-vc-standby-desc {
  margin: 0;
  max-inline-size: 56ch;
  color: rgba(255, 255, 255, 0.84);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.erp-vc-standby-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

/* Line-by-Line Stages List */
.erp-vc-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  margin: 0;
  padding: 0;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  overflow: hidden;
  background: var(--erp-surface);
  box-shadow: var(--erp-shadow-sm);
  list-style: none;
}

.erp-vc-row {
  display: grid;
  grid-template-columns: 3.5rem minmax(12.5rem, 0.32fr) minmax(0, 1fr);
  align-items: baseline;
  column-gap: var(--space-6);
  row-gap: var(--space-2);
  padding: var(--space-5) var(--space-6);
  border-block-end: 1px solid var(--erp-border);
  transition: background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-vc-row:last-child {
  border-block-end: 0;
}

.erp-vc-row:nth-child(even) {
  background: color-mix(in srgb, var(--ind-group-tone) 2.5%, var(--erp-bg-alt));
}

.erp-vc-row:hover {
  background: color-mix(in srgb, var(--ind-group-tone) 6%, var(--erp-surface));
}

.erp-vc--compact .erp-vc-row {
  padding: var(--space-4) var(--space-5);
}

.erp-vc-row-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 1.5rem;
  border: 1px solid color-mix(in srgb, var(--ind-group-tone) 32%, var(--erp-border));
  border-radius: var(--erp-radius-sm);
  background: color-mix(in srgb, var(--ind-group-tone) 10%, var(--erp-surface));
  color: var(--ind-group-tone);
  font-size: var(--text-xs);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
}

.erp-vc-row-title {
  margin: 0;
  color: var(--erp-text);
  font-family: var(--erp-font-display);
  font-size: var(--text-base);
  font-weight: 600;
  line-height: var(--leading-snug);
}

.erp-vc-row-desc {
  margin: 0;
  max-inline-size: 66ch;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

@media (forced-colors: active) {
  .erp-vc-poster,
  .erp-vc-standby {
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
  .erp-vc-video-head {
    padding-inline: var(--space-4);
  }

  .erp-vc-row {
    grid-template-columns: 2.5rem minmax(0, 1fr);
    column-gap: var(--space-3);
    row-gap: var(--space-1);
    padding-block: var(--space-4);
  }

  .erp-vc-row-desc {
    grid-column: 2;
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-vc-play-btn {
    transition: none;
  }
}
</style>
