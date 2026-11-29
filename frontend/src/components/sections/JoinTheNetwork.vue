<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { formatStepNum } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const DEFAULT_STEPS = [
  { step_number: 1, step_title: 'Submit Application', step_description: 'Fill out the partner application form with your company profile, team size, and areas of expertise.' },
  { step_number: 2, step_title: 'Partnership Assessment', step_description: 'Our partner team reviews your application and schedules an intro call to discuss alignment and goals.' },
  { step_number: 3, step_title: 'Onboarding & Training', step_description: 'Complete the certification track and gain access to the partner portal, demo environments, and all resources.' },
  { step_number: 4, step_title: 'Launch & Grow', step_description: 'Start delivering ERPEXTRA projects, earn revenue, and level up your tier as your portfolio grows.' },
]

const v = computed(() => props.values || {})
const steps = computed(() => {
  const list = v.value.steps
  return Array.isArray(list) && list.length ? list : DEFAULT_STEPS
})
const reviewDays = computed(() => v.value.application_review_days || '5')
</script>

<template>
  <section class="erp-jtn-section" id="erpJoinTheNetwork">
    <div class="erp-jtn-card" id="erpJtnCard">
      <div class="erp-jtn-content">
        <div class="erp-jtn-left">
          <div class="erp-jtn-tag">// {{ (v.section_tag || 'Join the Network').toUpperCase() }}</div>
          <h2 class="erp-jtn-title">
            Become an <span class="erp-jtn-title-highlight">ERPEXTRA Partner</span>
          </h2>
          <p class="erp-jtn-desc">
            {{
              v.desc ||
              'Join a growing global network of implementation experts, technology consultants, and regional specialists. Whether you are a seasoned ERP firm or a rising consultancy, there is a partnership tier designed for you.'
            }}
          </p>
          <RouterLink to="/request-a-demo?topic=partner" class="erp-jtn-btn">
            <span>{{ v.button_text || 'Start the Application' }}</span>
            <span aria-hidden="true">→</span>
          </RouterLink>
          <p class="erp-jtn-review-note">Applications reviewed within {{ reviewDays }} business days.</p>
        </div>

        <div class="erp-jtn-steps">
          <div v-for="(step, idx) in steps" :key="idx" class="erp-jtn-step">
            <div class="erp-jtn-step-num">{{ formatStepNum(step.step_number, idx) }}</div>
            <div class="erp-jtn-step-body">
              <h4>{{ step.step_title || 'Step Title' }}</h4>
              <p>{{ step.step_description || 'Add a short description for this step.' }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-jtn-section {
  background: var(--erp-bg-alt) !important;
  border-top: 1px solid var(--erp-border);
  padding: clamp(64px, 8vw, 108px) clamp(20px, 3.5vw, 48px) !important;
}

.erp-jtn-card {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: clamp(28px, 4vw, 52px);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
}

.erp-jtn-content {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
  gap: clamp(28px, 4.5vw, 60px);
  align-items: start;
}

.erp-jtn-left {
  min-width: 0;
}

.erp-jtn-tag {
  margin-bottom: 12px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-jtn-title {
  margin: 0 0 16px !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(1.9rem, 3.2vw, 2.7rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.04em !important;
}

.erp-jtn-title-highlight {
  color: var(--erp-accent);
}

.erp-jtn-desc {
  margin: 0 0 26px;
  color: var(--erp-text-soft);
  font-size: 0.95rem;
  line-height: 1.7;
}

.erp-jtn-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 13px 22px;
  border: 1px solid var(--erp-accent);
  border-radius: var(--erp-radius-md);
  background: var(--erp-accent) !important;
  color: var(--erp-on-accent) !important;
  font-size: 0.9rem;
  font-weight: 700;
  text-decoration: none !important;
  transition: background 0.2s ease, transform 0.2s ease;
}

.erp-jtn-btn::after {
  display: none !important;
}

.erp-jtn-btn:hover {
  background: var(--erp-accent-hover) !important;
  transform: translateY(-2px);
}

.erp-jtn-review-note {
  margin: 14px 0 0;
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.74rem;
}

.erp-jtn-steps {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  overflow: hidden;
  background: var(--erp-border);
}

.erp-jtn-step {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 14px;
  padding: 18px 20px;
  background: var(--erp-bg-alt);
}

.erp-jtn-step-num {
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.85rem;
  font-weight: 700;
  padding-top: 2px;
}

.erp-jtn-step-body h4 {
  margin: 0 0 4px;
  font-family: var(--erp-font-display);
  font-size: 1.04rem;
  font-weight: 700;
}

.erp-jtn-step-body p {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: 0.85rem;
  line-height: 1.55;
}

@media (max-width: 900px) {
  .erp-jtn-content {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
