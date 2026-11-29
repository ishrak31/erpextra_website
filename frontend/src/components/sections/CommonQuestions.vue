<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const DEFAULT_ITEMS = [
  { question: 'How long does a typical ERP implementation take?', answer: 'Implementation timelines vary based on business complexity. A standard implementation for a mid-sized company typically ranges from 4 to 12 weeks, including data migration, configuration, and team training.' },
  { question: 'Can I migrate my data from my existing system?', answer: 'Yes, we provide robust data migration tools and services. You can import customers, suppliers, items, and historical transactions from spreadsheets or directly via our high-speed APIs from systems like Tally, SAP, or Sage.' },
  { question: 'Is ERPEXTRA a cloud-based or on-premise solution?', answer: 'We offer both. Most clients prefer our secure Cloud hosting for ease of access and maintenance, but for organizations with specific regulatory requirements, we provide a full On-Premise deployment option.' },
  { question: 'How do you handle security and data backups?', answer: 'Security is our top priority. We use industry-standard encryption, role-based access controls, and automated daily backups across multiple geographical regions to ensure your data is always safe and recoverable.' },
  { question: 'What kind of support do you provide after go-live?', answer: 'We offer tiered support packages including 24/7 technical assistance, dedicated account managers, and access to our comprehensive knowledge base and community forum to ensure your operations run smoothly.' },
]

const v = computed(() => props.values || {})
const items = computed(() => {
  const cards = v.value.cards
  return Array.isArray(cards) && cards.length ? cards : DEFAULT_ITEMS
})

const openIndex = ref(0)

function toggle(idx) {
  openIndex.value = openIndex.value === idx ? null : idx
}
</script>

<template>
  <section class="erp-faq-section" id="erpFaqSection">
    <div class="erp-faq-container">
      <div class="erp-faq-layout">
        <div class="erp-faq-header" id="erpFaqHeader">
          <span class="erp-faq-tag">// {{ (v.section_tag || 'F.A.Q').toUpperCase() }}</span>
          <h2>{{ v.title || 'Common Questions' }}</h2>
          <p>{{ v.desc || 'Everything you need to know about implementing and using ERPEXTRA for your business growth.' }}</p>
        </div>

        <div class="erp-faq-list">
          <div
            v-for="(item, idx) in items"
            :key="idx"
            class="erp-faq-item"
            :class="{ active: openIndex === idx }"
          >
            <button
              class="erp-faq-trigger"
              type="button"
              :aria-expanded="openIndex === idx ? 'true' : 'false'"
              @click="toggle(idx)"
            >
              <span class="erp-faq-idx">0{{ idx + 1 }}</span>
              <h3>{{ item.question || 'Question goes here?' }}</h3>
              <span class="erp-faq-plus" aria-hidden="true">+</span>
            </button>
            <div class="erp-faq-content">
              <div class="erp-faq-content-inner">
                <p>{{ item.answer || 'Answer content will be displayed here.' }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-faq-section {
  background: var(--erp-bg) !important;
  padding: clamp(64px, 8vw, 108px) 0 !important;
}

.erp-faq-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: 0 clamp(20px, 3.5vw, 48px);
}

.erp-faq-layout {
  display: grid;
  grid-template-columns: minmax(250px, 0.36fr) minmax(0, 0.64fr);
  gap: clamp(28px, 4vw, 60px);
  align-items: start;
}

.erp-faq-header {
  position: sticky;
  top: calc(var(--erp-nav-height, 60px) + var(--space-6));
  text-align: left !important;
  margin: 0 !important;
}

.erp-faq-tag {
  display: block;
  margin-bottom: 12px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-faq-header h2 {
  margin: 0 0 12px !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(1.9rem, 3.2vw, 2.7rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.04em !important;
}

.erp-faq-header p {
  margin: 0 !important;
  color: var(--erp-text-soft) !important;
  font-size: 0.94rem;
  line-height: 1.65;
}

.erp-faq-list {
  border-top: 1px solid var(--erp-border);
}

.erp-faq-item {
  border: 0 !important;
  border-bottom: 1px solid var(--erp-border) !important;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
}

.erp-faq-trigger {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 16px;
  padding: 20px 8px;
  border: 0;
  background: transparent;
  color: var(--erp-text);
  cursor: pointer;
  text-align: left;
}

.erp-faq-idx {
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
}

.erp-faq-trigger h3 {
  flex: 1;
  margin: 0 !important;
  font-family: var(--erp-font-display) !important;
  font-size: 1.06rem !important;
  font-weight: 650 !important;
}

.erp-faq-plus {
  display: grid;
  width: 28px;
  height: 28px;
  flex: none;
  place-items: center;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  color: var(--erp-text-soft);
  font-family: var(--erp-font-mono);
  font-size: 1rem;
  transition: transform 0.24s ease, border-color 0.2s ease, color 0.2s ease;
}

.erp-faq-item.active .erp-faq-plus {
  transform: rotate(45deg);
  border-color: var(--erp-accent);
  color: var(--erp-accent);
}

.erp-faq-content {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.28s cubic-bezier(0.16, 1, 0.3, 1);
}

.erp-faq-item.active .erp-faq-content {
  grid-template-rows: 1fr;
}

.erp-faq-content-inner {
  overflow: hidden;
}

.erp-faq-content-inner p {
  margin: 0;
  padding: 0 8px 20px 38px;
  color: var(--erp-text-soft);
  font-size: 0.9rem;
  line-height: 1.65;
}

@media (max-width: 900px) {
  .erp-faq-layout {
    grid-template-columns: 1fr;
  }

  .erp-faq-header {
    position: static;
  }
}
</style>
