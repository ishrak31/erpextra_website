<script setup>
import { computed, ref } from 'vue'
import { sanitizeCopy } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const DEFAULT_COUNTRIES = [
  { country_name: 'Bangladesh', flag: '🇧🇩', number_of_clients: '180' },
  { country_name: 'India', flag: '🇮🇳', number_of_clients: '30' },
  { country_name: 'UAE', flag: '🇦🇪', number_of_clients: '25' },
  { country_name: 'Singapore', flag: '🇸🇬', number_of_clients: '10' },
  { country_name: 'Malaysia', flag: '🇲🇾', number_of_clients: '8' },
  { country_name: 'Nepal', flag: '🇳🇵', number_of_clients: '12' },
  { country_name: 'Pakistan', flag: '🇵🇰', number_of_clients: '8' },
  { country_name: 'Maldives', flag: '🇲🇻', number_of_clients: '5' },
  { country_name: 'United Kingdom', flag: '🇬🇧', number_of_clients: '6' },
  { country_name: 'USA', flag: '🇺🇸', number_of_clients: '4' },
]

const v = computed(() => props.values || {})
const countries = computed(() => {
  const list = v.value.country
  return Array.isArray(list) && list.length ? list : DEFAULT_COUNTRIES
})

const countryCount = computed(() => v.value.number_of_countries ?? 12)

const sectionTag = computed(() => sanitizeCopy(v.value.section_tag || 'Global Reach'))

const titleText = computed(() => {
  const raw = sanitizeCopy(v.value.title || 'Operating Across {count}+ Countries')
  return raw.replace('{count}', String(countryCount.value))
})

const maxClients = computed(() =>
  Math.max(1, ...countries.value.map((c) => parseInt(String(c.number_of_clients || '0').replace(/\D/g, ''), 10) || 0))
)

function barWidth(item) {
  const n = parseInt(String(item.number_of_clients || '0').replace(/\D/g, ''), 10) || 0
  return `${Math.max(10, Math.round((n / maxClients.value) * 100))}%`
}

function isFlagImage(flag) {
  return flag && String(flag).startsWith('/')
}

const failedFlags = ref(new Set())

function useFlag(flag) {
  return isFlagImage(flag) && !failedFlags.value.has(flag)
}

function markFlag(src) {
  if (!src || failedFlags.value.has(src)) return
  const next = new Set(failedFlags.value)
  next.add(src)
  failedFlags.value = next
}

function flagMark(item) {
  const name = String(item.country_name || '').trim()
  return (name.slice(0, 2) || '—').toUpperCase()
}
</script>

<template>
  <section class="erp-gr-section" id="erpGlobarReach">
    <div class="erp-gr-container">
      <div class="erp-gr-layout">
        <div class="erp-gr-header" id="erpGrHeader">
          <span class="erp-gr-kicker">// {{ sectionTag.toUpperCase() }}</span>
          <div class="erp-gr-big-num">{{ countryCount }}<span>+</span></div>
          <h2>{{ titleText }}</h2>
          <p>{{ v.description || 'From South Asia to the Middle East, Europe, and beyond, ERPEXTRA powers businesses on every scale.' }}</p>
        </div>

        <div class="erp-gr-grid">
          <div v-for="(item, idx) in countries" :key="idx" class="erp-gr-item">
            <div class="erp-gr-row-top">
              <div class="erp-gr-flag">
                <img
                  v-if="useFlag(item.flag)"
                  :src="item.flag"
                  alt=""
                  @error="markFlag(item.flag)"
                />
                <template v-else-if="item.flag && !isFlagImage(item.flag)">{{ item.flag }}</template>
                <template v-else>{{ flagMark(item) }}</template>
              </div>
              <div class="erp-gr-country">{{ item.country_name || 'Country' }}</div>
              <div class="erp-gr-count">+{{ item.number_of_clients || '0' }} Clients</div>
            </div>
            <div class="erp-gr-bar" aria-hidden="true">
              <span :style="{ width: barWidth(item) }"></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-gr-section {
  background: var(--erp-bg) !important;
  padding: clamp(64px, 8vw, 108px) 0 !important;
}

.erp-gr-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: 0 clamp(20px, 3.5vw, 48px);
}

.erp-gr-layout {
  display: grid;
  grid-template-columns: minmax(250px, 0.38fr) minmax(0, 0.62fr);
  gap: clamp(28px, 4vw, 60px);
  align-items: start;
}

.erp-gr-header {
  text-align: left !important;
  margin: 0 !important;
}

.erp-gr-kicker {
  display: block;
  margin-bottom: 14px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-gr-big-num {
  margin-bottom: 12px;
  font-family: var(--erp-font-display);
  font-size: clamp(3.2rem, 6vw, 4.8rem);
  font-weight: 800;
  line-height: 0.9;
  letter-spacing: -0.05em;
  color: var(--erp-text);
}

.erp-gr-big-num span {
  color: var(--erp-accent);
}

.erp-gr-header h2 {
  margin: 0 0 12px !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(1.5rem, 2.5vw, 2.1rem) !important;
  font-weight: 700 !important;
  color: var(--erp-text) !important;
}

.erp-gr-header p {
  margin: 0 !important;
  color: var(--erp-text-soft) !important;
  font-size: 0.94rem;
  line-height: 1.68;
}

.erp-gr-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 1px !important;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  overflow: hidden;
  background: var(--erp-border);
}

.erp-gr-item {
  padding: 18px 20px !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: var(--erp-bg-alt) !important;
  box-shadow: none !important;
}

.erp-gr-item:hover {
  background: var(--erp-surface) !important;
  transform: none !important;
}

.erp-gr-row-top {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.erp-gr-flag {
  font-size: 1.15rem;
  line-height: 1;
}

.erp-gr-flag img {
  width: 20px;
  height: 15px;
  object-fit: cover;
  border-radius: 2px;
}

.erp-gr-country {
  flex: 1;
  color: var(--erp-text);
  font-weight: 650;
  font-size: 0.94rem;
}

.erp-gr-count {
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
}

.erp-gr-bar {
  width: 100%;
  height: 3px;
  border-radius: 999px;
  background: var(--erp-border);
  overflow: hidden;
}

.erp-gr-bar span {
  display: block;
  height: 100%;
  background: var(--erp-accent);
}

@media (max-width: 900px) {
  .erp-gr-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 580px) {
  .erp-gr-grid {
    grid-template-columns: 1fr !important;
  }
}
</style>
