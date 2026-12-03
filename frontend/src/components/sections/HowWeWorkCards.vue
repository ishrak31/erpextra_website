<script setup>
import { computed, nextTick, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowDown, CheckCircle2, Layers, PackageCheck } from 'lucide-vue-next'
import { normalizeTrackId } from '@/utils/journeyProcess.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const LEGACY_STOCK_ICON_FILES = new Set([
  'square-check-regular.png',
  'pen-solid.png',
  'bolt-solid.png',
  'bullseye-solid.png',
])

const route = useRoute()
const router = useRouter()

const DEFAULT_CARDS = [
  {
    card_icon: '',
    card_title: 'Ready Modules',
    card_desc:
      "For implementations using ERPEXTRA's pre-built module library, we conduct a GAP Analysis to understand how your current processes map to the standard system and identify what configuration is needed.",
    special_highlight: 'Faster time-to-live · Lower cost · Best-practice workflows included',
    highlight_icon: '',
  },
  {
    card_icon: '',
    card_title: 'Custom Modules',
    card_desc:
      'For unique business processes that require purpose-built functionality, we produce a full Business Requirements Document (BRD) that captures every requirement, data model, and workflow before development begins.',
    special_highlight: 'Built exactly for you · Owned by your business · Fully integrated',
    highlight_icon: '',
  },
]

const v = computed(() => props.values || {})
const cards = computed(() => {
  const list = v.value.card
  return Array.isArray(list) && list.length ? list : DEFAULT_CARDS
})

const activeTrack = computed(() => normalizeTrackId(route?.query?.track))
const failedIcons = ref(new Set())

function cardTrackId(item, idx) {
  const title = String(item?.card_title || '').toLowerCase()
  if (title.includes('custom')) return 'custom'
  if (title.includes('ready')) return 'ready'
  return idx === 1 ? 'custom' : 'ready'
}

function useImage(icon) {
  if (!icon || !String(icon).startsWith('/') || failedIcons.value.has(icon)) return false
  const filename = String(icon).split('/').pop().split('?')[0].toLowerCase()
  return !LEGACY_STOCK_ICON_FILES.has(filename)
}

function markFailed(src) {
  if (!src || failedIcons.value.has(src)) return
  const next = new Set(failedIcons.value)
  next.add(src)
  failedIcons.value = next
}

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim()
}

async function openTrackInJourney(trackId) {
  if (router && route && route.query?.track !== trackId) {
    await router.replace({ query: { ...route.query, track: trackId } }).catch(() => {})
    await nextTick()
  }
  const target = document.getElementById('erpEndToEndProcess')
  if (target) {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' })
  }
}
</script>

<template>
  <section id="erpHowWeWorkCards" class="erp-hwwc-section">
    <div class="erp-hwwc-container">
      <div class="erp-hwwc-grid">
        <article
          v-for="(item, idx) in cards"
          :key="idx"
          class="erp-hwwc-card"
          :class="[
            `erp-hwwc-card--${cardTrackId(item, idx)}`,
            { 'is-selected': activeTrack === cardTrackId(item, idx) },
          ]"
        >
          <div class="erp-hwwc-top">
            <span class="erp-hwwc-path">PATH 0{{ idx + 1 }}</span>
            <div class="erp-hwwc-icon" aria-hidden="true">
              <img
                v-if="useImage(item.card_icon)"
                :src="item.card_icon"
                alt=""
                @error="markFailed(item.card_icon)"
              />
              <Layers v-else-if="cardTrackId(item, idx) === 'custom'" :size="20" />
              <PackageCheck v-else :size="20" />
            </div>
          </div>

          <h3 class="erp-hwwc-title">{{ item.card_title || 'Implementation Track' }}</h3>
          <p class="erp-hwwc-desc">
            {{ cleanText(item.card_desc) || 'Structured implementation track tailored to your scope.' }}
          </p>

          <div v-if="cleanText(item.special_highlight)" class="erp-hwwc-highlight">
            <CheckCircle2 :size="15" class="erp-hwwc-highlight-icon" aria-hidden="true" />
            <span>{{ cleanText(item.special_highlight) }}</span>
          </div>

          <div class="erp-hwwc-footer">
            <button
              type="button"
              class="erp-hwwc-cta"
              :aria-pressed="activeTrack === cardTrackId(item, idx) ? 'true' : 'false'"
              @click="openTrackInJourney(cardTrackId(item, idx))"
            >
              <span>See {{ item.card_title || 'Track' }} Go-Live Steps</span>
              <ArrowDown :size="15" aria-hidden="true" />
            </button>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-hwwc-section {
  background: var(--erp-bg);
  padding-block: clamp(3.5rem, 6.5vw, 5.5rem);
}

