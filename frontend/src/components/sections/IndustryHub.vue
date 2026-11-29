<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, RotateCw } from 'lucide-vue-next'
import IndustryDirectory from '@/components/industries/IndustryDirectory.vue'
import IndustryFinder from '@/components/industries/IndustryFinder.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import UiSectionHeader from '@/components/ui/UiSectionHeader.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'
import { useIndustryCatalog } from '@/composables/useIndustryCatalog'
import { isInternalRoute, normalizeInternalUrl, sanitizeCopy } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const route = useRoute()
const router = useRouter()
const {
  groups,
  total,
  allIndustries,
  loading,
  error,
  ensureCatalog,
  findIndustries,
  industryHref,
} = useIndustryCatalog()

const hubRef = ref(null)
const finderRef = ref(null)
const searchQuery = ref(String(route.query.q || ''))
const selectedGroup = ref(String(route.query.group || ''))
let internalSync = false

const v = computed(() => props.values || {})

const quickTerms = computed(() => {
  const raw = v.value.quick_terms
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  }
  return ['garments', 'distributor', 'chemist', 'supermarket', 'contractor', 'hospital']
})

const validGroupSlug = computed(() => {
  if (!selectedGroup.value) return ''
  if (!groups.value.length) return selectedGroup.value
  return groups.value.some((g) => g.slug === selectedGroup.value) ? selectedGroup.value : ''
})

const allSearchMatches = computed(() => findIndustries(allIndustries.value, searchQuery.value))

const groupMatchCounts = computed(() => {
  const counts = {}
  for (const item of allSearchMatches.value) {
    counts[item.groupSlug] = (counts[item.groupSlug] || 0) + 1
  }
  return counts
})

const filteredResults = computed(() => {
  const list = allSearchMatches.value
  if (!validGroupSlug.value) return list
  return list.filter((item) => item.groupSlug === validGroupSlug.value)
})

const hasActiveFilters = computed(() =>
  Boolean(searchQuery.value.trim() || validGroupSlug.value)
)

const DEFAULT_CUSTOM_SPECS = [
  'Tailored chart of accounts & tax rules',
  'Custom approval stages & document fields',
  'Phased rollout scoped to your team',
]

const showCustomCta = computed(
  () =>
    !v.value.hide_custom_cta &&
    groups.value.length > 0 &&
    !(searchQuery.value.trim() && !filteredResults.value.length)
)

const customCtaEyebrow = computed(
  () => sanitizeCopy(v.value.custom_cta_eyebrow) || 'Custom Verticals'
)

const customCtaTitle = computed(
  () => sanitizeCopy(v.value.custom_cta_title) || "Still can't find your suitable industry?"
)

const customCtaDescription = computed(
  () =>
    sanitizeCopy(v.value.custom_cta_description) ||
    'ERPExtra runs on an adaptable chart of accounts, stock ledger, and workflow engine. Share how your business operates and our solution architects will map a configuration around your exact processes.'
)

const customCtaPrimaryLabel = computed(
  () => sanitizeCopy(v.value.custom_cta_primary_text) || 'Talk to a Consultant'
)

const customCtaPrimaryHref = computed(() => {
  const explicit = normalizeInternalUrl(v.value.custom_cta_primary_link)
  if (explicit) return explicit
  const trimmedQ = searchQuery.value.trim()
  if (trimmedQ) return `/request-a-demo?industry=${encodeURIComponent(trimmedQ)}`
  return '/request-a-demo'
})

const customCtaSecondaryLabel = computed(
  () => sanitizeCopy(v.value.custom_cta_secondary_text) || 'Explore Core Modules'
)

const customCtaSecondaryHref = computed(
  () => normalizeInternalUrl(v.value.custom_cta_secondary_link) || '/modules'
)

function syncUrlQuery() {
  const nextQuery = { ...route.query }
  const trimmedQ = searchQuery.value.trim()

  if (trimmedQ) {
    nextQuery.q = trimmedQ
  } else {
    delete nextQuery.q
  }

  if (validGroupSlug.value) {
    nextQuery.group = validGroupSlug.value
  } else {
    delete nextQuery.group
  }

  const sameQ = (route.query.q || '') === (nextQuery.q || '')
  const sameGroup = (route.query.group || '') === (nextQuery.group || '')
  if (sameQ && sameGroup) return

  internalSync = true
  router.replace({ path: route.path, query: nextQuery, hash: route.hash }).finally(() => {
    internalSync = false
  })
}

