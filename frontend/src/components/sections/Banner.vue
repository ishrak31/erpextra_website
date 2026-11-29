<script setup>
import { computed, ref, useId } from 'vue'
import { ArrowRight, Check } from 'lucide-vue-next'
import BrandLogo from '@/components/BrandLogo.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { isInternalRoute, normalizeInternalUrl } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const chartGradientId = `erp-banner-area-${useId()}`
const v = computed(() => props.values || {})
const activeTab = ref('overview')
const showLiveWorkspace = ref(false)
const imageFailed = ref(false)

const primaryHref = computed(() => normalizeInternalUrl(v.value.primary_btn_url) || '/request-a-demo')
const secondaryHref = computed(() => normalizeInternalUrl(v.value.secondary_btn_url) || '/platform')
const hasMockupImage = computed(() => Boolean(v.value.mockup_image) && !imageFailed.value)

const HIGHLIGHTS = [
  'Unified general ledger',
  'Live inventory and costing',
  'Role-based approval routing',
  'Multi-entity consolidation',
]

const WORKSPACE_TABS = {
  overview: {
    label: 'Overview',
    subtitle: 'All departments',
    kpis: [
      { label: 'Net revenue', value: '$284,560', meta: '+12.8% vs last month', tone: 'success' },
      { label: 'Orders', value: '1,284', meta: '+8.2% vs last month', tone: 'success' },
      { label: 'Inventory value', value: '$92,480', meta: 'Within target band', tone: 'neutral' },
      { label: 'Receivables', value: '$38,210', meta: '12 invoices due', tone: 'warning' },
    ],
    chartTotal: '$86.4k',
    chartSub: 'This week',
    chartPath: 'M0 105C32 98 39 78 72 83S122 98 151 72 204 55 226 66 273 39 300 48 350 57 372 27 399 32 420 14',
    chartArea: 'M0 105C32 98 39 78 72 83S122 98 151 72 204 55 226 66 273 39 300 48 350 57 372 27 399 32 420 14V132H0Z',
    tasks: [
      { title: 'Purchase approvals', sub: '3 requests awaiting review', count: '3', tone: 'brand' },
      { title: 'Reorder alerts', sub: 'Below minimum stock', count: '8', tone: 'warning' },
      { title: 'Ready to dispatch', sub: 'Orders packed and verified', count: '12', tone: 'neutral' },
    ],
  },
  finance: {
    label: 'Finance',
    subtitle: 'Consolidated ledger',
    kpis: [
      { label: 'Cash position', value: '$412,900', meta: '4 bank accounts synced', tone: 'success' },
      { label: 'Gross margin', value: '38.4%', meta: '+2.1% QoQ', tone: 'success' },
      { label: 'Payables due', value: '$19,440', meta: 'Within 14 days', tone: 'neutral' },
      { label: 'Budget variance', value: '-1.4%', meta: 'Under Q4 allocation', tone: 'success' },
    ],
    chartTotal: '$142.8k',
    chartSub: 'Net cashflow',
    chartPath: 'M0 112C45 104 72 88 108 92S165 62 210 58 260 66 300 40 362 34 420 18',
    chartArea: 'M0 112C45 104 72 88 108 92S165 62 210 58 260 66 300 40 362 34 420 18V132H0Z',
    tasks: [
      { title: 'Journal entries', sub: '2 entries pending sign-off', count: '2', tone: 'brand' },
      { title: 'Bank reconciliation', sub: '98.4% matched today', count: '4', tone: 'neutral' },
      { title: 'Monthly tax return', sub: 'VAT schedule prepared', count: '1', tone: 'warning' },
    ],
  },
  operations: {
    label: 'Operations',
    subtitle: 'Supply & production',
    kpis: [
      { label: 'Work orders', value: '48', meta: '94% on schedule', tone: 'success' },
      { label: 'Order fill rate', value: '97.2%', meta: '+1.6% vs target', tone: 'success' },
      { label: 'Active warehouses', value: '6', meta: 'Real-time bin sync', tone: 'neutral' },
      { label: 'QC inspections', value: '2', meta: 'Incoming lots open', tone: 'warning' },
    ],
    chartTotal: '1,840',
    chartSub: 'Units shipped',
    chartPath: 'M0 98C40 82 85 95 130 70S195 76 245 48 305 56 355 30 390 22 420 12',
    chartArea: 'M0 98C40 82 85 95 130 70S195 76 245 48 305 56 355 30 390 22 420 12V132H0Z',
    tasks: [
      { title: 'Production lines', sub: 'Lines A & B running at 92%', count: '14', tone: 'brand' },
      { title: 'Incoming inspections', sub: '2 raw material batches', count: '2', tone: 'warning' },
      { title: 'Route manifests', sub: 'Dispatched across 3 zones', count: '9', tone: 'neutral' },
    ],
  },
}

