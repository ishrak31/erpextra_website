<script setup>
import { computed } from 'vue'
import { parseBulletLines } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const DEFAULT_CARDS = [
  { partnership_type: 'Gold Partner', card_title: 'Gold Partner', card_description: 'Our highest-tier partners with deep product expertise, dedicated project delivery teams, and a proven track record of large-scale deployments.', main_features: '- Dedicated partner success manager\n- Co-branded marketing materials\n- Priority technical support & SLA\n- Revenue sharing up to 25%\n- Early access to new features\n- Annual partner summit invitation', button_text: 'Apply for Gold →' },
  { partnership_type: 'Silver Partner', card_title: 'Silver Partner', card_description: 'Certified implementation partners delivering reliable ERPEXTRA deployments across industries with full access to training and support resources.', main_features: '- Certified partner portal access\n- Full training & certification library\n- Standard technical support\n- Revenue sharing up to 15%\n- Partner directory listing\n- Quarterly product updates', button_text: 'Apply for Silver →' },
  { partnership_type: 'Regional Partner', card_title: 'Regional Partner', card_description: 'Local experts with deep market knowledge who resell and implement ERPEXTRA solutions within specific geographies, industries, or verticals.', main_features: '- Localization & regional support\n- Reseller license rights\n- Introductory sales training\n- Revenue sharing up to 10%\n- Use of ERPEXTRA partner logo\n- Online training resources', button_text: 'Apply as Regional →' },
]

const v = computed(() => props.values || {})
const cards = computed(() => {
  const list = v.value.card
  return Array.isArray(list) && list.length ? list : DEFAULT_CARDS
})

const cleanTitle = computed(() =>
  String(v.value.title || 'Three Levels of <span class="erp-pt-gradient">Partnership Excellence</span>')
)

function variant(type) {
  if (type === 'Gold Partner') return 'gold'
  if (type === 'Silver Partner') return 'silver'
  return 'regional'
}
</script>

<template>
  <section class="erp-pt-section" id="erpPartnershipTiers">
    <div class="erp-pt-container">
      <div class="erp-pt-header" id="erpPtHeader">
        <div>
          <span class="erp-pt-kicker">{{ (v.section_tag || 'Partnership Tiers').toUpperCase() }}</span>
          <h2 v-html="cleanTitle"></h2>
        </div>
        <p>{{ v.description || 'Our tiered program is designed to reward commitment and expertise with more resources, co-marketing, and revenue sharing.' }}</p>
      </div>

      <div class="erp-pt-grid">
        <article
          v-for="(item, idx) in cards"
          :key="idx"
          class="erp-pt-card"
          :class="variant(item.partnership_type || 'Regional Partner')"
        >
          <div class="erp-pt-badge" :class="variant(item.partnership_type || 'Regional Partner')">
            TIER 0{{ idx + 1 }} · {{ item.partnership_type || 'Regional Partner' }}
          </div>

          <h3>{{ item.card_title || item.partnership_type || 'Regional Partner' }}</h3>
          <p>{{ item.card_description || 'Add a short description for this partnership tier.' }}</p>

          <ul v-if="item.main_features" class="erp-pt-perks">
            <li v-for="(feature, fIdx) in parseBulletLines(item.main_features)" :key="fIdx">
              <span class="erp-pt-check" aria-hidden="true">✓</span>
              <span>{{ feature }}</span>
            </li>
          </ul>

          <a href="#erpJoinTheNetwork" class="erp-pt-btn" :class="variant(item.partnership_type || 'Regional Partner')">
            <span>{{ String(item.button_text || 'Apply Now').replace(/→/g, '').trim() }}</span>
            <span aria-hidden="true">→</span>
          </a>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-pt-section {
  background: var(--erp-bg) !important;
  padding: clamp(64px, 8vw, 108px) 0 !important;
}

.erp-pt-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: 0 clamp(20px, 3.5vw, 48px);
}

.erp-pt-header {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: 20px 48px;
  align-items: end;
  margin-bottom: clamp(32px, 4.5vw, 48px);
  text-align: left !important;
}

.erp-pt-kicker {
  display: block;
  margin-bottom: 10px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-pt-header h2 {
  margin: 0 !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(1.9rem, 3.4vw, 2.9rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.04em !important;
}

.erp-pt-header :deep(.erp-pt-gradient) {
  color: var(--erp-accent) !important;
  background: none !important;
  -webkit-text-fill-color: currentColor !important;
}

.erp-pt-header p {
  margin: 0 !important;
  color: var(--erp-text-soft) !important;
  font-size: 0.95rem;
  line-height: 1.68;
}

.erp-pt-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)) !important;
  gap: 16px !important;
}

.erp-pt-card {
  display: flex;
  flex-direction: column;
  padding: clamp(24px, 3vw, 34px) !important;
  border: 1px solid var(--erp-border) !important;
  border-radius: var(--erp-radius-lg) !important;
  background: var(--erp-bg-alt) !important;
  box-shadow: none !important;
}

.erp-pt-card.gold {
  border-color: var(--erp-accent) !important;
  border-top-width: 3px !important;
  background: var(--erp-surface) !important;
}

.erp-pt-badge {
  display: inline-block;
  align-self: flex-start;
  margin-bottom: 18px;
  padding: 4px 10px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  font-family: var(--erp-font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--erp-text-soft);
}

.erp-pt-badge.gold {
  border-color: var(--erp-accent);
  background: var(--erp-tag-bg);
  color: var(--erp-accent);
}

.erp-pt-card h3 {
  margin: 0 0 10px !important;
  font-family: var(--erp-font-display) !important;
  font-size: 1.45rem !important;
  font-weight: 700 !important;
}

.erp-pt-card > p {
  margin: 0 0 22px !important;
  color: var(--erp-text-soft) !important;
  font-size: 0.88rem !important;
  line-height: 1.6 !important;
}

.erp-pt-perks {
  display: grid;
  gap: 10px;
  margin: 0 0 26px;
  padding: 18px 0 0;
  border-top: 1px solid var(--erp-border);
  list-style: none;
  flex: 1;
}

.erp-pt-perks li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  color: var(--erp-text-soft);
  font-size: 0.84rem;
  line-height: 1.5;
}

.erp-pt-check {
  color: var(--erp-accent);
  font-weight: 700;
}

.erp-pt-btn {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 18px;
  border: 1px solid var(--erp-border-2) !important;
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface) !important;
  color: var(--erp-text) !important;
  font-size: 0.86rem;
  font-weight: 700;
  text-decoration: none !important;
  transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease;
}

.erp-pt-btn::after {
  display: none !important;
}

.erp-pt-btn.gold {
  border-color: var(--erp-accent) !important;
  background: var(--erp-accent) !important;
  color: var(--erp-on-accent) !important;
}

.erp-pt-btn:hover {
  border-color: var(--erp-accent) !important;
  background: var(--erp-accent) !important;
  color: var(--erp-on-accent) !important;
}

@media (max-width: 960px) {
  .erp-pt-header,
  .erp-pt-grid {
    grid-template-columns: 1fr !important;
  }
}
</style>
