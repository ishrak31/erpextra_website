<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { isInternalRoute, normalizeInternalUrl, sanitizeCopy } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const route = useRoute()
const v = computed(() => props.values || {})

const ROUTE_META = {
  platform: {
    code: '01 // PLATFORM',
    cues: ['One connected platform', 'Flexible workflows', 'Real-time insight'],
  },
  industries: {
    code: '02 // INDUSTRIES',
    cues: ['Manufacturing', 'Distribution', 'Services & Retail'],
  },
  modules: {
    code: '03 // MODULES',
    cues: ['Finance', 'People', 'Operations', 'Insights'],
  },
  'how-we-work': {
    code: '04 // METHODOLOGY',
    cues: ['Discover', 'Design', 'Deliver'],
  },
  clients: {
    code: '05 // CLIENTS',
    cues: ['Client stories', 'Verified scale', 'Global footprint'],
  },
  partners: {
    code: '06 // PARTNERS',
    cues: ['Shared growth', 'Partner enablement', 'Regional & global tiers'],
  },
  resources: {
    code: '07 // RESOURCES',
    cues: ['Guides', 'Video tutorials', 'Downloads'],
  },
  'request-a-demo': {
    code: '08 // CONTACT',
    cues: ['Live walkthrough', 'Direct consultation', '24h response'],
  },
}

const meta = computed(() => ROUTE_META[route.name] || { code: '00 // ERPEXTRA', cues: [] })

const resolvedTag = computed(() => {
  const raw = sanitizeCopy(v.value.section_tag)
  if (route.name === 'partners' && (!raw || raw.toLowerCase() === 'our clients')) {
    return 'Partner Ecosystem'
  }
  return raw || 'ERPExtra'
})

const resolvedTitle = computed(() => {
  const raw = sanitizeCopy(v.value.title)
  if (route.name === 'partners' && raw.startsWith('Trusted by 300+ Businesses')) {
    return 'Build & Scale Your ERP Practice with ERPEXTRA'
  }
  if (route.name === 'resources' && raw === 'Unifying your Enterprise Systems') {
    return 'Knowledge, Guides & Walkthroughs'
  }
  return raw || 'Everything Your Business Needs, On One Platform'
})

const resolvedDesc = computed(() => {
  const raw = sanitizeCopy(v.value.description)
  if (route.name === 'partners' && raw.startsWith('From fast-growing startups to large enterprises')) {
    return 'Join certified implementation partners and regional specialists delivering enterprise ERP deployments worldwide.'
  }
  return raw
})

const showBtns = computed(() => {
  if (v.value.show_buttons !== undefined) return Boolean(v.value.show_buttons)
  if (v.value.hide_buttons !== undefined) return !v.value.hide_buttons
  return Boolean(v.value.primary_button_text || v.value.secondary_button_text)
})

const primaryHref = computed(() => normalizeInternalUrl(v.value.primary_button_link) || '/request-a-demo')
const secondaryHref = computed(() => normalizeInternalUrl(v.value.secondary_button_link) || '/modules')
</script>