function resetFilters() {
  searchQuery.value = ''
  selectedGroup.value = ''
  syncUrlQuery()
  finderRef.value?.focusInput()
}

function onSubmitFirst() {
  const top = filteredResults.value[0]
  if (top) {
    router.push(industryHref(top))
  }
}

function retryLoad() {
  ensureCatalog({ force: true }).catch(() => {})
}

function scrollToHubIfNeeded() {
  if (!hubRef.value) return
  const rect = hubRef.value.getBoundingClientRect()
  if (rect.top < 0 || rect.top > window.innerHeight * 0.65) {
    hubRef.value.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

watch([searchQuery, selectedGroup], () => {
  syncUrlQuery()
})

watch(
  () => [route.query.q, route.query.group],
  async ([nextQ, nextGroup]) => {
    if (internalSync) return
    const qStr = String(nextQ || '')
    const gStr = String(nextGroup || '')
    const groupChanged = gStr !== selectedGroup.value
    searchQuery.value = qStr
    selectedGroup.value = gStr
    if (groupChanged && gStr) {
      await nextTick()
      scrollToHubIfNeeded()
    }
  }
)

onMounted(async () => {
  try {
    await ensureCatalog()
    if (route.query.group || route.query.q) {
      await nextTick()
      scrollToHubIfNeeded()
    }
  } catch (_) {
    /* handled via reactive error state */
  }
})
</script>

<template>
  <div class="erp-ind-hub-root">
    <section id="erpIndustryHub" ref="hubRef" class="erp-ind-hub">
      <div class="erp-ind-hub-container">
        <div class="erp-ind-hub-header">
          <UiSectionHeader
            :eyebrow="v.section_tag || 'Industry Directory'"
            :title="v.title || 'Find your sector in seconds'"
            :description="
              v.description ||
              'Search in your own words or filter by sector group. Select any sector to view its workflows, module stack, and rollout timeline.'
            "
          />

          <IndustryFinder
            ref="finderRef"
            v-model="searchQuery"
            :placeholder="
              v.search_placeholder ||
              'Search by sector or everyday term (e.g. garments, chemist, distributor, hospital)...'
            "
            :quick-terms="quickTerms"
            :result-count="filteredResults.length"
            :total-count="total"
            :group-count="groups.length"
            :has-active-filters="hasActiveFilters"
            @reset="resetFilters"
            @submit-first="onSubmitFirst"
          />
        </div>

        <UiSkeleton v-if="loading && !groups.length" variant="cards" />

        <UiEmptyState
          v-else-if="error && !groups.length"
          tone="error"
          title="Could not load the industry directory"
          :description="error"
        >
          <template #actions>
            <UiButton variant="primary" @click="retryLoad">
              <RotateCw :size="16" aria-hidden="true" />
              <span>Try again</span>
            </UiButton>
            <UiButton variant="secondary" to="/request-a-demo">Talk to a consultant</UiButton>
          </template>
        </UiEmptyState>

        <UiEmptyState
          v-else-if="!groups.length"
          title="Industry directory is being configured"
          description="Contact our team to walk through ERPExtra configured for your sector."
        >
          <template #actions>
            <UiButton variant="primary" to="/request-a-demo">Request a Demo</UiButton>
          </template>
        </UiEmptyState>

        <IndustryDirectory
          v-else
          :groups="groups"
          :active-group="validGroupSlug"
          :query="searchQuery"
          :ranked-results="filteredResults"
          :group-match-counts="groupMatchCounts"
          :total-count="total"
          @update:active-group="(val) => (selectedGroup = val)"
          @clear-filters="resetFilters"
        />
      </div>
    </section>

    <section v-if="showCustomCta" id="erpIndustryCustomCta" class="erp-ind-unlisted">
      <div class="erp-ind-unlisted__container">
        <div class="erp-ind-unlisted__grid">
          <div class="erp-ind-unlisted__copy">
            <p class="erp-ind-unlisted__eyebrow">{{ customCtaEyebrow }}</p>
            <h2 class="erp-ind-unlisted__title">{{ customCtaTitle }}</h2>
            <p v-if="customCtaDescription" class="erp-ind-unlisted__desc">
              {{ customCtaDescription }}
            </p>
            <ul class="erp-ind-unlisted__specs" role="list">
              <li v-for="(spec, idx) in DEFAULT_CUSTOM_SPECS" :key="spec" class="erp-ind-unlisted__spec">
                <b class="erp-mono">0{{ idx + 1 }}</b>
                <span>{{ spec }}</span>
              </li>
            </ul>
          </div>

          <div class="erp-ind-unlisted__actions">
            <UiButton
              variant="inverse"
              :to="isInternalRoute(customCtaPrimaryHref) ? customCtaPrimaryHref : null"
              :href="!isInternalRoute(customCtaPrimaryHref) ? customCtaPrimaryHref : ''"
            >
              <span>{{ customCtaPrimaryLabel }}</span>
              <ArrowRight :size="16" aria-hidden="true" />
            </UiButton>

            <UiButton
              variant="inverse-outline"
              :to="isInternalRoute(customCtaSecondaryHref) ? customCtaSecondaryHref : null"
              :href="!isInternalRoute(customCtaSecondaryHref) ? customCtaSecondaryHref : ''"
            >
              <span>{{ customCtaSecondaryLabel }}</span>
            </UiButton>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.erp-ind-hub {
  scroll-margin-block-start: 80px;
  background: var(--erp-bg-alt);
  border-block-end: 1px solid var(--erp-border);
  padding: var(--erp-section-pad);
}

.erp-ind-hub-container {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8);
  max-inline-size: var(--erp-container-max);
  margin-inline: auto;
  padding: var(--erp-container-pad);
}

.erp-ind-hub-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
}

