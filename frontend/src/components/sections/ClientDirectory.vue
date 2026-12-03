<script setup>
import { computed, ref } from 'vue'
import { industryFilterKey, personInitials } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const DEFAULT_COMPANIES = [
  { company_logo: '', company_name: 'AgriFresh Foods Ltd.', industry: 'FMCG', country: 'Bangladesh' },
  { company_logo: '', company_name: 'GlobalTex Industries', industry: 'RMG / Garments', country: 'Bangladesh' },
  { company_logo: '', company_name: 'UrbanMall Retail Chain', industry: 'Retail', country: 'Bangladesh' },
  { company_logo: '', company_name: 'MediCare Plus', industry: 'Healthcare', country: 'Malaysia' },
  { company_logo: '', company_name: 'BuildRight Properties', industry: 'Real Estate', country: 'UAE' },
  { company_logo: '', company_name: 'HotelPeak Resorts', industry: 'Hospitality', country: 'Nepal' },
  { company_logo: '', company_name: 'TechDist Solutions', industry: 'Distribution', country: 'India' },
  { company_logo: '', company_name: 'Prime Advisory Group', industry: 'Services', country: 'Bangladesh' },
]

const v = computed(() => props.values || {})
const companies = computed(() => {
  const list = v.value.company_card
  return Array.isArray(list) && list.length ? list : DEFAULT_COMPANIES
})

const activeFilter = ref('all')

const industryTabs = computed(() => {
  const seen = new Set()
  const tabs = []
  for (const c of companies.value) {
    const industry = c.industry?.trim()
    if (!industry) continue
    const key = industryFilterKey(industry)
    if (!seen.has(key)) {
      seen.add(key)
      tabs.push({ key, label: industry })
    }
  }
  return tabs
})

const filteredCompanies = computed(() => {
  if (activeFilter.value === 'all') return companies.value
  return companies.value.filter((c) => industryFilterKey(c.industry) === activeFilter.value)
})

const tickerLoops = [0, 1, 2, 3]

const showNote = computed(() => v.value.bottom_text || !v.value.company_card)

const failedLogos = ref(new Set())

function useLogo(src) {
  return src && !failedLogos.value.has(src)
}

function markLogo(src) {
  if (!src || failedLogos.value.has(src)) return
  const next = new Set(failedLogos.value)
  next.add(src)
  failedLogos.value = next
}
</script>

<template>
  <section class="erp-cd-section" id="erpClientDirectory">
    <div class="erp-cd-container">
      <div class="erp-cd-header" id="erpCdHeader">
        <div>
          <span class="erp-cd-kicker">{{ (v.section_tag || 'Client Directory').toUpperCase() }}</span>
          <h2>{{ v.title || '300+ Companies Running on ERPEXTRA' }}</h2>
        </div>
        <p>{{ v.description || 'Browse businesses by industry to see how widely ERPEXTRA is used across sectors.' }}</p>
      </div>

      <div class="erp-cd-tabs" id="erpCdTabs" role="tablist" aria-label="Filter clients by industry">
        <button
          type="button"
          role="tab"
          :aria-selected="activeFilter === 'all'"
          class="erp-cd-tab"
          :class="{ active: activeFilter === 'all' }"
          @click="activeFilter = 'all'"
        >
          All ({{ companies.length }})
        </button>
        <button
          v-for="tab in industryTabs"
          :key="tab.key"
          type="button"
          role="tab"
          :aria-selected="activeFilter === tab.key"
          class="erp-cd-tab"
          :class="{ active: activeFilter === tab.key }"
          @click="activeFilter = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>

      <div class="erp-cd-marquee" id="erpCdGrid">
        <div class="erp-cd-track">
          <div
            v-for="loop in tickerLoops"
            :key="loop"
            class="erp-cd-set"
            :aria-hidden="loop > 0 ? 'true' : undefined"
          >
            <article
              v-for="(company, idx) in filteredCompanies"
              :key="`${loop}-${company.company_name}-${idx}`"
              class="erp-cd-card"
            >
              <div class="erp-cd-logo">
                <img
                  v-if="useLogo(company.company_logo)"
                  :src="company.company_logo"
                  :alt="company.company_name"
                  @error="markLogo(company.company_logo)"
                />
                <template v-else>{{ personInitials(company.company_name, 'O') }}</template>
              </div>
              <div class="erp-cd-info">
                <div class="erp-cd-name">{{ company.company_name || 'Company Name' }}</div>
                <div v-if="company.industry" class="erp-cd-industry">{{ company.industry }}</div>
              </div>
              <span v-if="company.country" class="erp-cd-country">{{ company.country }}</span>
            </article>
          </div>
        </div>
      </div>

      <p v-if="showNote" class="erp-cd-note">
        {{ v.bottom_text || 'Showing representative clients. The full network of 300+ businesses spans additional sectors and regions.' }}
      </p>
    </div>
  </section>
