<script setup>
import { computed } from 'vue'
import { BarChart3 } from 'lucide-vue-next'
import { normalizeTone } from '@/utils/industrySearch'

const props = defineProps({
  kpis: { type: Array, default: () => [] },
  industryTitle: { type: String, default: '' },
  tone: { type: String, default: 'forest' },
})

const resolvedTone = computed(() => normalizeTone(props.tone))
</script>

<template>
  <div
    v-if="kpis.length"
    class="erp-kpi"
    :style="{ '--ind-group-tone': `var(--ind-tone-${resolvedTone})` }"
  >
    <div class="erp-kpi-bar">
      <div class="erp-kpi-head">
        <span class="erp-kpi-icon" aria-hidden="true">
          <BarChart3 :size="17" />
        </span>
        <div>
          <span class="erp-kpi-kicker erp-mono">EXECUTIVE TELEMETRY</span>
          <h3 class="erp-kpi-title">
            Operational KPIs tracked for {{ industryTitle || 'this sector' }}
          </h3>
          <p class="erp-kpi-sub">
            Live metrics calculated directly from posted orders, stock, and ledger entries.
          </p>
        </div>
      </div>

      <span class="erp-kpi-badge">Sample data</span>
    </div>

    <div class="erp-kpi-grid">
      <article v-for="(kpi, idx) in kpis" :key="`${kpi.label}-${idx}`" class="erp-kpi-cell">
        <span class="erp-kpi-label">{{ kpi.label }}</span>
        <div class="erp-kpi-value-row erp-mono">
          <strong class="erp-kpi-val">{{ kpi.sample_value || '—' }}</strong>
          <span v-if="kpi.unit" class="erp-kpi-unit">{{ kpi.unit }}</span>
        </div>
        <p v-if="kpi.description" class="erp-kpi-desc">{{ kpi.description }}</p>
      </article>
    </div>

    <p class="erp-kpi-note">
      Figures shown above are illustrative sample data to demonstrate ERPExtra's reporting layout—your live dashboard reflects your own transactions.
    </p>
  </div>
</template>

<style scoped>
.erp-kpi {
  display: grid;
  gap: var(--space-6);
  padding: var(--space-8);
  border: 1px solid var(--erp-forest-panel-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-forest-panel);
  color: var(--erp-forest-panel-ink);
  box-shadow: var(--erp-shadow-md);
}

.erp-kpi-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.erp-kpi-head {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.erp-kpi-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border: 1px solid var(--erp-forest-panel-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-forest-panel-cell);
  color: var(--erp-forest-panel-accent);
}

.erp-kpi-kicker {
  display: block;
  margin-bottom: var(--space-1);
  color: var(--erp-forest-panel-accent);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
}

.erp-kpi-title {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--erp-forest-panel-ink) !important;
}

.erp-kpi-sub {
  margin: var(--space-1) 0 0;
  color: var(--erp-forest-panel-soft);
  font-size: var(--text-sm);
}

.erp-kpi-badge {
  display: inline-flex;
  align-items: center;
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--erp-forest-panel-rule);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-forest-panel-cell);
  color: var(--erp-forest-panel-soft);
  font-size: var(--text-xs);
  font-weight: 500;
  white-space: nowrap;
}

.erp-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1px;
  border: 1px solid var(--erp-forest-panel-rule);
  border-radius: var(--erp-radius-md);
  overflow: hidden;
  background: var(--erp-forest-panel-rule);
}

.erp-kpi-cell {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-5);
  background: var(--erp-forest-panel);
  background-image: linear-gradient(var(--erp-forest-panel-cell), var(--erp-forest-panel-cell));
}

.erp-kpi-label {
  color: var(--erp-forest-panel-soft);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.erp-kpi-value-row {
  display: flex;
  align-items: baseline;
  gap: var(--space-1);
}

.erp-kpi-val {
  color: var(--erp-forest-panel-accent);
  font-size: var(--text-2xl);
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.02em;
}

.erp-kpi-unit {
  color: var(--erp-forest-panel-ink);
  font-size: var(--text-sm);
  font-weight: 500;
  opacity: 0.85;
}

.erp-kpi-desc {
  margin: var(--space-1) 0 0;
  color: var(--erp-forest-panel-soft);
  font-size: var(--text-xs);
  line-height: var(--leading-normal);
}

.erp-kpi-note {
  margin: 0;
  color: var(--erp-forest-panel-soft);
  font-size: var(--text-xs);
  opacity: 0.82;
}

@media (max-width: 960px) {
  .erp-kpi {
    padding: var(--space-6);
  }

  .erp-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 540px) {
  .erp-kpi {
    padding: var(--space-5);
  }

  .erp-kpi-grid {
    grid-template-columns: 1fr;
  }
}
</style>
