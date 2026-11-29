<script setup>
import { computed, ref, watchEffect } from 'vue'
import {
  ArrowRight,
  BarChart3,
  Bell,
  BookmarkCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  Code2,
  Database,
  FilePenLine,
  FileText,
  FileUp,
  Layers,
  LineChart,
  Lock,
  Move,
  Network,
  Plug,
  Repeat,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Webhook,
} from 'lucide-vue-next'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSectionHeader from '@/components/ui/UiSectionHeader.vue'
import { featurePanelId, isInternalRoute, normalizeInternalUrl } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const failedIcons = ref(new Set())

const STOCK_FEATURE_ICONS = {
  'pen-solid.png': FilePenLine,
  'arrows-up-down-left-right-solid.png': Move,
  'chart-column-solid.png': BarChart3,
  'lock-solid.png': Lock,
  'floppy-disk-regular.png': BookmarkCheck,
  'file-lines-regular.png': FileText,
  'gears-solid.png': Settings2,
  'bell-regular.png': Bell,
  'repeat-solid.png': Repeat,
  'circle-check-solid.png': CheckCircle2,
  'calendar-regular.png': CalendarClock,
  'calendar-days-regular.png': CalendarClock,
  'network-wired-solid.png': Network,
  'file-import-solid.png': FileUp,
  'sliders-solid.png': SlidersHorizontal,
  'chart-line-solid.png': LineChart,
  'database-solid.png': Database,
  'user-shield-solid.png': ShieldCheck,
  'boxes-stacked-solid.png': Layers,
}

function iconFilename(src) {
  return String(src || '').split('/').pop().split('?')[0].toLowerCase()
}

function useCustomIcon(src) {
  if (!src || failedIcons.value.has(src)) return false
  return !(iconFilename(src) in STOCK_FEATURE_ICONS)
}

function markIconFailed(src) {
  if (!src || failedIcons.value.has(src)) return
  const next = new Set(failedIcons.value)
  next.add(src)
  failedIcons.value = next
}

function resolveFeatureIcon(card) {
  const fname = iconFilename(card?.icon)
  if (fname && STOCK_FEATURE_ICONS[fname]) return STOCK_FEATURE_ICONS[fname]

  const title = String(card?.card_title || '').toLowerCase()
  if (title.includes('print')) return FilePenLine
  if (title.includes('drag') || title.includes('drop')) return Move
  if (title.includes('dashboard') || title.includes('report')) return BarChart3
  if (title.includes('auth') || title.includes('lock') || title.includes('permission')) return Lock
  if (title.includes('saved')) return BookmarkCheck
  if (title.includes('form')) return FileText
  if (title.includes('workflow')) return Settings2
  if (title.includes('notif')) return Bell
  if (title.includes('automat') || title.includes('trigger')) return Repeat
  if (title.includes('approv')) return CheckCircle2
  if (title.includes('schedul')) return CalendarClock
  if (title.includes('sla')) return Clock
  if (title.includes('state') || title.includes('network')) return Network
  if (title.includes('import') || title.includes('export')) return FileUp
  if (title.includes('filter')) return SlidersHorizontal
  if (title.includes('chart')) return LineChart
  if (title.includes('data')) return Database
  if (title.includes('audit') || title.includes('security')) return ShieldCheck
  if (title.includes('version')) return Layers
  if (title.includes('webhook')) return Webhook
  if (title.includes('script')) return Code2
  if (title.includes('api') || title.includes('integrat')) return Plug
  return CheckCircle2
}