const currentWorkspace = computed(() => WORKSPACE_TABS[activeTab.value] || WORKSPACE_TABS.overview)
</script>

<template>
  <section class="erp-enterprise-banner">
    <div class="erp-banner-container">
      <div id="erpBannerCopy" class="erp-banner-copy">
        <UiBadge tone="brand" dot>
          {{ v.badge_text || 'Enterprise Operations Platform' }}
        </UiBadge>

        <h1 class="erp-banner-title">
          <template v-if="v.title_text">
            {{ v.title_text }}
            <template v-if="v.title_highlight">
              <span class="erp-banner-highlight"> {{ v.title_highlight }}</span>
            </template>
            <template v-if="v.title_text_2">
              {{ ' ' + v.title_text_2 }}
            </template>
          </template>
          <template v-else>
            Unify finance, inventory, <span class="erp-banner-highlight">and daily operations.</span>
          </template>
        </h1>

        <p class="erp-banner-lead">
          {{
            v.title_desc ||
            'ERPExtra gives finance controllers and operations teams a single system of record for accounting, purchasing, inventory, and fulfillment.'
          }}
        </p>

        <div class="erp-banner-actions">
          <UiButton
            variant="primary"
            size="lg"
            :to="isInternalRoute(primaryHref) ? primaryHref : null"
            :href="!isInternalRoute(primaryHref) ? primaryHref : ''"
          >
            <span>{{ v.primary_btn_text || 'Request Demo' }}</span>
            <ArrowRight :size="18" aria-hidden="true" />
          </UiButton>

          <UiButton
            variant="secondary"
            size="lg"
            :to="isInternalRoute(secondaryHref) ? secondaryHref : null"
            :href="!isInternalRoute(secondaryHref) ? secondaryHref : ''"
          >
            {{ v.secondary_btn_text || 'Explore Platform' }}
          </UiButton>
        </div>

        <ul class="erp-banner-trust" aria-label="Platform capabilities">
          <li v-for="item in HIGHLIGHTS" :key="item" class="erp-banner-trust-item">
            <Check :size="16" class="erp-banner-trust-check" aria-hidden="true" />
            <span>{{ item }}</span>
          </li>
        </ul>
      </div>

      <div id="erpBannerVisual" class="erp-banner-visual">
        <div class="erp-banner-card">
          <div class="erp-banner-card-header">
            <div class="erp-dashboard-brand">
              <BrandLogo :show-wordmark="false" badge size="xs" :interactive="false" />
              <div class="erp-dashboard-brand-copy">
                <strong>ERPExtra</strong>
                <span>Operations Workspace</span>
              </div>
            </div>

            <div class="erp-banner-header-controls">
              <nav
                v-if="!hasMockupImage || showLiveWorkspace"
                class="erp-dashboard-nav"
                role="tablist"
                aria-label="Workspace preview tabs"
              >
                <button
                  v-for="(tab, key) in WORKSPACE_TABS"
                  :key="key"
                  type="button"
                  role="tab"
                  :aria-selected="activeTab === key ? 'true' : 'false'"
                  :class="{ 'is-active': activeTab === key }"
                  @click="activeTab = key"
                >
                  {{ tab.label }}
                </button>
              </nav>

              <button
                v-if="hasMockupImage"
                type="button"
                class="erp-dashboard-mode-toggle"
                @click="showLiveWorkspace = !showLiveWorkspace"
              >
                {{ showLiveWorkspace ? 'Platform View' : 'Interactive View' }}
              </button>
            </div>
          </div>

          <div class="erp-banner-card-body">
            <div v-if="hasMockupImage && !showLiveWorkspace" class="erp-banner-media-shot">
              <img :src="v.mockup_image" alt="ERPExtra workspace screenshot" @error="imageFailed = true" />
            </div>

            <div v-else class="erp-dashboard-panel-wrap" role="tabpanel">
              <div class="erp-dashboard-heading">
                <div>
                  <span class="erp-dashboard-eyebrow">Sample operational view</span>
                  <strong>{{ currentWorkspace.label }} console</strong>
                </div>
                <UiBadge tone="brand" dot>{{ currentWorkspace.subtitle }}</UiBadge>
              </div>

              <div class="erp-dashboard-kpis">
                <div v-for="kpi in currentWorkspace.kpis" :key="kpi.label" class="erp-dashboard-kpi">
                  <span class="erp-kpi-label">{{ kpi.label }}</span>
                  <strong class="erp-kpi-value erp-mono">{{ kpi.value }}</strong>
                  <small :class="`is-${kpi.tone}`">{{ kpi.meta }}</small>
                </div>
              </div>

              <div class="erp-dashboard-content">
                <div class="erp-dashboard-subpanel">
                  <div class="erp-dashboard-panel-heading">
                    <div>
                      <span>Weekly volume</span>
                      <strong>Throughput</strong>
                    </div>
                    <span class="erp-dashboard-chart-total erp-mono">
                      {{ currentWorkspace.chartTotal }}
                      <small>{{ currentWorkspace.chartSub }}</small>
                    </span>
                  </div>

                  <div class="erp-dashboard-chart">
                    <svg viewBox="0 0 420 132" preserveAspectRatio="none" aria-hidden="true">
                      <defs>
                        <linearGradient :id="chartGradientId" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stop-color="var(--erp-accent-2)" stop-opacity="0.18" />
                          <stop offset="100%" stop-color="var(--erp-accent-2)" stop-opacity="0" />
                        </linearGradient>
                      </defs>
                      <path class="erp-dashboard-chart-grid" d="M0 24H420M0 60H420M0 96H420" />
                      <path
                        class="erp-dashboard-chart-area"
                        :d="currentWorkspace.chartArea"
                        :style="{ fill: `url(#${chartGradientId})` }"
                      />
                      <path class="erp-dashboard-chart-line" :d="currentWorkspace.chartPath" />
                    </svg>
                  </div>

                  <div class="erp-dashboard-chart-labels">
                    <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
                  </div>
                </div>

                <div class="erp-dashboard-subpanel">
                  <div class="erp-dashboard-panel-heading">
                    <div>
                      <span>Action queue</span>
                      <strong>Open items</strong>
                    </div>
                    <UiBadge tone="neutral">Live</UiBadge>
                  </div>

                  <div class="erp-dashboard-tasks">
                    <div v-for="task in currentWorkspace.tasks" :key="task.title" class="erp-dashboard-task">
                      <span class="erp-dashboard-task-copy">
                        <strong>{{ task.title }}</strong>
                        <small>{{ task.sub }}</small>
                      </span>
                      <UiBadge :tone="task.tone" class="erp-mono">{{ task.count }}</UiBadge>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-enterprise-banner {
  background: var(--erp-bg);
  padding: var(--space-16) 0 var(--space-20);
}

