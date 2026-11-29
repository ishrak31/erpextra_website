<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const svg = (paths) =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`

const ICONS = {
  'square-check-regular.png': svg('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),
  'pen-solid.png': svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  'bolt-solid.png': svg('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
  'bullseye-solid.png': svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>'),
}

const FALLBACK = svg('<path d="M12 3l7 4v5c0 4.2-2.8 7.7-7 9-4.2-1.3-7-4.8-7-9V7z"/>')

const DEFAULT_CARDS = [
  {
    card_icon: '✓',
    card_title: 'Ready Modules',
    card_desc:
      "For implementations using ERPEXTRA's pre-built module library, we conduct a GAP Analysis to understand how your current processes map to the standard system and identify what configuration is needed.",
    special_highlight: 'Faster time-to-live · Lower cost · Best-practice workflows included',
    highlight_icon: '',
  },
  {
    card_icon: '✎',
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

const failedIcons = ref(new Set())

function useImage(icon) {
  return icon && String(icon).startsWith('/') && !failedIcons.value.has(icon)
}

function markFailed(src) {
  if (!src || failedIcons.value.has(src)) return
  const next = new Set(failedIcons.value)
  next.add(src)
  failedIcons.value = next
}

function fallbackIcon(icon) {
  const name = String(icon || '').split('/').pop()
  return ICONS[name] || FALLBACK
}

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim()
}
</script>

<template>
  <section class="erp-hwwc-section" id="erpHowWeWorkCards">
    <div class="erp-hwwc-container">
      <div class="erp-hwwc-grid">
        <article v-for="(item, idx) in cards" :key="idx" class="erp-hwwc-card">
          <div class="erp-hwwc-top">
            <span class="erp-hwwc-path">PATH 0{{ idx + 1 }}</span>
            <div class="erp-hwwc-icon">
              <img
                v-if="useImage(item.card_icon)"
                :src="item.card_icon"
                alt=""
                @error="markFailed(item.card_icon)"
              />
              <span v-else v-html="fallbackIcon(item.card_icon)"></span>
            </div>
          </div>

          <h3 class="erp-hwwc-title">{{ item.card_title || 'Implementation Step' }}</h3>
          <p class="erp-hwwc-desc">{{ cleanText(item.card_desc) || 'Add a concise explanation for this delivery step.' }}</p>

          <div v-if="cleanText(item.special_highlight)" class="erp-hwwc-highlight">
            <span class="erp-hwwc-highlight-dot" aria-hidden="true"></span>
            <span>{{ cleanText(item.special_highlight) }}</span>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-hwwc-section {
  background: var(--erp-bg) !important;
  padding: clamp(56px, 7vw, 96px) 0 !important;
}

.erp-hwwc-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: 0 clamp(20px, 3.5vw, 48px);
}

.erp-hwwc-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 1px !important;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  overflow: hidden;
  background: var(--erp-border);
}

.erp-hwwc-card {
  display: flex;
  flex-direction: column;
  padding: clamp(28px, 3.5vw, 48px) !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: var(--erp-bg-alt) !important;
  box-shadow: none !important;
  transition: background 0.22s ease !important;
}

.erp-hwwc-card:hover {
  background: var(--erp-surface) !important;
  transform: none !important;
}

.erp-hwwc-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

.erp-hwwc-path {
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-hwwc-icon {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  color: var(--erp-accent);
}

.erp-hwwc-icon img {
  max-width: 20px;
  max-height: 20px;
}

.erp-hwwc-title {
  margin: 0 0 14px !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(1.5rem, 2.5vw, 2rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.03em;
  color: var(--erp-text) !important;
}

.erp-hwwc-desc {
  margin: 0 0 28px !important;
  flex: 1;
  color: var(--erp-text-soft) !important;
  font-size: 0.96rem !important;
  line-height: 1.72 !important;
}

.erp-hwwc-highlight {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid var(--erp-border);
  border-left: 2px solid var(--erp-accent);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-tag-bg);
  color: var(--erp-text);
  font-family: var(--erp-font-mono);
  font-size: 0.74rem;
  font-weight: 600;
}

.erp-hwwc-highlight-dot {
  width: 6px;
  height: 6px;
  flex: none;
  border-radius: 50%;
  background: var(--erp-accent);
}

@media (max-width: 820px) {
  .erp-hwwc-grid {
    grid-template-columns: 1fr !important;
  }
}
</style>
