<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowRight, Play } from 'lucide-vue-next'
import UiButton from '@/components/ui/UiButton.vue'
import { isInternalRoute, normalizeInternalUrl } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const BASE = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')
const v = computed(() => props.values || {})

const videoSrc = computed(() => v.value.video_url || `${BASE}videos/home-overview.mp4`)
const posterSrc = computed(() => v.value.poster_url || `${BASE}videos/home-overview-poster.webp`)
const ctaHref = computed(() => normalizeInternalUrl(v.value.cta_url) || '/request-a-demo')

const videoRef = ref(null)
const playing = ref(false)
const duration = ref('')
const failed = ref(false)

// Browsers only allow autoplay for muted video, so the loop starts muted and the
// native controls let visitors unmute. It plays while on screen and pauses off
// screen, unless the visitor paused it or prefers reduced motion.
let observer = null
let pausedByUser = false
let pausedByScroll = false

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return ''
  const total = Math.floor(seconds)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

function onMetadata(event) {
  duration.value = formatDuration(event.currentTarget.duration)
}

async function play() {
  const video = videoRef.value
  if (!video) return
  failed.value = false
  pausedByUser = false
  try {
    await video.play()
  } catch (error) {
    if (error.name === 'AbortError' || error.name === 'NotAllowedError') return
    failed.value = true
    console.error('Could not start the home overview video.', error)
  }
}

function onPause() {
  playing.value = false
  if (!pausedByScroll) pausedByUser = true
  pausedByScroll = false
}

function onError() {
  playing.value = false
  failed.value = true
}

onMounted(() => {
  const video = videoRef.value
  if (!video) return
  video.muted = true
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduceMotion || typeof IntersectionObserver === 'undefined') return

  observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        if (!pausedByUser && video.paused) play()
      } else if (!video.paused) {
        pausedByScroll = true
        video.pause()
      }
    },
    { threshold: 0.4 }
  )
  observer.observe(video)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  videoRef.value?.pause()
})
</script>

<template>
  <section class="erp-hv" id="erpHomeVideo" aria-labelledby="erpHvTitle">
    <div class="erp-hv-container">
      <header class="erp-hv-head">
        <span class="erp-hv-tag">{{ (v.section_tag || 'Product Overview').toUpperCase() }}</span>
        <h2 id="erpHvTitle" class="erp-hv-title">
          {{ v.title || 'One platform, from the warehouse floor to the ledger' }}
        </h2>
        <p class="erp-hv-desc">
          {{
            v.description ||
            'Watch how purchasing, inventory, production, and finance connect in a single system of record.'
          }}
        </p>
      </header>

      <div class="erp-hv-frame">
        <video
          ref="videoRef"
          class="erp-hv-video"
          :src="videoSrc"
          :poster="posterSrc"
          controls
          muted
          loop
          preload="metadata"
          playsinline
          :aria-label="v.title || 'ERPExtra product overview video'"
          @loadedmetadata="onMetadata"
          @play="playing = true"
          @pause="onPause"
          @error="onError"
        ></video>

        <button
          v-if="!playing && !failed"
          type="button"
          class="erp-hv-play"
          :aria-label="`Play product overview video${duration ? ', ' + duration : ''}`"
          @click="play"
        >
          <span class="erp-hv-play-btn"><Play :size="22" aria-hidden="true" /></span>
          <span class="erp-hv-play-meta">
            <strong>Resume the overview</strong>
            <small v-if="duration" class="erp-hv-mono">{{ duration }}</small>
          </span>
        </button>

        <div v-if="failed" class="erp-hv-error" role="alert">
          <p>The overview video could not be loaded.</p>
          <div class="erp-hv-error-actions">
            <button type="button" class="erp-hv-link" @click="play">Try again</button>
            <a class="erp-hv-link" href="/request-a-demo">Request a live walkthrough</a>
          </div>
        </div>
      </div>

      <div class="erp-hv-cta">
        <UiButton
          variant="primary"
          size="lg"
          :to="isInternalRoute(ctaHref) ? ctaHref : null"
          :href="!isInternalRoute(ctaHref) ? ctaHref : ''"
        >
          <span>{{ v.cta_text || 'Request a Live Demo' }}</span>
          <ArrowRight :size="18" aria-hidden="true" />
        </UiButton>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-hv {
  background: var(--erp-bg-alt);
  border-top: 1px solid var(--erp-border);
  border-bottom: 1px solid var(--erp-border);
  padding: var(--erp-section-pad);
}

.erp-hv-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}

.erp-hv-head {
  max-width: 44rem;
  margin: 0 auto var(--space-10);
  text-align: center;
}

.erp-hv-tag {
  display: block;
  margin-bottom: var(--space-3);
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.12em;
}

.erp-hv-title {
  margin: 0;
  color: var(--erp-text);
  font-family: var(--erp-font-display);
  font-size: clamp(1.75rem, 3vw, 2.25rem);
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: var(--leading-tight);
  text-wrap: balance;
}

.erp-hv-desc {
  margin: var(--space-4) auto 0;
  max-width: 60ch;
  color: var(--erp-text-soft);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.erp-hv-frame {
  position: relative;
  max-width: 62rem;
  margin: 0 auto;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-lg);
  background: var(--n-900);
  box-shadow: var(--erp-shadow-md);
}

.erp-hv-video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: var(--n-900);
}

.erp-hv-play {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-end;
  gap: var(--space-4);
  width: 100%;
  padding: var(--space-6);
  border: 0;
  background: linear-gradient(180deg, transparent 55%, rgba(7, 11, 9, 0.55) 100%);
  color: #fff;
  cursor: pointer;
  text-align: left;
}

.erp-hv-play-btn {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 999px;
  background: var(--erp-accent);
  color: var(--erp-on-accent);
  transition: background var(--erp-dur-base) var(--erp-ease-out), transform var(--erp-dur-base) var(--erp-ease-out);
}

.erp-hv-play-btn svg {
  margin-left: 2px;
  fill: currentColor;
}

.erp-hv-play:hover .erp-hv-play-btn {
  background: var(--erp-accent-hover);
  transform: scale(1.04);
}

.erp-hv-play:focus-visible {
  outline: 3px solid var(--erp-accent-mint);
  outline-offset: -3px;
}

.erp-hv-play-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-bottom: 6px;
}

.erp-hv-play-meta strong {
  font-size: var(--text-base);
  font-weight: 600;
}

.erp-hv-mono {
  font-family: var(--erp-font-mono);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
  opacity: 0.85;
}

.erp-hv-error {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: var(--space-6);
  background: rgba(12, 18, 22, 0.88);
  color: #fff;
  text-align: center;
}

.erp-hv-error p {
  margin: 0;
}

.erp-hv-error-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-5);
}

.erp-hv-link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--erp-accent-mint);
  cursor: pointer;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.erp-hv-cta {
  display: flex;
  justify-content: center;
  margin-top: var(--space-10);
}

@media (max-width: 640px) {
  .erp-hv-head {
    margin-bottom: var(--space-6);
  }

  .erp-hv-play {
    padding: var(--space-4);
  }

  .erp-hv-play-btn {
    width: 3rem;
    height: 3rem;
  }

  .erp-hv-cta {
    margin-top: var(--space-6);
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-hv-play-btn {
    transition: none;
  }

  .erp-hv-play:hover .erp-hv-play-btn {
    transform: none;
  }
}
</style>
