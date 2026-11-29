<script setup>
import { computed } from 'vue'
import { BarChart3 } from 'lucide-vue-next'
import UiBadge from '@/components/ui/UiBadge.vue'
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
          <BarChart3 :size="16" />
        </span>
        <div>
          <h3 class="erp-kpi-title">
            Operational KPIs tracked for {{ industryTitle || 'this sector' }}
          </h3>
          <p class="erp-kpi-sub">
            Live metrics calculated directly from posted orders, stock, and ledger entries.
          </p>
        </div>
      </div>

      <UiBadge tone="neutral">Sample data</UiBadge>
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
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: var(--space-4);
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
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--ind-group-tone);
}

.erp-kpi-title {
  margin: 0;
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--erp-text);
}

.erp-kpi-sub {
  margin: var(--space-1) 0 0;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
}

.erp-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  overflow: hidden;
  background: var(--erp-border);
}

.erp-kpi-cell {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-5);
  background: var(--erp-surface);
}

.erp-kpi-label {
  color: var(--erp-text-soft);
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
  color: var(--ind-group-tone);
  font-size: var(--text-2xl);
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.02em;
}

.erp-kpi-unit {
  color: var(--erp-text-faint);
  font-size: var(--text-sm);
  font-weight: 500;
}

.erp-kpi-desc {
  margin: var(--space-1) 0 0;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  line-height: var(--leading-normal);
}

.erp-kpi-note {
  margin: 0;
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

@media (max-width: 960px) {
  .erp-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 540px) {
  .erp-kpi-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