.erp-hwwc-container {
  max-inline-size: var(--erp-container-max);
  margin-inline: auto;
  padding-inline: var(--erp-container-pad-x);
}

.erp-hwwc-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-5);
}

.erp-hwwc-card {
  --hwwc-accent: var(--erp-accent);
  --hwwc-accent-ink: var(--erp-accent-2);
  --hwwc-tint: var(--erp-tag-bg);
  --hwwc-border: var(--erp-tag-border);

  display: flex;
  flex-direction: column;
  padding: clamp(1.75rem, 3.2vw, 2.75rem);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-bg-alt);
  transition:
    border-color var(--erp-dur-base) var(--erp-ease-out),
    background-color var(--erp-dur-base) var(--erp-ease-out);
}

.erp-hwwc-card--custom {
  --hwwc-accent: var(--ind-tone-ocean);
  --hwwc-accent-ink: var(--ind-tone-ocean);
  --hwwc-tint: color-mix(in srgb, var(--ind-tone-ocean) 9%, var(--erp-surface));
  --hwwc-border: color-mix(in srgb, var(--ind-tone-ocean) 28%, var(--erp-border));
}

.erp-hwwc-card:hover {
  background: var(--erp-surface);
  border-color: var(--erp-border-2);
}

.erp-hwwc-card.is-selected {
  background: var(--erp-surface);
  border-color: var(--hwwc-border);
}

.erp-hwwc-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-block-end: var(--space-5);
}

.erp-hwwc-path {
  padding: 2px var(--space-2);
  border: 1px solid var(--hwwc-border);
  border-radius: var(--erp-radius-sm);
  background: var(--hwwc-tint);
  color: var(--hwwc-accent-ink);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  font-variant-numeric: tabular-nums;
}

.erp-hwwc-icon {
  display: grid;
  inline-size: 42px;
  block-size: 42px;
  place-items: center;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  color: var(--hwwc-accent-ink);
}

.erp-hwwc-icon img {
  display: block;
  max-inline-size: 20px;
  max-block-size: 20px;
}

.erp-hwwc-title {
  margin: 0 0 var(--space-3);
  font-family: var(--erp-font-display);
  font-size: clamp(1.45rem, 2.3vw, 1.85rem);
  font-weight: 600;
  letter-spacing: -0.025em;
  color: var(--erp-text);
}

.erp-hwwc-desc {
  margin: 0 0 var(--space-6);
  flex: 1;
  color: var(--erp-text-soft);
  font-size: var(--text-base);
  line-height: 1.68;
}

.erp-hwwc-highlight {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--hwwc-border);
  border-radius: var(--erp-radius-md);
  background: var(--hwwc-tint);
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 1.4;
}

.erp-hwwc-highlight-icon {
  flex: none;
  color: var(--hwwc-accent-ink);
}

.erp-hwwc-footer {
  margin-block-start: var(--space-5);
  padding-block-start: var(--space-4);
  border-block-start: 1px solid var(--erp-border);
}

.erp-hwwc-cta {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-block-size: 36px;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-family: var(--erp-font-body);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-hwwc-cta:hover {
  border-color: var(--hwwc-border);
  background: var(--hwwc-tint);
  color: var(--hwwc-accent-ink);
}

.erp-hwwc-cta:focus-visible {
  outline: 2px solid var(--hwwc-accent);
  outline-offset: 2px;
}

.erp-hwwc-card.is-selected .erp-hwwc-cta {
  border-color: var(--hwwc-border);
  background: var(--hwwc-tint);
  color: var(--hwwc-accent-ink);
}

@media (max-width: 820px) {
  .erp-hwwc-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
