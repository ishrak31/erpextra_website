<script setup>
import { computed, onMounted, ref } from 'vue'
import { statNum } from './sectionHelpers.js'
import { useCounters } from '@/composables/useCounters'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const rootRef = ref(null)
const { initCounters } = useCounters(rootRef)

const v = computed(() => props.values || {})
const clientsNum = computed(() => statNum(v.value.clients, '300'))
const industriesNum = computed(() => statNum(v.value.industries, '15'))
const modulesNum = computed(() => statNum(v.value.modules, '50'))
const uptimeNum = computed(() => statNum(v.value.uptime_sla, '99.9'))

onMounted(() => initCounters())
</script>

<template>
  <section id="erpStats" ref="rootRef" class="erp-stats-section">
    <div class="erp-stats-shell">
      <div class="erp-stats-grid">
        <article class="erp-stat-card">
          <div class="erp-stat-value erp-mono">
            <span class="erp-stat-counter erp-counter" :data-target="clientsNum">{{ clientsNum }}</span>
            <span class="erp-stat-suffix">+</span>
          </div>
          <h3 class="erp-stat-label">{{ v.clients_label || 'Active businesses' }}</h3>
          <p class="erp-stat-description">
            {{ v.clients_desc || 'Organizations managing daily accounting, inventory, and sales on ERPExtra.' }}
          </p>
        </article>

        <article class="erp-stat-card">
          <div class="erp-stat-value erp-mono">
            <span class="erp-stat-counter erp-counter" :data-target="industriesNum">{{ industriesNum }}</span>
            <span class="erp-stat-suffix">+</span>
          </div>
          <h3 class="erp-stat-label">{{ v.industries_label || 'Supported sectors' }}</h3>
          <p class="erp-stat-description">
            {{ v.industries_desc || 'Operational templates spanning manufacturing, distribution, retail, and services.' }}
          </p>
        </article>

        <article class="erp-stat-card">
          <div class="erp-stat-value erp-mono">
            <span class="erp-stat-counter erp-counter" :data-target="modulesNum">{{ modulesNum }}</span>
            <span class="erp-stat-suffix">+</span>
          </div>
          <h3 class="erp-stat-label">{{ v.modules_label || 'Integrated modules' }}</h3>
          <p class="erp-stat-description">
            {{ v.modules_desc || 'Connected capabilities built on one shared data model and permissions layer.' }}
          </p>
        </article>

        <article class="erp-stat-card">
          <div class="erp-stat-value erp-mono">
            <span class="erp-stat-counter erp-counter" :data-target="uptimeNum" data-decimals="1">{{ uptimeNum }}</span>
            <span class="erp-stat-suffix">%</span>
          </div>
          <h3 class="erp-stat-label">{{ v.uptime_label || 'Platform availability' }}</h3>
          <p class="erp-stat-description">
            {{ v.uptime_desc || 'Monitored infrastructure built for continuous multi-branch transactions.' }}
          </p>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-stats-section {
  background: var(--erp-bg-alt);
  border-top: 1px solid var(--erp-border);
  border-bottom: 1px solid var(--erp-border);
}

.erp-stats-shell {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: 0 var(--space-8);
}

.erp-stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1px;
  background: var(--erp-border);
}

.erp-stat-card {
  min-width: 0;
  background: var(--erp-bg-alt);
  padding: var(--space-10) var(--space-6);
  text-align: left;
}

.erp-stat-card:first-child {
  padding-left: 0;
}

.erp-stat-card:last-child {
  padding-right: 0;
}

.erp-stat-value {
  display: flex;
  align-items: baseline;
  gap: 2px;
  margin-bottom: var(--space-3);
  font-size: var(--text-2xl);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1;
  color: var(--erp-text);
}

.erp-stat-suffix {
  color: var(--erp-accent-2);
  font-size: var(--text-xl);
}

.erp-stat-label {
  margin: 0 0 var(--space-2);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--erp-text);
}

.erp-stat-description {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

@media (max-width: 1024px) {
  .erp-stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .erp-stat-card {
    padding: var(--space-8) var(--space-6);
  }

  .erp-stat-card:nth-child(odd) {
    padding-left: 0;
  }

  .erp-stat-card:nth-child(even) {
    padding-right: 0;
  }
}

@media (max-width: 768px) {
  .erp-stats-shell {
    padding: 0 var(--space-4);
  }
}

@media (max-width: 560px) {
  .erp-stats-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-stat-card,
  .erp-stat-card:first-child,
  .erp-stat-card:last-child,
  .erp-stat-card:nth-child(odd),
  .erp-stat-card:nth-child(even) {
    padding: var(--space-6) 0;
  }
}
</style>