.erp-banner-container {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--space-12);
  align-items: center;
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}

.erp-banner-copy {
  min-width: 0;
  text-align: left;
}

.erp-banner-visual {
  min-width: 0;
}

.erp-banner-title {
  margin: var(--space-4) 0 0;
  font-size: clamp(2rem, 4.2vw, 3rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: var(--leading-tight);
  color: var(--erp-text);
}

.erp-banner-highlight {
  color: var(--erp-accent-2);
}

.erp-banner-lead {
  margin: var(--space-5) 0 0;
  max-width: 52ch;
  color: var(--erp-text-soft);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.erp-banner-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-8);
}

.erp-banner-trust {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3) var(--space-6);
  margin: var(--space-8) 0 0;
  padding: var(--space-6) 0 0;
  border-top: 1px solid var(--erp-border);
  list-style: none;
}

.erp-banner-trust-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  font-weight: 500;
}

.erp-banner-trust-check {
  flex-shrink: 0;
  color: var(--erp-accent-2);
}

.erp-banner-card {
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
  box-shadow: var(--erp-shadow-md);
  overflow: hidden;
}

.erp-banner-card-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-5);
  border-bottom: 1px solid var(--erp-border);
  background: var(--erp-bg-alt);
}

.erp-dashboard-brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.erp-dashboard-brand-copy strong {
  display: block;
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: 1.2;
  color: var(--erp-text);
}

