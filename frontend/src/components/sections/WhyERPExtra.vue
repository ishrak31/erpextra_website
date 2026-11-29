<script setup>
import { computed, ref } from 'vue'
import { BarChart3, Blocks, Globe, Layers, ShieldCheck, SlidersHorizontal } from 'lucide-vue-next'
import UiSectionHeader from '@/components/ui/UiSectionHeader.vue'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const failedIcons = ref(new Set())

function markIconFailed(src) {
  if (!src || failedIcons.value.has(src)) return
  const next = new Set(failedIcons.value)
  next.add(src)
  failedIcons.value = next
}

const DEFAULT_CARDS = [
  {
    card_title: 'Configurable without code',
    card_desc: 'Adapt forms, approval routes, print templates, and dashboards around your internal controls without writing custom core code.',
    icon: '',
  },
  {
    card_title: 'Open, extensible architecture',
    card_desc: 'Integrate external tools through documented REST APIs and webhooks, and deploy on managed cloud or self-hosted infrastructure.',
    icon: '',
  },
  {
    card_title: 'Modular on one database',
    card_desc: 'Start with finance or inventory, then activate manufacturing, payroll, and projects later with zero duplicate data entry.',
    icon: '',
  },
  {
    card_title: 'Real-time operational reporting',
    card_desc: 'Filter ledgers, stock movements, and margins live, build custom views, and share role-ready reports across leadership.',
    icon: '',
  },
  {
    card_title: 'Granular access and audit trails',
    card_desc: 'Enforce role-based permissions down to the field level, alongside full version history and approval timestamps.',
    icon: '',
  },
  {
    card_title: 'Multi-entity and multi-currency',
    card_desc: 'Run multiple companies, currencies, tax rules, and localized fiscal formats from one consolidated operating layer.',
    icon: '',
  },
]

const ICON_COMPONENTS = [
  SlidersHorizontal,
  Layers,
  Blocks,
  BarChart3,
  ShieldCheck,
  Globe,
]

const v = computed(() => props.values || {})
const cardList = computed(() => {
  const cards = v.value.cards
  return Array.isArray(cards) && cards.length ? cards : DEFAULT_CARDS
})
</script>

<template>
  <section id="erpWhySection" class="erp-why-section">
    <div class="erp-why-container">
      <div class="erp-why-layout">
        <div class="erp-why-header">
          <UiSectionHeader
            :eyebrow="v.section_tag || 'Why ERPExtra'"
            :title="v.title || 'Built for operational control at scale'"
            :description="v.desc || 'One disciplined architecture for finance, supply chain, and execution—without patchwork spreadsheets.'"
          />
        </div>

        <div id="erpWhyGrid" class="erp-why-grid">
          <article
            v-for="(card, idx) in cardList"
            :key="idx"
            class="erp-why-item"
          >
            <div class="erp-why-icon" aria-hidden="true">
              <img
                v-if="card.icon && !failedIcons.has(card.icon)"
                :src="card.icon"
                alt=""
                width="20"
                height="20"
                decoding="async"
                @error="markIconFailed(card.icon)"
              />
              <component :is="ICON_COMPONENTS[idx % ICON_COMPONENTS.length]" v-else :size="20" :stroke-width="1.75" />
            </div>
            <h3>{{ card.card_title }}</h3>
            <p>{{ card.card_desc }}</p>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-why-section {
  background: var(--erp-bg);
  padding: var(--erp-section-pad);
}

.erp-why-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}

.erp-why-layout {
  display: grid;
  grid-template-columns: minmax(260px, 0.38fr) minmax(0, 0.62fr);
  gap: var(--space-12);
  align-items: start;
}

.erp-why-header {
  position: sticky;
  top: calc(var(--erp-nav-height, 60px) + var(--space-6));
}

.erp-why-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-8);
}

.erp-why-item {
  padding-top: var(--space-6);
  border-top: 1px solid var(--erp-border);
  text-align: left;
}

.erp-why-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-bottom: var(--space-4);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-why-icon img {
  width: 20px;
  height: 20px;
  object-fit: contain;
}

.erp-why-item h3 {
  margin: 0 0 var(--space-2);
  font-size: var(--text-lg);
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--erp-text);
}

.erp-why-item p {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

@media (max-width: 960px) {
  .erp-why-layout {
    grid-template-columns: 1fr;
    gap: var(--space-8);
  }

  .erp-why-header {
    position: static;
  }
}

@media (max-width: 640px) {
  .erp-why-grid {
    grid-template-columns: 1fr;
    gap: var(--space-6);
  }
}
</style>
