<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watchEffect } from 'vue'
import { call } from '@/api/frappe'
import { youtubeVideoId } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const DEFAULT_VIDEOS = [
  { video_title: 'Platform Overview & Navigation', video_tag: 'Getting Started', video_link: '' },
  { video_title: 'Finance & Accounting Walkthrough', video_tag: 'Finance', video_link: '' },
  { video_title: 'Inventory & Multi-Warehouse Flow', video_tag: 'Inventory', video_link: '' },
]

const v = computed(() => props.values || {})
const videos = computed(() => {
  const list = v.value.video_card
  return Array.isArray(list) && list.length ? list : DEFAULT_VIDEOS
})

const uniqueTags = computed(() => {
  const seen = new Set()
  const tags = []
  for (const row of videos.value) {
    const tag = row.video_tag || 'Tutorial'
    if (!seen.has(tag)) {
      seen.add(tag)
      tags.push(tag)
    }
  }
  return tags
})

const activeFilter = ref('all')
const metadataMap = ref({})
const activeModalVideo = ref(null)

watchEffect(() => {
  if (activeFilter.value !== 'all' && !uniqueTags.value.some((t) => tagSlug(t) === activeFilter.value)) {
    activeFilter.value = 'all'
  }
})

function tagSlug(tag) {
  return String(tag || 'Tutorial').toLowerCase().replace(/ /g, '-')
}

function matchesFilter(row) {
  if (activeFilter.value === 'all') return true
  return tagSlug(row.video_tag) === activeFilter.value
}

const filteredVideos = computed(() => videos.value.filter(matchesFilter))

function videoIdFor(row) {
  return youtubeVideoId(row?.video_link || '')
}

function thumbFor(row) {
  const id = videoIdFor(row)
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : ''
}

function metaFor(row) {
  const id = videoIdFor(row)
  return id ? metadataMap.value[id] || null : null
}

function openVideo(row) {
  if (!videoIdFor(row)) return
  activeModalVideo.value = row
}

function closeVideo() {
  activeModalVideo.value = null
}

function onKeydown(event) {
  if (event.key === 'Escape' && activeModalVideo.value) closeVideo()
}

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)
  const ids = [...new Set(videos.value.map((r) => videoIdFor(r)).filter(Boolean))]
  await Promise.all(
    ids.map(async (id) => {
      try {
        const res = await call('erpextra_website.erpextra_website.api.get_youtube_video_metadata', {
          video_id: id,
        })
        if (res?.ok) {
          metadataMap.value = { ...metadataMap.value, [id]: res }
        }
      } catch {
        /* ignore metadata failure gracefully */
      }
    })
  )
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <section class="erp-vt-section" id="erpVideoTutorials">
    <div class="erp-vt-shell">
      <div v-if="v.section_tag || v.section_title" class="erp-vt-header">
        <div>
          <span v-if="v.section_tag" class="erp-vt-tagline">// {{ v.section_tag.toUpperCase() }}</span>
          <h2 v-if="v.section_title" class="erp-vt-title">{{ v.section_title }}</h2>
        </div>

        <div v-if="videos.length > 1" class="erp-vt-tabs" role="tablist" aria-label="Filter video tutorials">
          <button type="button" role="tab" :aria-selected="activeFilter === 'all'" class="erp-vt-tab" :class="{ active: activeFilter === 'all' }" @click="activeFilter = 'all'">
            All
          </button>
          <button
            v-for="tag in uniqueTags"
            :key="tag"
            type="button"
            role="tab"
            :aria-selected="activeFilter === tagSlug(tag)"
            class="erp-vt-tab"
            :class="{ active: activeFilter === tagSlug(tag) }"
            @click="activeFilter = tagSlug(tag)"
          >
            {{ tag }}
          </button>
        </div>
      </div>

      <div class="erp-vt-grid">
        <article
          v-for="(row, idx) in filteredVideos"
          :key="`${row.video_title}-${idx}`"
          class="erp-vt-card"
        >
          <button
            v-if="videoIdFor(row)"
            type="button"
            class="erp-vt-thumb erp-vt-thumb--interactive"
            :aria-label="`Play ${row.video_title || 'video tutorial'}`"
            @click="openVideo(row)"
          >
            <img :src="thumbFor(row)" :alt="row.video_title || 'Video tutorial'" loading="lazy" />
            <span class="erp-vt-play" aria-hidden="true">▶</span>
          </button>
          <div v-else class="erp-vt-thumb erp-vt-thumb--placeholder">
            <span class="erp-vt-play erp-vt-play--idle" aria-hidden="true">▶</span>
            <span class="erp-vt-soon-label">WALKTHROUGH COMING SOON</span>
          </div>

          <div class="erp-vt-content">
            <div class="erp-vt-meta-row">
              <span class="erp-vt-pill">{{ row.video_tag || 'Tutorial' }}</span>
              <span v-if="metaFor(row)?.duration" class="erp-vt-duration">{{ metaFor(row).duration }}</span>
            </div>

            <h3 class="erp-vt-card-title">{{ metaFor(row)?.title || row.video_title || 'Video Walkthrough' }}</h3>

            <div class="erp-vt-footer">
              <span v-if="metaFor(row)?.views" class="erp-vt-views">{{ metaFor(row).views }} views</span>
              <span v-else class="erp-vt-views">{{ videoIdFor(row) ? 'Product walkthrough' : 'Scheduled release' }}</span>

              <a
                v-if="row.video_link && videoIdFor(row)"
                :href="row.video_link"
                target="_blank"
                rel="noopener noreferrer"
                class="erp-vt-ext"
              >
                YouTube ↗
              </a>
            </div>
          </div>
        </article>
      </div>
    </div>

    <div v-if="activeModalVideo" class="erp-vt-modal" @click.self="closeVideo">
      <div class="erp-vt-modal-box" role="dialog" aria-modal="true" :aria-label="activeModalVideo.video_title">
        <div class="erp-vt-modal-bar">
          <strong>{{ metaFor(activeModalVideo)?.title || activeModalVideo.video_title }}</strong>
          <button type="button" class="erp-vt-modal-close" aria-label="Close video" @click="closeVideo">×</button>
        </div>
        <div class="erp-vt-modal-frame">
          <iframe
            :src="`https://www.youtube.com/embed/${videoIdFor(activeModalVideo)}?autoplay=1&rel=0`"
            :title="activeModalVideo.video_title"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowfullscreen
          ></iframe>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-vt-section {
  background: var(--erp-bg-alt) !important;
  border-top: 1px solid var(--erp-border);
  border-bottom: 1px solid var(--erp-border);
  padding: clamp(64px, 8vw, 108px) 0 !important;
}