const DEFAULT_CARDS = [
  { feature_type: 'Customization', card_title: 'Custom Print Formats', card_desc: 'Design invoices, purchase orders, and financial statements visually with conditional rules.', icon: '' },
  { feature_type: 'Customization', card_title: 'Role Dashboards', card_desc: 'Give finance, sales, and plant supervisors role-specific KPI layouts updated from live transactions.', icon: '' },
  { feature_type: 'Customization', card_title: 'Form Builder', card_desc: 'Add custom fields, validation rules, and new document types without modifying core source code.', icon: '' },
  { feature_type: 'Workflow & Automation', card_title: 'Approval Routing', card_desc: 'Configure sequential or amount-based sign-off chains across requisitions, POs, and expense claims.', icon: '' },
  { feature_type: 'Workflow & Automation', card_title: 'Automated Triggers', card_desc: 'Send emails, assign tasks, or update dependent records automatically when status transitions occur.', icon: '' },
  { feature_type: 'Workflow & Automation', card_title: 'SLA Tracking', card_desc: 'Monitor approval turnaround times and escalate overdue items before fulfillment bottlenecks form.', icon: '' },
  { feature_type: 'Data & Analytics', card_title: 'Dynamic List Filters', card_desc: 'Filter any operational view across linked fields and save reusable views for department teams.', icon: '' },
  { feature_type: 'Data & Analytics', card_title: 'Report Builder', card_desc: 'Group revenue, COGS, and stock balances across branches with direct spreadsheet and PDF export.', icon: '' },
  { feature_type: 'Data & Analytics', card_title: 'Audit Trail', card_desc: 'Retain immutable change logs showing who edited what value and when across regulated workflows.', icon: '' },
  { feature_type: 'Integration & API', card_title: 'REST & Webhook APIs', card_desc: 'Connect storefronts, banks, biometric hardware, and BI pipelines through documented JSON endpoints.', icon: '' },
  { feature_type: 'Integration & API', card_title: 'Outbound Webhooks', card_desc: 'Push signed event payloads to external applications whenever orders or invoices are finalized.', icon: '' },
  { feature_type: 'Integration & API', card_title: 'Server & Client Scripts', card_desc: 'Extend validation or calculation rules cleanly while keeping upgrade compatibility intact.', icon: '' },
]

const v = computed(() => props.values || {})
const cardList = computed(() => {
  const cards = v.value.card
  return Array.isArray(cards) && cards.length ? cards : DEFAULT_CARDS
})

const types = computed(() => {
  const seen = new Set()
  const out = []
  for (const c of cardList.value) {
    const t = c.feature_type
    if (t && !seen.has(t)) {
      seen.add(t)
      out.push(t)
    }
  }
  return out
})

const activeType = ref('')

watchEffect(() => {
  if (types.value.length && !types.value.includes(activeType.value)) {
    activeType.value = types.value[0]
  }
})

function setTab(type) {
  activeType.value = type
}

function cardsForType(type) {
  return cardList.value.filter((c) => c.feature_type === type)
}

const activeCards = computed(() => cardsForType(activeType.value))
const ctaHref = computed(() => normalizeInternalUrl(v.value.cta_link) || '/platform')
const ctaText = computed(() => String(v.value.cta_text || 'Explore Full Platform').replace(/→/g, '').trim())
</script>

<template>
  <section id="erpFeatures" class="erp-ft-section">
    <div class="erp-ft-container">
      <div class="erp-ft-header">
        <UiSectionHeader
          :eyebrow="v.section_tag || 'Capabilities'"
          :title="v.title || 'Structured tools for every operational team'"
          :description="v.desc || 'Adapt forms, approvals, reports, and external integrations cleanly as your organization scales.'"
        />
      </div>

      <div class="erp-ft-console">
        <div id="erpFtTabs" class="erp-ft-tabs" role="tablist" aria-label="Feature categories">
          <button
            v-for="t in types"
            :key="t"
            type="button"
            role="tab"
            :aria-selected="activeType === t ? 'true' : 'false'"
            :aria-controls="featurePanelId(t)"
            class="erp-ft-tab"
            :class="{ active: activeType === t }"
            @click="setTab(t)"
          >
            <span class="erp-ft-tab-label">{{ t }}</span>
            <UiBadge tone="neutral" class="erp-mono">{{ cardsForType(t).length }}</UiBadge>
          </button>
        </div>

        <div class="erp-ft-stage">
          <Transition name="erp-ft-swap" mode="out-in">
            <div :id="featurePanelId(activeType)" :key="activeType" class="erp-ft-panel-inner" role="tabpanel">
              <div class="erp-ft-stage-head">
                <UiBadge tone="brand">{{ activeType }}</UiBadge>
                <span class="erp-ft-stage-meta">{{ activeCards.length }} capabilities</span>
              </div>

              <div class="erp-ft-list">
                <div v-for="card in activeCards" :key="card.card_title" class="erp-ft-item">
                  <div class="erp-ft-icon" aria-hidden="true">
                    <img
                      v-if="useCustomIcon(card.icon)"
                      :src="card.icon"
                      alt=""
                      width="18"
                      height="18"
                      decoding="async"
                      @error="markIconFailed(card.icon)"
                    />
                    <component :is="resolveFeatureIcon(card)" v-else :size="18" :stroke-width="1.75" />
                  </div>
                  <div class="erp-ft-item-copy">
                    <h4>{{ card.card_title }}</h4>
                    <p>{{ card.card_desc }}</p>
                  </div>
                </div>
              </div>
            </div>
          </Transition>

          <div id="erpFtCta" class="erp-ft-cta">
            <span class="erp-ft-cta-note">See the full architecture and deployment tools.</span>
            <UiButton
              variant="primary"
              :to="isInternalRoute(ctaHref) ? ctaHref : null"
              :href="!isInternalRoute(ctaHref) ? ctaHref : ''"
            >
              <span>{{ ctaText }}</span>
              <ArrowRight :size="16" aria-hidden="true" />
            </UiButton>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-ft-section {
  background: var(--erp-bg);
  padding: var(--erp-section-pad);
}