</template>

<style scoped>
.erp-cd-section {
  background: var(--erp-bg-alt) !important;
  border-top: 1px solid var(--erp-border);
  border-bottom: 1px solid var(--erp-border);
  padding: clamp(64px, 8vw, 108px) 0 !important;
}

.erp-cd-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: 0 clamp(20px, 3.5vw, 48px);
}

.erp-cd-header {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: 20px 48px;
  align-items: end;
  margin-bottom: 28px;
  text-align: left !important;
}

.erp-cd-kicker {
  display: block;
  margin-bottom: 10px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-cd-header h2 {
  margin: 0 !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(1.9rem, 3.4vw, 2.9rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.04em !important;
}

.erp-cd-header p {
  margin: 0 !important;
  color: var(--erp-text-soft) !important;
  font-size: 0.95rem;
  line-height: 1.68;
}

.erp-cd-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 0 24px !important;
  justify-content: flex-start !important;
}

.erp-cd-tab {
  padding: 8px 14px;
  border: 1px solid var(--erp-border) !important;
  border-radius: var(--erp-radius-sm) !important;
  background: var(--erp-surface) !important;
  color: var(--erp-text-soft) !important;
  cursor: pointer;
  font-family: var(--erp-font-mono);
  font-size: 0.74rem;
  font-weight: 600;
  box-shadow: none !important;
  transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease !important;
}

.erp-cd-tab:hover {
  border-color: var(--erp-border-2) !important;
  color: var(--erp-text) !important;
  transform: none !important;
}

.erp-cd-tab.active {
  border-color: var(--erp-accent) !important;
  background: var(--erp-accent) !important;
  color: var(--erp-on-accent) !important;
}

.erp-cd-marquee {
  position: relative;
  overflow: hidden;
  border-block: 1px solid var(--erp-border);
  padding-block: var(--space-4);
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent);
  mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent);
}

.erp-cd-track {
  display: flex;
  align-items: center;
  width: max-content;
  animation: erp-cd-marquee 46s linear infinite;
}

.erp-cd-marquee:hover .erp-cd-track {
  animation-play-state: paused;
}

.erp-cd-set {
  display: flex;
  align-items: stretch;
  gap: var(--space-4);
  padding-inline-end: var(--space-4);
}

.erp-cd-card {
  min-width: clamp(240px, 28vw, 320px);
  flex: none;
  border: 1px solid var(--erp-border) !important;
  border-radius: var(--erp-radius-lg);
  display: flex !important;
  align-items: center !important;
  gap: var(--space-4) !important;
  padding: var(--space-4) var(--space-5) !important;
  background: var(--erp-surface) !important;
  box-shadow: var(--erp-shadow-sm) !important;
  text-align: left !important;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    transform var(--erp-dur-fast) var(--erp-ease-out) !important;
}

.erp-cd-card:hover {
  border-color: var(--erp-border-2) !important;
  background: var(--erp-surface-2) !important;
  transform: translateY(-2px) !important;
}

.erp-cd-card[data-hidden='true'] {
  display: none !important;
}

.erp-cd-logo {
  display: grid;
  width: 44px;
  height: 44px;
  flex: none;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.8rem;
  font-weight: 700;
}

.erp-cd-logo img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.erp-cd-info {
  min-width: 0;
  flex: 1;
}

.erp-cd-name {
  color: var(--erp-text);
  font-family: var(--erp-font-display);
  font-size: 1.05rem;
  font-weight: 700;
}

.erp-cd-industry {
  margin-top: 2px;
  color: var(--erp-text-soft);
  font-size: 0.82rem;
}

.erp-cd-country {
  flex: none;
  padding: 4px 10px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-family: var(--erp-font-mono);
  font-size: 0.68rem;
  font-weight: 600;
}

.erp-cd-note {
  margin: 18px 0 0 !important;
  color: var(--erp-text-faint) !important;
  font-size: 0.84rem;
  text-align: left !important;
}

@keyframes erp-cd-marquee {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(-25%);
  }
}

@media (max-width: 860px) {
  .erp-cd-header {
    grid-template-columns: 1fr !important;
  }

  .erp-cd-card {
    min-width: clamp(240px, 62vw, 300px);
  }

  .erp-cd-country {
    font-size: 0.62rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-cd-track {
    width: auto;
    animation: none;
  }

  .erp-cd-set {
    display: none;
    flex-wrap: wrap;
    justify-content: center;
    width: 100%;
    padding: 0;
  }

  .erp-cd-set:first-child {
    display: flex;
  }
}
</style>
