<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { formatStepNum, parseBulletLines } from './sectionHelpers.js'

gsap.registerPlugin(ScrollTrigger)

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const DEFAULT_STEPS = [
  { serial_number: 1, process_tags: 'All Projects', process_title: 'Discovery & Business Understanding', process_desc: 'We start by listening. Before recommending any solution, our consultants spend dedicated time understanding your business, your processes, your pain points, your team, and your goals.', process_main_points: '- Stakeholder interviews with key department heads\n- Current system and process documentation review\n- Pain point mapping and priority scoring\n- Module and industry fit assessment' },
  { serial_number: 2, process_tags: 'Ready Modules, Custom Modules', process_title: 'GAP Analysis / Business Requirements Document', process_desc: 'This phase defines what will be built and how, providing a clear contract between your business and our implementation team.', process_main_points: '- Ready Modules: Process mapping to standard features, gap identification, configuration list\n- Custom Modules: Full BRD with data models, user stories, screen flows, and acceptance criteria\n- Signed sign-off from your team before we proceed\n- Revised project plan and timeline based on findings' },
  { serial_number: 3, process_tags: 'All Projects', process_title: 'Design & Prototype', process_desc: 'Before development, your team reviews and approves the full UI/UX design, including workflows, print formats, and dashboards.', process_main_points: '- Wireframes and UI mockups for all custom screens\n- Print format design for invoices, reports, and certificates\n- Workflow and approval chain visualization\n- Dashboard design aligned to each user role' },
  { serial_number: 4, process_tags: 'All Projects', process_title: 'Development & Configuration', process_desc: 'Our team works in structured sprints with regular demos so you always know where things stand. No surprises at the end.', process_main_points: '- Agile 2-week sprints with demo sessions\n- System configuration, custom development, and integrations\n- Master data setup including chart of accounts and employee records\n- Historical data migration from legacy systems' },
  { serial_number: 5, process_tags: 'All Projects', process_title: 'Testing & User Acceptance Testing (UAT)', process_desc: 'Rigorous internal QA followed by formal UAT with your actual team using real business scenarios, not sample data.', process_main_points: '- Comprehensive test case execution by our QA team\n- UAT sessions with department super-users\n- Defect resolution and regression testing\n- Formal UAT sign-off before go-live authorization' },
  { serial_number: 6, process_tags: 'All Projects', process_title: 'Training & Change Management', process_desc: 'Technology only succeeds if people use it confidently. We invest heavily in user training and change management.', process_main_points: '- Role-based training sessions for all user groups\n- Training documentation and quick reference guides\n- Video tutorials for self-paced learning\n- Super-user certification for internal champions' },
  { serial_number: 7, process_tags: 'All Projects', process_title: 'Go Live', process_desc: 'Launch day is carefully planned and supported. We run parallel with your old systems until confidence is established.', process_main_points: '- Go-live readiness checklist sign-off\n- Final data migration and opening balance verification\n- Hypercare support during the first 30 days\n- Parallel run with legacy system for critical processes' },
  { serial_number: 8, process_tags: 'Ongoing', process_title: 'Post-Go-Live Support & Evolution', process_desc: 'Our relationship does not end at go-live. We stay with you as your business grows and evolves.', process_main_points: '- Tiered support plans\n- Regular system updates and feature releases\n- Quarterly business review and optimization sessions\n- On-demand module additions as your business expands' },
]

const v = computed(() => props.values || {})
const steps = computed(() => {
  const list = v.value.process_steps
  return Array.isArray(list) && list.length ? list : DEFAULT_STEPS
})

const timelineRef = ref(null)
const railFillRef = ref(null)
const activeStep = ref(0)
let ctx = null

function tags(step) {
  const s = step.process_tags || ''
  return s ? s.split(',').map((t) => t.trim()).filter(Boolean) : []
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatPoint(text) {
  return escapeHtml(text)
    .replace('Ready Modules:', '<strong>Ready Modules:</strong>')
    .replace('Custom Modules:', '<strong>Custom Modules:</strong>')
}

onMounted(() => {
  const listEl = timelineRef.value
  const fillEl = railFillRef.value
  if (!listEl || !fillEl) return
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    gsap.set(fillEl, { scaleY: 1 })
    return
  }

  ctx = gsap.context(() => {
    gsap.fromTo(
      fillEl,
      { scaleY: 0 },
      {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: listEl,
          start: 'top 65%',
          end: 'bottom 70%',
          scrub: true,
        },
      }
    )

    const items = listEl.querySelectorAll('.erp-etep-step')
    items.forEach((el, idx) => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 65%',
        end: 'bottom 45%',
        onEnter: () => { activeStep.value = idx },
        onEnterBack: () => { activeStep.value = idx },
      })
    })
  }, listEl)
})

onBeforeUnmount(() => {
  ctx?.revert()
})
</script>