.erp-dashboard-brand-copy span {
  display: block;
  font-size: var(--text-xs);
  color: var(--erp-text-faint);
}

.erp-banner-header-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.erp-dashboard-nav {
  display: inline-flex;
  flex-wrap: wrap;
  max-width: 100%;
  gap: var(--space-1);
  padding: var(--space-1);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
}

.erp-dashboard-nav button {
  min-height: 36px;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-dashboard-nav button.is-active {
  background: var(--erp-accent);
  color: var(--erp-on-accent);
  font-weight: 600;
}

.erp-dashboard-mode-toggle {
  min-height: 44px;
  padding: 0 var(--space-3);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
}

.erp-banner-media-shot img {
  display: block;
  width: 100%;
  height: auto;
  object-fit: cover;
}

.erp-dashboard-panel-wrap {
  padding: var(--space-5);
}

.erp-dashboard-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.erp-dashboard-eyebrow {
  display: block;
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-weight: 500;
}

.erp-dashboard-heading strong {
  display: block;
  margin-top: 2px;
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--erp-text);
}

.erp-dashboard-kpis {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.erp-dashboard-kpi {
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  text-align: left;
}

.erp-kpi-label {
  display: block;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
}

.erp-kpi-value {
  display: block;
  margin-top: var(--space-1);
  color: var(--erp-text);
  font-size: var(--text-lg);
  font-weight: 600;
}

.erp-dashboard-kpi small {
  display: block;
  margin-top: var(--space-1);
  font-size: var(--text-xs);
  color: var(--erp-text-faint);
}

.erp-dashboard-kpi small.is-success {
  color: var(--erp-success);
}

.erp-dashboard-kpi small.is-warning {
  color: var(--erp-warning);
}

.erp-dashboard-content {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: var(--space-4);
}

.erp-dashboard-subpanel {
  min-width: 0;
  padding: var(--space-4);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  text-align: left;
}

.erp-dashboard-panel-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.erp-dashboard-panel-heading span {
  display: block;
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

.erp-dashboard-panel-heading strong {
  display: block;
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
}

.erp-dashboard-chart-total {
  text-align: right;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--erp-text);
}

.erp-dashboard-chart-total small {
  display: block;
  font-family: var(--erp-font-body);
  font-size: var(--text-xs);
  font-weight: 400;
  color: var(--erp-text-faint);
}

.erp-dashboard-chart {
  height: 112px;
}

.erp-dashboard-chart svg {
  width: 100%;
  height: 100%;
  display: block;
}

.erp-dashboard-chart-grid {
  fill: none;
  stroke: var(--erp-border);
  stroke-width: 1;
}

.erp-dashboard-chart-area {
  fill: url(#erpBannerChartArea);
}

.erp-dashboard-chart-line {
  fill: none;
  stroke: var(--erp-accent-2);
  stroke-width: 2;
  stroke-linecap: round;
}

.erp-dashboard-chart-labels {
  display: flex;
  justify-content: space-between;
  margin-top: var(--space-2);
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

.erp-dashboard-tasks {
  display: flex;
  flex-direction: column;
}

.erp-dashboard-task {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-2) 0;
  border-bottom: 1px solid var(--erp-border);
}

.erp-dashboard-task:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.erp-dashboard-task-copy {
  min-width: 0;
  flex: 1;
}

.erp-dashboard-task-copy strong {
  display: block;
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-dashboard-task-copy small {
  display: block;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
}

@media (max-width: 1040px) {
  .erp-banner-container {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-10);
  }
}

@media (max-width: 768px) {
  .erp-enterprise-banner {
    padding: var(--space-10) 0 var(--space-12);
  }

  .erp-banner-trust,
  .erp-dashboard-content {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-dashboard-nav button {
    min-height: 44px;
  }
}

@media (max-width: 480px) {
  .erp-dashboard-kpis {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
