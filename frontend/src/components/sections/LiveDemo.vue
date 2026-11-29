<script setup>
import { computed } from 'vue'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const DEFAULT_POINTS = [
  { key_point_title: 'Personalized to Your Industry', key_point_desc: 'We demo the modules and workflows most relevant to your business.' },
  { key_point_title: 'No Commitment Required', key_point_desc: 'It is a conversation, not a sales pitch. Come with questions.' },
  { key_point_title: 'Live Q&A with a Specialist', key_point_desc: 'Get direct answers to your technical and business questions.' },
]

const v = computed(() => props.values || {})
const keyPoints = computed(() => {
  const list = v.value.Key_Points
  return Array.isArray(list) && list.length ? list : DEFAULT_POINTS
})
const fromSlot = computed(() => v.value.from_slot || 'Mon – Sat, 9AM')
const toSlot = computed(() => v.value.to_slot || '6PM BST')

function bookDemoSlot() {
  window.dispatchEvent(new CustomEvent('erpextra-select-query', { detail: { queryType: 'demo' } }))
  const el = document.getElementById('erpGetInTouch')
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}
</script>

<template>
  <section class="erp-section erp-live-demo" id="erpLiveDemo">
    <div class="erp-container">
      <div class="erp-ld-card" id="erpLdCard">
        <div class="erp-ld-content">
          <div class="erp-ld-left">
            <span class="erp-ld-tag">// {{ (v.section_title || 'Live Demo').toUpperCase() }}</span>
            <h2 class="erp-title">
              See ERPEXTRA in <span>{{ v.title || 'Action' }}</span>
            </h2>
            <p class="erp-desc">
              {{ v.description || 'Book a personalized 45-minute live walkthrough with one of our product specialists.' }}
            </p>

            <div class="erp-ld-points">
              <div v-for="(point, idx) in keyPoints" :key="idx" class="erp-ld-point">
                <span class="erp-ld-point-num">0{{ idx + 1 }}</span>
                <div class="erp-ld-point-body">
                  <h4>{{ point.key_point_title || 'Key Point' }}</h4>
                  <p>{{ point.key_point_desc || 'Short description here.' }}</p>
                </div>
              </div>
            </div>
          </div>

          <div class="erp-ld-right">
            <span class="erp-ld-slot-badge">45-MIN SESSION</span>
            <h3>{{ v.demo_slot_card_title || '45-Minute Live Demo' }}</h3>
            <p>{{ v.demo_slot_card_desc || 'Available weekdays via video call.' }}</p>

            <div class="erp-ld-slot-info">
              <div class="erp-ld-slot-info-item">
                <span>SLOTS</span>
                <strong>{{ fromSlot }} – {{ toSlot }}</strong>
              </div>
              <div class="erp-ld-slot-info-item">
                <span>COVERAGE</span>
                <strong>All global time zones</strong>
              </div>
            </div>

            <button type="button" class="erp-ld-btn" @click="bookDemoSlot">
              <span>Book My Demo Slot</span>
              <span aria-hidden="true">↑</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-live-demo {
  background: var(--erp-bg-alt) !important;
  border-top: 1px solid var(--erp-border);
  border-bottom: 1px solid var(--erp-border);
  padding: clamp(56px, 7vw, 96px) 0 !important;
}

.erp-ld-card {
  border: 1px solid var(--erp-border-2) !important;
  border-radius: var(--erp-radius-lg) !important;
  background: var(--erp-surface) !important;
  box-shadow: none !important;
  overflow: hidden;
}

.erp-ld-content {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(260px, 0.8fr);
}

.erp-ld-left {
  padding: clamp(24px, 3.5vw, 44px);
}

.erp-ld-tag {
  display: block;
  margin-bottom: 10px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-ld-left .erp-title {
  margin: 0 0 12px !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(1.8rem, 3vw, 2.5rem) !important;
  font-weight: 700 !important;
}

.erp-ld-left .erp-title span {
  color: var(--erp-accent);
}

.erp-ld-left .erp-desc {
  margin: 0 0 26px;
  color: var(--erp-text-soft);
  font-size: 0.94rem;
}

.erp-ld-points {
  display: grid;
  gap: 14px;
}

.erp-ld-point {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.erp-ld-point-num {
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  padding-top: 2px;
}

.erp-ld-point-body h4 {
  margin: 0 0 3px;
  font-family: var(--erp-font-display);
  font-size: 1rem;
  font-weight: 700;
}

.erp-ld-point-body p {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: 0.84rem;
}

.erp-ld-right {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: clamp(24px, 3.5vw, 40px);
  border-left: 1px solid var(--erp-border);
  background: var(--erp-bg-alt);
}

.erp-ld-slot-badge {
  align-self: flex-start;
  margin-bottom: 14px;
  padding: 3px 9px;
  border: 1px solid var(--erp-accent);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-tag-bg);
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.66rem;
  font-weight: 700;
}

.erp-ld-right h3 {
  margin: 0 0 8px;
  font-family: var(--erp-font-display);
  font-size: 1.35rem;
}

.erp-ld-right > p {
  margin: 0 0 20px;
  color: var(--erp-text-soft);
  font-size: 0.86rem;
}

.erp-ld-slot-info {
  display: grid;
  gap: 10px;
  margin-bottom: 22px;
}

.erp-ld-slot-info-item {
  padding: 10px 14px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
}

.erp-ld-slot-info-item span {
  display: block;
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.62rem;
  letter-spacing: 0.08em;
}

.erp-ld-slot-info-item strong {
  display: block;
  margin-top: 2px;
  color: var(--erp-text);
  font-size: 0.86rem;
}

.erp-ld-btn {
  display: inline-flex;
  width: 100%;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 13px 18px;
  border: 1px solid var(--erp-accent);
  border-radius: var(--erp-radius-md);
  background: var(--erp-accent);
  color: var(--erp-on-accent);
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 700;
  transition: background 0.2s ease, transform 0.2s ease;
}

.erp-ld-btn:hover {
  background: var(--erp-accent-hover);
  transform: translateY(-1px);
}

@media (max-width: 860px) {
  .erp-ld-content {
    grid-template-columns: 1fr;
  }

  .erp-ld-right {
    border-left: 0;
    border-top: 1px solid var(--erp-border);
  }
}
</style>
