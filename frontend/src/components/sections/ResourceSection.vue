<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { isInternalRoute, normalizeInternalUrl } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const DEFAULT_CARDS = [
  { icon: '', card_title: 'Getting Started Guide', card_desc: 'Your complete onboarding walkthrough — from first login to your first live transaction.', time_to_read: '15 min read', level: 'Beginner', read_guide_link: '#' },
  { icon: '', card_title: 'Finance & Accounting', card_desc: 'Master the full accounts module — chart of accounts, journal entries, and financial statements.', time_to_read: '45 min read', level: 'Intermediate', read_guide_link: '#' },
  { icon: '', card_title: 'Workflow Automation', card_desc: 'Build no-code approval workflows, automated notifications, and escalation rules.', time_to_read: '25 min read', level: 'Intermediate', read_guide_link: '#' },
  { icon: '', card_title: 'Custom Reports & Dashboards', card_desc: 'Design drag-and-drop reports and build role-specific dashboards from your live data.', time_to_read: '30 min read', level: 'Advanced', read_guide_link: '#' },
]

const v = computed(() => props.values || {})
const cards = computed(() => {
  const list = v.value.card
  return Array.isArray(list) && list.length ? list : DEFAULT_CARDS
})

function guideHref(item) {
  return normalizeInternalUrl(item.read_guide_link)
}
</script>

<template>
  <section class="erp-section erp-resource" id="erpResourceSection">
    <div class="erp-container">
      <div class="erp-rs-header" id="erpRsHeader">
        <div>
          <span class="erp-rs-kicker">// {{ (v.section_tag || 'Resources').toUpperCase() }}</span>
          <h2 class="erp-title">{{ v.title || 'Guides & Documentation' }}</h2>
        </div>
        <span class="erp-rs-count">{{ cards.length }} curated guides</span>
      </div>

      <div class="erp-rs-grid">
        <article v-for="(item, idx) in cards" :key="idx" class="erp-rs-card">
          <div class="erp-rs-top">
            <span class="erp-rs-idx">GUIDE {{ String(idx + 1).padStart(2, '0') }}</span>
            <div class="erp-rs-meta">
              <span v-if="item.time_to_read" class="erp-rs-meta-item">{{ item.time_to_read }}</span>
              <span v-if="item.level" class="erp-rs-meta-pill">{{ item.level }}</span>
            </div>
          </div>

          <div class="erp-rs-card-body">
            <h3>{{ item.card_title }}</h3>
            <p class="erp-desc">{{ item.card_desc }}</p>
          </div>

          <div class="erp-rs-footer">
            <template v-if="guideHref(item)">
              <RouterLink v-if="isInternalRoute(guideHref(item))" :to="guideHref(item)" class="erp-rs-link">
                <span>Read Guide</span>
                <span aria-hidden="true">→</span>
              </RouterLink>
              <a v-else :href="guideHref(item)" class="erp-rs-link">
                <span>Read Guide</span>
                <span aria-hidden="true">→</span>
              </a>
            </template>
            <span v-else class="erp-rs-soon">Guide Coming Soon</span>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-resource {
  background: var(--erp-bg) !important;
  padding: clamp(64px, 8vw, 104px) 0 !important;
}

.erp-rs-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px 32px;
  margin-bottom: clamp(28px, 4vw, 44px);
  text-align: left !important;
}

.erp-rs-kicker {
  display: block;
  margin-bottom: 10px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-rs-header .erp-title {
  margin: 0 !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(1.9rem, 3.4vw, 2.9rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.04em !important;
}

.erp-rs-count {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.74rem;
}

.erp-rs-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 1px !important;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  overflow: hidden;
  background: var(--erp-border);
}

.erp-rs-card {
  display: flex;
  flex-direction: column;
  padding: clamp(24px, 3vw, 34px) !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: var(--erp-bg-alt) !important;
  box-shadow: none !important;
  transition: background 0.2s ease !important;
}

.erp-rs-card:hover {
  background: var(--erp-surface) !important;
  transform: none !important;
}

.erp-rs-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 18px;
}

.erp-rs-idx {
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.erp-rs-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.erp-rs-meta-item {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.7rem;
}

.erp-rs-meta-pill {
  padding: 2px 8px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-family: var(--erp-font-mono);
  font-size: 0.65rem;
  font-weight: 600;
}

.erp-rs-card-body {
  flex: 1;
}

.erp-rs-card-body h3 {
  margin: 0 0 8px !important;
  font-family: var(--erp-font-display) !important;
  font-size: 1.24rem !important;
  font-weight: 700 !important;
}

.erp-rs-card-body .erp-desc {
  margin: 0 0 22px;
  color: var(--erp-text-soft);
  font-size: 0.88rem;
  line-height: 1.62;
}

.erp-rs-footer {
  padding-top: 14px;
  border-top: 1px solid var(--erp-border);
}

.erp-rs-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.78rem;
  font-weight: 700;
  text-decoration: none;
}

.erp-rs-soon {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

@media (max-width: 780px) {
  .erp-rs-grid {
    grid-template-columns: 1fr !important;
  }
}
</style>