.erp-ft-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}

.erp-ft-header {
  margin-bottom: var(--space-10);
}

.erp-ft-console {
  display: grid;
  grid-template-columns: minmax(240px, 0.3fr) minmax(0, 0.7fr);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  overflow: hidden;
  background: var(--erp-surface);
}

.erp-ft-tabs {
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--erp-border);
  background: var(--erp-bg-alt);
}

.erp-ft-tab {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
  min-height: 52px;
  padding: var(--space-3) var(--space-5);
  border: 0;
  border-bottom: 1px solid var(--erp-border);
  background: transparent;
  color: var(--erp-text-soft);
  text-align: left;
  cursor: pointer;
  transition:
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ft-tab::before {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 3px;
  content: '';
  background: var(--erp-accent);
  transform: scaleY(0);
  transition: transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ft-tab:hover,
.erp-ft-tab.active {
  background: var(--erp-surface);
  color: var(--erp-text);
}

.erp-ft-tab.active .erp-ft-tab-label {
  font-weight: 600;
}

.erp-ft-tab.active::before {
  transform: scaleY(1);
}

.erp-ft-tab-label {
  font-size: var(--text-sm);
  font-weight: 500;
}

.erp-ft-stage {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
}

.erp-ft-stage-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-4) var(--space-6);
  border-bottom: 1px solid var(--erp-border);
}

.erp-ft-stage-meta {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-weight: 500;
}

.erp-ft-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-6);
  padding: var(--space-6);
}

.erp-ft-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
}

.erp-ft-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-bottom: var(--space-3);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-ft-icon img {
  width: 18px;
  height: 18px;
  object-fit: contain;
}

.erp-ft-item-copy h4 {
  margin: 0 0 var(--space-2);
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--erp-text);
}

.erp-ft-item-copy p {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.erp-ft-cta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-4) var(--space-6);
  border-top: 1px solid var(--erp-border);
  background: var(--erp-bg-alt);
}

.erp-ft-cta-note {
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
}

.erp-ft-swap-enter-active,
.erp-ft-swap-leave-active {
  transition: opacity var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ft-swap-enter-from,
.erp-ft-swap-leave-to {
  opacity: 0;
}

@media (max-width: 1024px) {
  .erp-ft-console {
    grid-template-columns: 1fr;
  }

  .erp-ft-tabs {
    flex-direction: row;
    overflow-x: auto;
    border-right: 0;
    border-bottom: 1px solid var(--erp-border);
  }

  .erp-ft-tab {
    width: auto;
    min-width: max-content;
    border-bottom: 0;
    border-right: 1px solid var(--erp-border);
  }

  .erp-ft-tab::before {
    top: auto;
    right: 0;
    left: 0;
    width: auto;
    height: 2px;
    transform: scaleX(0);
  }

  .erp-ft-tab.active::before {
    transform: scaleX(1);
  }

  .erp-ft-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .erp-ft-list {
    grid-template-columns: 1fr;
    padding: var(--space-5);
  }

  .erp-ft-stage-head,
  .erp-ft-cta {
    padding: var(--space-4) var(--space-5);
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-ft-tab,
  .erp-ft-tab::before,
  .erp-ft-swap-enter-active,
  .erp-ft-swap-leave-active {
    transition: none;
  }
}
</style>
