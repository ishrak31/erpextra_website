<script setup>
import { computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, ArrowUpRight, Building2 } from 'lucide-vue-next'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSectionHeader from '@/components/ui/UiSectionHeader.vue'
import { useIndustryCatalog } from '@/composables/useIndustryCatalog'
import { findIndustries, industryHref } from '@/utils/industrySearch'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const { allIndustries, total, ensureCatalog } = useIndustryCatalog()

const DEFAULT_CARDS = [
  { label: 'RMG & Apparel', slug: 'rmg-apparel', industry_short_desc: 'Buyer orders, style costing, line production, and export shipment', tone: 'forest', has_page: true },
  { label: 'FMCG Distribution', slug: 'fmcg-distribution', industry_short_desc: 'Secondary sales, route dispatch, trade schemes, and receivables', tone: 'teal', has_page: true },
  { label: 'Pharmaceuticals', slug: 'pharmaceuticals', industry_short_desc: 'Batch manufacturing, quarantine QC release, and expiry control', tone: 'forest', has_page: true },
  { label: 'Supermarket & Grocery Chain', slug: 'supermarket-grocery', industry_short_desc: 'Multi-outlet POS reconciliation, replenishment, and shrinkage control', tone: 'ocean', has_page: true },
  { label: 'Real Estate Developer', slug: 'real-estate-developer', industry_short_desc: 'Unit booking matrix, instalment schedules, and handover tracking', tone: 'clay', has_page: true },
  { label: 'Construction Contractor', slug: 'construction-contractor', industry_short_desc: 'BOQ budgets, site stores, subcontractor running bills, and IPCs', tone: 'clay', has_page: true },
  { label: 'Hospital', slug: 'hospital', industry_short_desc: 'OPD/IPD billing, pharmacy batches, ward stores, and doctor shares', tone: 'plum', has_page: true },
  { label: 'Restaurant Chain', slug: 'restaurant-chain', industry_short_desc: 'Outlet POS, central kitchen recipes, and branch food-cost control', tone: 'amber', has_page: true },
]

const LEGACY_LABEL_TO_SLUG = {
  'fmcg & distribution': 'fmcg-distribution',
  'rmg & manufacturing': 'rmg-apparel',
  'real estate & construction': 'real-estate-developer',
  healthcare: 'hospital',
  'retail & chain stores': 'supermarket-grocery',
  hospitality: 'restaurant-chain',
  'agriculture & processing': 'agro-processing',
  electronics: 'electronics-retail',
  'professional services': 'audit-consulting',
}

const v = computed(() => props.values || {})

function resolveCardTarget(card) {
  if (card.slug) {
    return industryHref({ slug: card.slug, has_page: card.has_page !== false })
  }
  const key = String(card.label || '').trim().toLowerCase()
  const mappedSlug = LEGACY_LABEL_TO_SLUG[key]
  if (mappedSlug) {
    const matched = allIndustries.value.find((i) => i.slug === mappedSlug)
    return matched ? industryHref(matched) : `/industries/${mappedSlug}`
  }
  if (allIndustries.value.length && key) {
    const best = findIndustries(allIndustries.value, key)[0]
    if (best) return industryHref(best)
  }
  return '/industries'
}

const cardList = computed(() => {
  const flagshipLive = allIndustries.value.filter((i) => i.coverage === 'Flagship')
  const cmsCards = Array.isArray(v.value.cards) ? v.value.cards.filter((c) => c?.label) : []

  if (flagshipLive.length && !cmsCards.length) {
    return flagshipLive.map((ind) => ({
      label: ind.title,
      slug: ind.slug,
      industry_short_desc: ind.tagline,
      tone: ind.groupTone || 'forest',
      groupTitle: ind.groupTitle,
      has_page: true,
      icon: '',
      href: industryHref(ind),
    }))
  }

  const source = cmsCards.length ? cmsCards : DEFAULT_CARDS
  return source.map((card) => {
    const href = resolveCardTarget(card)
    const slugMatch = href.match(/^\/industries\/([a-z0-9-]+)$/i)
    const live = slugMatch
      ? allIndustries.value.find((i) => i.slug === slugMatch[1])
      : null
    return {
      ...card,
      tone: live?.groupTone || card.tone || 'forest',
      groupTitle: live?.groupTitle || '',
      has_page: Boolean(live?.has_page ?? card.has_page),
      href,
    }
  })
})