<template>
  <section class="erp-etep-section" id="erpEndToEndProcess" data-no-motion>
    <div class="erp-etep-container">
      <div class="erp-etep-header" id="erpEtepHeader">
        <span class="erp-etep-tag">// {{ (v.section_tag || 'End-to-End Process').toUpperCase() }}</span>
        <h2>{{ v.main_title || 'Your Journey to Go-Live' }}</h2>
      </div>

      <div ref="timelineRef" class="erp-etep-timeline">
        <div class="erp-etep-rail" aria-hidden="true">
          <span ref="railFillRef" class="erp-etep-rail-fill"></span>
        </div>

        <div class="erp-etep-list">
          <article
            v-for="(step, idx) in steps"
            :key="idx"
            class="erp-etep-step"
            :class="{ 'is-reached': idx <= activeStep }"
          >
            <div class="erp-etep-marker">
              <span class="erp-etep-num">{{ formatStepNum(step.serial_number, idx) }}</span>
            </div>

            <div class="erp-etep-body">
              <div v-if="tags(step).length" class="erp-etep-badges">
                <span
                  v-for="(tag, tIdx) in tags(step)"
                  :key="tIdx"
                  class="erp-etep-badge"
                  :class="{ alt: tIdx > 0 }"
                >{{ tag }}</span>
              </div>

              <h3>{{ step.process_title || 'Process Step' }}</h3>
              <p>{{ step.process_desc || 'Add a short description for this stage of the implementation journey.' }}</p>

              <div v-if="step.process_main_points" class="erp-etep-points">
                <div
                  v-for="(point, pIdx) in parseBulletLines(step.process_main_points)"
                  :key="pIdx"
                  class="erp-etep-point"
                >
                  <span class="erp-etep-point-dot" aria-hidden="true"></span>
                  <span v-html="formatPoint(point)"></span>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-etep-section {
  background: var(--erp-bg-alt) !important;
  border-top: 1px solid var(--erp-border);
  border-bottom: 1px solid var(--erp-border);
  padding: clamp(68px, 8vw, 112px) 0 !important;
}

.erp-etep-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: 0 clamp(20px, 3.5vw, 48px);
}

.erp-etep-header {
  margin: 0 0 clamp(36px, 5vw, 56px) !important;
  text-align: left !important;
}

.erp-etep-tag {
  display: block;
  margin-bottom: 12px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-etep-header h2 {
  margin: 0 !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(2rem, 3.6vw, 3.1rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.04em !important;
  color: var(--erp-text) !important;
}

.erp-etep-timeline {
  --etep-gutter: clamp(26px, 4vw, 48px);
  position: relative;
  padding-left: var(--etep-gutter);
}

.erp-etep-rail {
  position: absolute;
  top: 16px;
  bottom: 16px;
  left: 7px;
  width: 2px;
  background: var(--erp-border);
  overflow: hidden;
}

.erp-etep-rail-fill {
  display: block;
  width: 100%;
  height: 100%;
  transform-origin: top;
  background: var(--erp-accent);
}

.erp-etep-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
}

.erp-etep-step {
  position: relative;
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: clamp(16px, 2.5vw, 32px);
  padding: clamp(22px, 2.8vw, 32px) !important;
  border: 1px solid var(--erp-border) !important;
  border-radius: var(--erp-radius-lg) !important;
  background: var(--erp-surface) !important;
  box-shadow: none !important;
  transition: border-color 0.24s ease, background 0.24s ease !important;
}

.erp-etep-step::before {
  position: absolute;
  top: 32px;
  left: calc(-1 * var(--etep-gutter) + 1px);
  width: 12px;
  height: 12px;
  content: '';
  border: 2px solid var(--erp-border-2);
  border-radius: 50%;
  background: var(--erp-bg-alt);
  transition: border-color 0.24s ease, background 0.24s ease;
}

.erp-etep-step.is-reached {
  border-color: var(--erp-border-2) !important;
}

.erp-etep-step.is-reached::before {
  border-color: var(--erp-accent);
  background: var(--erp-accent);
}

.erp-etep-num {
  display: inline-block;
  font-family: var(--erp-font-display);
  font-size: clamp(2rem, 3vw, 2.6rem);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.04em;
  color: var(--erp-text-faint);
  transition: color 0.24s ease;
}

.erp-etep-step.is-reached .erp-etep-num {
  color: var(--erp-accent);
}

.erp-etep-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}

.erp-etep-badge {
  padding: 3px 9px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-family: var(--erp-font-mono);
  font-size: 0.66rem;
  font-weight: 600;
}

.erp-etep-badge.alt {
  border-color: var(--erp-accent);
  background: var(--erp-tag-bg);
  color: var(--erp-accent);
}

.erp-etep-body {
  min-width: 0;
}

.erp-etep-body h3 {
  margin: 0 0 10px !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(1.25rem, 2vw, 1.55rem) !important;
  font-weight: 700 !important;
  color: var(--erp-text) !important;
}

.erp-etep-body p {
  margin: 0 0 18px !important;
  color: var(--erp-text-soft) !important;
  font-size: 0.94rem !important;
  line-height: 1.68 !important;
  max-width: 68ch;
}

.erp-etep-points {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 20px;
  padding-top: 16px;
  border-top: 1px solid var(--erp-border);
}

.erp-etep-point {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  color: var(--erp-text-soft);
  font-size: 0.85rem;
  line-height: 1.5;
}

.erp-etep-point :deep(strong) {
  color: var(--erp-text);
}

.erp-etep-point-dot {
  width: 6px;
  height: 6px;
  margin-top: 7px;
  flex: none;
  border-radius: 1px;
  background: var(--erp-accent);
}

@media (max-width: 780px) {
  .erp-etep-step {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }

  .erp-etep-points {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