<template>
  <section class="erp-top-section erp-top-editorial" id="erpTopSection">
    <div class="erp-top-grid-bg" aria-hidden="true"></div>

    <div class="erp-top-container" id="erpTopInner">
      <div class="erp-top-layout">
        <div class="erp-top-copy">
          <div class="erp-top-meta-row">
            <span class="erp-top-coord">{{ meta.code }}</span>
            <span v-if="resolvedTag" class="erp-top-tag">{{ resolvedTag }}</span>
          </div>

          <h1 class="erp-top-title">{{ resolvedTitle }}</h1>

          <p v-if="resolvedDesc" class="erp-top-desc">{{ resolvedDesc }}</p>

          <div v-if="showBtns" class="erp-top-actions">
            <template v-if="v.primary_button_text">
              <RouterLink
                v-if="isInternalRoute(primaryHref)"
                :to="primaryHref"
                class="erp-top-btn erp-top-btn-primary"
              >
                <span>{{ v.primary_button_text }}</span>
                <span aria-hidden="true">→</span>
              </RouterLink>
              <a v-else :href="primaryHref" class="erp-top-btn erp-top-btn-primary">
                <span>{{ v.primary_button_text }}</span>
                <span aria-hidden="true">→</span>
              </a>
            </template>

            <template v-if="v.secondary_button_text">
              <RouterLink
                v-if="isInternalRoute(secondaryHref)"
                :to="secondaryHref"
                class="erp-top-btn erp-top-btn-secondary"
              >
                {{ v.secondary_button_text }}
              </RouterLink>
              <a v-else :href="secondaryHref" class="erp-top-btn erp-top-btn-secondary">
                {{ v.secondary_button_text }}
              </a>
            </template>
          </div>
        </div>

        <div class="erp-top-diagram" aria-hidden="true">
          <svg v-if="route.name === 'platform'" viewBox="0 0 240 180" fill="none">
            <rect x="20" y="20" width="200" height="140" rx="8" stroke="currentColor" stroke-opacity="0.18" />
            <path d="M20 56H220M86 56V160M154 56V160M86 108H220" stroke="currentColor" stroke-opacity="0.16" />
            <rect x="34" y="70" width="38" height="38" rx="4" fill="var(--erp-accent)" fill-opacity="0.15" stroke="var(--erp-accent)" />
            <circle cx="53" cy="89" r="5" fill="var(--erp-accent)" />
            <rect x="102" y="70" width="36" height="8" rx="2" fill="currentColor" fill-opacity="0.25" />
            <rect x="102" y="86" width="26" height="6" rx="2" fill="currentColor" fill-opacity="0.14" />
            <rect x="170" y="70" width="36" height="8" rx="2" fill="currentColor" fill-opacity="0.25" />
            <rect x="170" y="122" width="36" height="22" rx="4" stroke="var(--erp-accent)" stroke-opacity="0.55" />
          </svg>

          <svg v-else-if="route.name === 'industries'" viewBox="0 0 240 180" fill="none">
            <path d="M24 148H216" stroke="currentColor" stroke-opacity="0.22" />
            <rect x="36" y="88" width="34" height="60" rx="3" stroke="currentColor" stroke-opacity="0.24" />
            <rect x="84" y="60" width="34" height="88" rx="3" stroke="currentColor" stroke-opacity="0.32" />
            <rect x="132" y="34" width="34" height="114" rx="3" fill="var(--erp-accent)" fill-opacity="0.12" stroke="var(--erp-accent)" />
            <rect x="180" y="74" width="28" height="74" rx="3" stroke="currentColor" stroke-opacity="0.24" />
            <path d="M40 44L98 32L149 20L194 48" stroke="var(--erp-accent)" stroke-dasharray="3 4" />
            <circle cx="149" cy="20" r="4" fill="var(--erp-accent)" />
          </svg>

          <svg v-else-if="route.name === 'modules'" viewBox="0 0 240 180" fill="none">
            <rect x="28" y="24" width="54" height="58" rx="6" fill="var(--erp-accent)" fill-opacity="0.14" stroke="var(--erp-accent)" />
            <rect x="93" y="24" width="54" height="58" rx="6" stroke="currentColor" stroke-opacity="0.22" />
            <rect x="158" y="24" width="54" height="58" rx="6" stroke="currentColor" stroke-opacity="0.22" />
            <rect x="28" y="96" width="54" height="58" rx="6" stroke="currentColor" stroke-opacity="0.22" />
            <rect x="93" y="96" width="54" height="58" rx="6" stroke="currentColor" stroke-opacity="0.22" />
            <rect x="158" y="96" width="54" height="58" rx="6" stroke="currentColor" stroke-opacity="0.22" />
            <circle cx="55" cy="53" r="6" fill="var(--erp-accent)" />
          </svg>

          <svg v-else-if="route.name === 'how-we-work'" viewBox="0 0 240 180" fill="none">
            <path d="M26 130H214" stroke="currentColor" stroke-opacity="0.18" />
            <path d="M36 130C78 130 82 54 126 54C166 54 168 92 204 42" stroke="var(--erp-accent)" stroke-width="2" />
            <circle cx="36" cy="130" r="5" fill="currentColor" fill-opacity="0.4" />
            <circle cx="126" cy="54" r="5" fill="currentColor" fill-opacity="0.7" />
            <circle cx="204" cy="42" r="6" fill="var(--erp-accent)" />
          </svg>

          <svg v-else-if="route.name === 'partners' || route.name === 'clients'" viewBox="0 0 240 180" fill="none">
            <circle cx="120" cy="90" r="54" stroke="currentColor" stroke-opacity="0.16" />
            <circle cx="120" cy="90" r="28" stroke="currentColor" stroke-opacity="0.26" />
            <path d="M40 90H200M120 22V158" stroke="currentColor" stroke-opacity="0.12" />
            <circle cx="120" cy="90" r="6" fill="var(--erp-accent)" />
            <circle cx="74" cy="60" r="4" fill="currentColor" fill-opacity="0.6" />
            <circle cx="166" cy="120" r="4" fill="currentColor" fill-opacity="0.6" />
            <circle cx="162" cy="56" r="4" stroke="var(--erp-accent)" stroke-width="1.5" />
          </svg>

          <svg v-else viewBox="0 0 240 180" fill="none">
            <rect x="28" y="28" width="184" height="124" rx="8" stroke="currentColor" stroke-opacity="0.2" />
            <path d="M52 64H152M52 88H188M52 112H128" stroke="currentColor" stroke-opacity="0.26" stroke-width="2" stroke-linecap="round" />
            <circle cx="176" cy="116" r="14" fill="var(--erp-accent)" fill-opacity="0.15" stroke="var(--erp-accent)" />
            <path d="M172 116L175 119L181 113" stroke="var(--erp-accent)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>
      </div>

      <div v-if="meta.cues.length" class="erp-top-baseline">
        <span v-for="(cue, idx) in meta.cues" :key="cue" class="erp-top-cue">
          <b>0{{ idx + 1 }}</b>
          <span>{{ cue }}</span>
        </span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-top-editorial {
  position: relative;
  overflow: clip;
  padding: clamp(92px, 11vh, 132px) 0 0 !important;
  border-bottom: 1px solid var(--erp-border);
  background: var(--erp-bg) !important;
  text-align: left !important;
}