.erp-ind-unlisted {
  background: var(--erp-bg);
  border-block-end: 1px solid var(--erp-border);
  padding-block: clamp(2.5rem, 4.5vw, 3.5rem);
}

.erp-ind-unlisted__container {
  max-inline-size: var(--erp-container-max);
  margin-inline: auto;
  padding: var(--erp-container-pad);
}

.erp-ind-unlisted__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: clamp(1.75rem, 3.5vw, 3.5rem);
  padding: clamp(1.75rem, 3.5vw, 2.75rem);
  border: 1px solid rgba(0, 229, 160, 0.24);
  border-radius: var(--erp-radius-lg);
  background: #003d06;
  color: #ffffff;
}

.erp-ind-unlisted__copy {
  min-inline-size: 0;
  text-align: start;
}

.erp-ind-unlisted__eyebrow {
  margin: 0 0 var(--space-2);
  color: #00e5a0;
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.erp-ind-unlisted__title {
  margin: 0;
  color: #ffffff;
  font-family: var(--erp-font-display);
  font-size: clamp(1.375rem, 2.2vw, 1.75rem);
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: var(--leading-tight);
}

.erp-ind-unlisted__desc {
  max-inline-size: 60ch;
  margin: var(--space-3) 0 0;
  color: rgba(255, 255, 255, 0.86);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.erp-ind-unlisted__specs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-8);
  margin: var(--space-5) 0 0;
  padding: var(--space-4) 0 0;
  border-block-start: 1px solid rgba(255, 255, 255, 0.16);
  list-style: none;
}

.erp-ind-unlisted__spec {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: rgba(255, 255, 255, 0.86);
  font-size: var(--text-xs);
  font-weight: 500;
}

.erp-ind-unlisted__spec b {
  color: #00e5a0;
  font-weight: 600;
}

.erp-ind-unlisted__actions {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
  gap: var(--space-3);
  min-inline-size: 14.5rem;
  padding-inline-start: clamp(1.75rem, 3.5vw, 3rem);
  border-inline-start: 1px solid rgba(255, 255, 255, 0.16);
}

@media (forced-colors: active) {
  .erp-ind-unlisted__grid {
    border-color: CanvasText;
    background: Canvas;
    color: CanvasText;
  }
}

@media (max-width: 860px) {
  .erp-ind-unlisted__grid {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-6);
  }

  .erp-ind-unlisted__actions {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-start;
    min-inline-size: 0;
    padding-inline-start: 0;
    padding-block-start: var(--space-1);
    border-inline-start: 0;
  }
}
</style>
