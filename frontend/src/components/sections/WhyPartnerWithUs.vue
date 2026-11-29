<script setup>
import { computed } from 'vue'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const DEFAULT_CARDS = [
  { card_icon: '', card_title: 'Revenue Sharing', card_desc: 'Earn competitive commissions on every deal. Our transparent revenue-sharing model ensures fair rewards.' },
  { card_icon: '', card_title: 'Dedicated Support', card_desc: 'Get 24/7 technical support, pre-sales assistance, and a dedicated partner success manager.' },
  { card_icon: '', card_title: 'Training & Certification', card_desc: 'Access comprehensive training programs, certification courses, and exclusive resources.' },
  { card_icon: '', card_title: 'Marketing Enablement', card_desc: 'Leverage co-branded materials, case studies, and joint campaigns to close deals faster.' },
  { card_icon: '', card_title: 'Global Network', card_desc: 'Join partners across 20+ countries. Share insights and expand your reach.' },
  { card_icon: '', card_title: 'Platform Flexibility', card_desc: 'Customize ERPEXTRA for unique client needs without starting from scratch.' },
]

const v = computed(() => props.values || {})
const cards = computed(() => {
  const list = v.value.card
  return Array.isArray(list) && list.length ? list : DEFAULT_CARDS
})
</script>

<template>
  <section class="erp-wpu-section" id="erpWhyPartnerWithUs">
    <div class="erp-wpu-container">
      <div class="erp-wpu-layout">
        <div class="erp-wpu-header" id="erpWpuHeader">
          <span class="erp-wpu-kicker">// {{ (v.section_tag || 'Why Partner With Us').toUpperCase() }}</span>
          <h2>{{ v.title || 'Benefits of Joining Our Partner Network' }}</h2>
          <p>{{ v.description || 'Everything you need to build a thriving ERP practice, all in one place.' }}</p>
        </div>

        <div class="erp-wpu-grid">
          <article v-for="(item, idx) in cards" :key="idx" class="erp-wpu-card">
            <span class="erp-wpu-idx">{{ String(idx + 1).padStart(2, '0') }}</span>
            <h3>{{ item.card_title || 'Benefit Title' }}</h3>
            <p>{{ item.card_desc || 'Benefit description goes here.' }}</p>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-wpu-section {
  background: var(--erp-bg) !important;
  padding: clamp(64px, 8vw, 108px) 0 !important;
}

.erp-wpu-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: 0 clamp(20px, 3.5vw, 48px);
}

.erp-wpu-layout {
  display: grid;
  grid-template-columns: minmax(250px, 0.36fr) minmax(0, 0.64fr);
  gap: clamp(28px, 4vw, 64px);
  align-items: start;
}

.erp-wpu-header {
  position: sticky;
  top: calc(var(--erp-nav-height, 60px) + var(--space-6));
  text-align: left !important;
  margin: 0 !important;
}

.erp-wpu-kicker {
  display: block;
  margin-bottom: 12px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-wpu-header h2 {
  margin: 0 0 14px !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(1.85rem, 3.2vw, 2.7rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.04em !important;
}

.erp-wpu-header p {
  margin: 0 !important;
  color: var(--erp-text-soft) !important;
  font-size: 0.95rem;
  line-height: 1.68;
}

.erp-wpu-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 1px !important;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  overflow: hidden;
  background: var(--erp-border);
}

.erp-wpu-card {
  min-width: 0;
  padding: 26px !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: var(--erp-bg-alt) !important;
  box-shadow: none !important;
}

.erp-wpu-card:last-child:nth-child(odd) {
  grid-column: 1 / -1;
}

.erp-wpu-card:hover {
  background: var(--erp-surface) !important;
  transform: none !important;
}

.erp-wpu-idx {
  display: block;
  margin-bottom: 14px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
}

.erp-wpu-card h3 {
  margin: 0 0 8px !important;
  font-family: var(--erp-font-display) !important;
  font-size: 1.12rem !important;
  font-weight: 700 !important;
}

.erp-wpu-card p {
  margin: 0 !important;
  color: var(--erp-text-soft) !important;
  font-size: 0.86rem !important;
  line-height: 1.6 !important;
}

@media (max-width: 900px) {
  .erp-wpu-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-wpu-header {
    position: static;
  }
}

@media (max-width: 580px) {
  .erp-wpu-grid {
    grid-template-columns: minmax(0, 1fr) !important;
  }

  .erp-wpu-card:last-child:nth-child(odd) {
    grid-column: auto;
  }
}
</style>