onMounted(() => {
  ensureCatalog().catch(() => {})
})
</script>

<template>
  <section id="erpIndustries" class="erp-industries">
    <div class="erp-ind-container">
      <div class="erp-ind-header">
        <UiSectionHeader
          :eyebrow="v.section_tag || 'Industries'"
          :title="v.title || 'Configured for how your sector operates'"
          :description="
            v.desc ||
            'From production lines to multi-store retail, each vertical starts with the right chart of accounts, workflows, and stock rules.'
          "
        >
          <template #actions>
            <UiButton variant="secondary" to="/industries">
              <span>Explore all {{ total || 48 }} industries</span>
              <ArrowRight :size="16" aria-hidden="true" />
            </UiButton>
          </template>
        </UiSectionHeader>
      </div>

      <div id="erpIndGrid" class="erp-ind-grid">
        <RouterLink
          v-for="(card, idx) in cardList"
          :key="card.slug || idx"
          :to="card.href"
          class="erp-ind-row"
          :style="{ '--ind-group-tone': `var(--ind-tone-${card.tone || 'forest'})` }"
        >
          <span class="erp-ind-icon" aria-hidden="true">
            <img v-if="card.icon" :src="card.icon" alt="" />
            <Building2 v-else :size="18" />
          </span>

          <div class="erp-ind-text">
            <div class="erp-ind-label-row">
              <span class="erp-ind-label">{{ card.label }}</span>
              <UiBadge v-if="card.has_page" tone="brand">Blueprint</UiBadge>
            </div>
            <div class="erp-ind-sub">{{ card.industry_short_desc }}</div>
          </div>

          <ArrowUpRight :size="16" class="erp-ind-arrow" aria-hidden="true" />
        </RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-industries {
  background: var(--erp-bg-alt);
  border-top: 1px solid var(--erp-border);
  border-bottom: 1px solid var(--erp-border);
  padding: var(--erp-section-pad);
}

.erp-ind-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}

.erp-ind-header {
  margin-bottom: var(--space-10);
}

.erp-ind-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-top: 1px solid var(--erp-border);
}

.erp-ind-row {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: var(--space-4);
  min-height: 82px;
  padding: var(--space-4) var(--space-6);
  border-bottom: 1px solid var(--erp-border);
  text-decoration: none;
  color: inherit;
  transition: background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-row:nth-child(odd) {
  padding-left: 0;
  border-right: 1px solid var(--erp-border);
}

.erp-ind-row:nth-child(even) {
  padding-right: 0;
}

.erp-ind-row:last-child:nth-child(odd) {
  grid-column: 1 / -1;
  padding-right: 0;
  border-right: 0;
}

.erp-ind-row:hover {
  background: var(--erp-surface);
}

.erp-ind-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--ind-group-tone);
}

.erp-ind-icon img {
  width: 20px;
  height: 20px;
  object-fit: contain;
}

.erp-ind-text {
  min-width: 0;
  flex: 1;
  text-align: left;
}

.erp-ind-label-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.erp-ind-label {
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--erp-text);
  line-height: var(--leading-snug);
}

.erp-ind-sub {
  margin-top: var(--space-1);
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
}

.erp-ind-arrow {
  flex-shrink: 0;
  color: var(--erp-text-faint);
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-row:hover .erp-ind-arrow {
  color: var(--ind-group-tone);
  transform: translate(2px, -2px);
}

@media (max-width: 780px) {
  .erp-ind-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-ind-row,
  .erp-ind-row:nth-child(odd),
  .erp-ind-row:nth-child(even),
  .erp-ind-row:last-child:nth-child(odd) {
    grid-column: auto;
    padding: var(--space-4) 0;
    border-right: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-ind-row,
  .erp-ind-arrow {
    transition: none;
  }
}
</style>
