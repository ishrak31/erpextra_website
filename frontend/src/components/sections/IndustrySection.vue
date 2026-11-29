<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { ArrowRight } from 'lucide-vue-next'
import IndustryValueChain from '@/components/industries/IndustryValueChain.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useIndustryCatalog } from '@/composables/useIndustryCatalog'
import { isInternalRoute, normalizeInternalUrl } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const { fetchIndustryDetail } = useIndustryCatalog()

const v = computed(() => props.values || {})
const fetchedDetail = ref(null)

const detailHref = computed(() => {
  const explicit = normalizeInternalUrl(v.value.detail_button_link)
  if (explicit) return explicit
  if (v.value.industry_slug) return `/industries/${encodeURIComponent(v.value.industry_slug)}`
  return ''
})

const inferredSlug = computed(() => {
  if (v.value.industry_slug) return String(v.value.industry_slug).trim().toLowerCase()
  const match = detailHref.value.match(/^\/industries\/([a-z0-9-]+)$/i)
  return match ? match[1].toLowerCase() : ''
})

const moduleItems = computed(() => {
  const cmsItems = Array.isArray(v.value.key_modules_card_items_table)
    ? v.value.key_modules_card_items_table.filter((item) => item?.item_title)
    : []
  if (cmsItems.length) return cmsItems
  const fetched = fetchedDetail.value?.modules || []
  return fetched.slice(0, 5).map((m) => ({ item_title: m.module_name }))
})

const flowSteps = computed(() => {
  if (Array.isArray(v.value.flow_steps) && v.value.flow_steps.length) {
    return v.value.flow_steps
  }
  return fetchedDetail.value?.flow_steps || []
})

const groupTone = computed(() => fetchedDetail.value?.industry?.group?.tone || 'forest')

async function loadOptionalFlow() {
  if (!inferredSlug.value || (Array.isArray(v.value.flow_steps) && v.value.flow_steps.length)) {
    return
  }
  try {
    fetchedDetail.value = await fetchIndustryDetail(inferredSlug.value)
  } catch (_) {
    /* keep static CMS values intact if fetch fails */
  }
}

onMounted(loadOptionalFlow)
watch(inferredSlug, loadOptionalFlow)
</script>

<template>
  <section class="erp-ind-section">
    <div class="erp-ind-container">
      <div class="erp-ind-layout">
        <div class="erp-ind-content">
          <div class="erp-ind-eyebrow-row">
            <UiBadge v-if="v.section_tag" tone="brand">{{ v.section_tag }}</UiBadge>
            <UiBadge v-if="flowSteps.length" tone="success" dot>Flagship Blueprint</UiBadge>
          </div>
          <h2>{{ v.section_title || 'Industry' }}</h2>
          <p v-if="v.section_description" class="erp-ind-desc">{{ v.section_description }}</p>

          <div v-if="detailHref" class="erp-ind-actions">
            <UiButton
              variant="primary"
              :to="isInternalRoute(detailHref) ? detailHref : null"
              :href="!isInternalRoute(detailHref) ? detailHref : ''"
            >
              <span>Explore Full Blueprint</span>
              <ArrowRight :size="16" aria-hidden="true" />
            </UiButton>
            <UiButton
              v-if="inferredSlug"
              variant="secondary"
              :to="`/industries/${encodeURIComponent(inferredSlug)}#blueprint`"
            >
              Configure Stack
            </UiButton>
          </div>
        </div>

        <div v-if="moduleItems.length" class="erp-ind-modules-card">
          <div class="erp-ind-modules-head">
            <span class="erp-ind-modules-title">KEY OPERATIONAL CAPABILITIES</span>
            <span class="erp-ind-modules-count erp-mono">{{ String(moduleItems.length).padStart(2, '0') }}</span>
          </div>
          <ul class="erp-ind-modules-list">
            <li v-for="(item, idx) in moduleItems" :key="idx">
              <span class="erp-ind-mod-num erp-mono">{{ String(idx + 1).padStart(2, '0') }}</span>
              <span class="erp-ind-mod-label">{{ item.item_title }}</span>
            </li>
          </ul>
        </div>
      </div>

      <div v-if="flowSteps.length" class="erp-ind-flow-wrap">
        <IndustryValueChain
          :steps="flowSteps"
          :tone="groupTone"
          compact
          heading="End-to-End Operational Flow"
          :industry-title="v.section_title || fetchedDetail?.industry?.title || ''"
          :industry-slug="inferredSlug"
          :video-url="v.flow_video_url || fetchedDetail?.industry?.flow_video_url || ''"
          :video-duration="v.flow_video_duration || fetchedDetail?.industry?.flow_video_duration || ''"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-ind-section {
  background: var(--erp-bg);
  border-bottom: 1px solid var(--erp-border);
  padding: var(--erp-section-pad);
}

.erp-ind-container {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-10);
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}

.erp-ind-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(260px, 0.85fr);
  gap: clamp(28px, 4.5vw, 64px);
  align-items: center;
}

.erp-ind-eyebrow-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}

.erp-ind-content h2 {
  margin: 0 0 var(--space-4);
  font-family: var(--erp-font-display);
  font-size: clamp(var(--text-xl), 3vw, var(--text-2xl));
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: var(--leading-tight);
  color: var(--erp-text);
}

.erp-ind-desc {
  margin: 0 0 var(--space-6);
  max-width: 58ch;
  color: var(--erp-text-soft);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.erp-ind-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.erp-ind-modules-card {
  padding: var(--space-6);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-ind-modules-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: var(--space-3);
  margin-bottom: var(--space-3);
  border-bottom: 1px solid var(--erp-border);
}

.erp-ind-modules-title {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
}

.erp-ind-modules-count {
  color: var(--erp-accent-2);
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-ind-modules-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.erp-ind-modules-list li {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
}

.erp-ind-mod-num {
  color: var(--erp-accent-2);
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-ind-mod-label {
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 500;
}

.erp-ind-flow-wrap {
  padding-top: var(--space-6);
  border-top: 1px solid var(--erp-border);
}

@media (max-width: 860px) {
  .erp-ind-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