.erp-vt-shell {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: 0 clamp(20px, 3.5vw, 48px);
}

.erp-vt-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px 36px;
  margin-bottom: clamp(28px, 4vw, 44px);
  text-align: left !important;
}

.erp-vt-tagline {
  display: block;
  margin-bottom: 10px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-vt-title {
  margin: 0 !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(1.9rem, 3.4vw, 2.9rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.04em !important;
}

.erp-vt-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.erp-vt-tab {
  padding: 7px 13px;
  border: 1px solid var(--erp-border) !important;
  border-radius: var(--erp-radius-sm) !important;
  background: var(--erp-surface) !important;
  color: var(--erp-text-soft) !important;
  cursor: pointer;
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  box-shadow: none !important;
}

.erp-vt-tab.active {
  border-color: var(--erp-accent) !important;
  background: var(--erp-accent) !important;
  color: var(--erp-on-accent) !important;
}

.erp-vt-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  gap: 18px !important;
}

.erp-vt-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--erp-border) !important;
  border-radius: var(--erp-radius-lg) !important;
  background: var(--erp-surface) !important;
  box-shadow: none !important;
  transition: border-color 0.2s ease !important;
}

.erp-vt-card:hover {
  border-color: var(--erp-border-2) !important;
  transform: none !important;
}

.erp-vt-thumb {
  position: relative;
  display: flex;
  width: 100%;
  aspect-ratio: 16 / 9;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 10px;
  padding: 0;
  border: 0;
  border-bottom: 1px solid var(--erp-border);
  background: #080A07;
  overflow: hidden;
}

.erp-vt-thumb--interactive {
  cursor: pointer;
}

.erp-vt-thumb img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.85;
  transition: opacity 0.25s ease, transform 0.35s ease;
}

.erp-vt-thumb--interactive:hover img {
  opacity: 1;
  transform: scale(1.03);
}

.erp-vt-play {
  position: relative;
  z-index: 1;
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  padding-left: 3px;
  border: 1px solid var(--erp-accent);
  border-radius: 50%;
  background: rgba(5, 6, 5, 0.82);
  color: var(--erp-accent);
  font-size: 0.9rem;
  transition: transform 0.2s ease, background 0.2s ease, color 0.2s ease;
}

.erp-vt-thumb--interactive:hover .erp-vt-play {
  background: var(--erp-accent);
  color: var(--erp-on-accent);
  transform: scale(1.08);
}

.erp-vt-play--idle {
  border-color: var(--erp-border-2);
  color: var(--erp-text-soft);
}

.erp-vt-soon-label {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.64rem;
  letter-spacing: 0.12em;
}

.erp-vt-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 20px;
}

.erp-vt-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.erp-vt-pill {
  padding: 2px 8px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-tag-bg);
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.66rem;
  font-weight: 700;
  text-transform: uppercase;
}

.erp-vt-duration {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
}

.erp-vt-card-title {
  margin: 0 0 16px !important;
  flex: 1;
  font-family: var(--erp-font-display) !important;
  font-size: 1.12rem !important;
  font-weight: 700 !important;
}

.erp-vt-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  border-top: 1px solid var(--erp-border);
}

.erp-vt-views {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.7rem;
}

.erp-vt-ext {
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.74rem;
  font-weight: 700;
  text-decoration: none;
}

.erp-vt-modal {
  position: fixed;
  inset: 0;
  z-index: 260;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(5, 6, 5, 0.88);
  backdrop-filter: blur(8px);
}

.erp-vt-modal-box {
  width: min(860px, 100%);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-lg);
  overflow: hidden;
  background: var(--erp-surface);
}

.erp-vt-modal-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 18px;
  border-bottom: 1px solid var(--erp-border);
}

.erp-vt-modal-close {
  width: 30px;
  height: 30px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: transparent;
  color: var(--erp-text);
  cursor: pointer;
}

.erp-vt-modal-frame {
  aspect-ratio: 16 / 9;
  width: 100%;
  background: #000;
}

.erp-vt-modal-frame iframe {
  width: 100%;
  height: 100%;
  border: 0;
}

@media (max-width: 960px) {
  .erp-vt-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }
}

@media (max-width: 620px) {
  .erp-vt-grid {
    grid-template-columns: 1fr !important;
  }
}
</style>
