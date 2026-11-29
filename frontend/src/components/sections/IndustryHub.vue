<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { RotateCw } from 'lucide-vue-next'
import IndustryDirectory from '@/components/industries/IndustryDirectory.vue'
import IndustryFinder from '@/components/industries/IndustryFinder.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import UiSectionHeader from '@/components/ui/UiSectionHeader.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'
import { useIndustryCatalog } from '@/composables/useIndustryCatalog'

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
  <section id="erpIndustryHub" ref="hubRef" class="erp-ind-hub">
    <div class="erp-ind-hub-container">
      <div class="erp-ind-hub-header">
        <UiSectionHeader
          :eyebrow="v.section_tag || 'Industry Directory'"
          :title="v.title || 'Find your sector in seconds'"
          :description="
            v.description ||
            'Search in your own words or filter by sector group. Full blueprints include interactive workflows, modules, and rollout timelines.'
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
</template>

<style scoped>
.erp-ind-hub {
  scroll-margin-top: 80px;
  background: var(--erp-bg-alt);
  border-bottom: 1px solid var(--erp-border);
  padding: var(--erp-section-pad);
}

.erp-ind-hub-container {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8);
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}

.erp-ind-hub-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
}
</style>