.erp-top-editorial::before,
.erp-top-editorial::after {
  display: none !important;
}

.erp-top-grid-bg {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image:
    linear-gradient(var(--erp-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--erp-grid) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: radial-gradient(ellipse at 75% 30%, #000 0%, transparent 72%);
  opacity: 0.65;
}

.erp-top-container {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: var(--erp-container-max) !important;
  margin: 0 auto !important;
  padding: 0 clamp(20px, 3.5vw, 48px) !important;
  border: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  text-align: left !important;
}

.erp-top-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(200px, 280px);
  gap: clamp(28px, 4vw, 64px);
  align-items: center;
  padding-bottom: clamp(44px, 6vh, 72px);
}

.erp-top-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 22px;
}

.erp-top-coord {
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.12em;
}

.erp-top-tag {
  margin: 0 !important;
  padding: 4px 10px !important;
  border: 1px solid var(--erp-border) !important;
  border-radius: var(--erp-radius-sm) !important;
  background: var(--erp-surface) !important;
  color: var(--erp-text-soft) !important;
  font-family: var(--erp-font-mono) !important;
  font-size: 0.68rem !important;
  font-weight: 600 !important;
  letter-spacing: 0.08em !important;
  text-transform: uppercase;
}

.erp-top-title {
  max-width: 18ch;
  margin: 0 0 20px !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(2.4rem, 5.2vw, 4.4rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.045em !important;
  line-height: 1.03 !important;
  color: var(--erp-text) !important;
  background: none !important;
  -webkit-text-fill-color: currentColor !important;
  filter: none !important;
}

.erp-top-desc {
  max-width: 60ch;
  margin: 0 !important;
  color: var(--erp-text-soft) !important;
  font-size: clamp(1rem, 1.3vw, 1.12rem) !important;
  font-weight: 400 !important;
  line-height: 1.7 !important;
}

.erp-top-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
  justify-content: flex-start !important;
}

.erp-top-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border-radius: var(--erp-radius-md);
  font-size: 0.9rem;
  font-weight: 700;
  text-decoration: none;
  transition: transform 0.2s ease, background 0.2s ease, border-color 0.2s ease;
}

.erp-top-btn::after {
  display: none !important;
}

.erp-top-btn-primary {
  background: var(--erp-accent) !important;
  color: var(--erp-on-accent) !important;
  border: 1px solid var(--erp-accent) !important;
  box-shadow: none !important;
}

.erp-top-btn-primary:hover {
  background: var(--erp-accent-hover) !important;
  transform: translateY(-2px);
}

.erp-top-btn-secondary {
  background: var(--erp-surface) !important;
  color: var(--erp-text) !important;
  border: 1px solid var(--erp-border-2) !important;
}

.erp-top-btn-secondary:hover {
  border-color: var(--erp-accent) !important;
  color: var(--erp-accent) !important;
}

.erp-top-diagram {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
  color: var(--erp-text);
}

.erp-top-diagram svg {
  width: 100%;
  height: auto;
  display: block;
}

.erp-top-baseline {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 36px;
  padding: 18px 0;
  border-top: 1px solid var(--erp-border);
}

.erp-top-cue {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: var(--erp-text-soft);
  font-family: var(--erp-font-mono);
  font-size: 0.74rem;
  font-weight: 500;
}

.erp-top-cue b {
  color: var(--erp-accent);
  font-weight: 700;
}

@media (max-width: 900px) {
  .erp-top-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-top-diagram {
    display: none;
  }
}
</style>
