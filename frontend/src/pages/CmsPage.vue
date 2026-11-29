<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { RotateCw } from 'lucide-vue-next'
import PageBlocks from '@/components/PageBlocks.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'
import { getWebPage } from '@/api/frappe'
import { useCounters } from '@/composables/useCounters'

const props = defineProps({
  cmsRoute: { type: String, default: '' },
  isPreview: { type: Boolean, default: false },
})

const route = useRoute()
const page = ref(null)
const error = ref('')
const loading = ref(true)
const contentRef = ref(null)
const { initCounters } = useCounters(contentRef)

const resolvedRoute = computed(() => {
  if (props.cmsRoute) return props.cmsRoute
  const raw = route.path.replace(/^\/preview\//, '').replace(/^\//, '')
  return raw || 'erpextra'
})

const previewToken = computed(() => (props.isPreview ? String(route.query.token || '') : ''))

const LEGACY_INDUSTRIES_HOME_TEMPLATES = new Set([
  'Industry Section',
  'Industry Matrix',
  'Industry Blueprint',
  'End Section',
])

const visibleBlocks = computed(() => {
  const rawBlocks = page.value?.blocks || []
  if (resolvedRoute.value === 'industries' && !props.isPreview) {
    return rawBlocks.filter((block) => !LEGACY_INDUSTRIES_HOME_TEMPLATES.has(block?.web_template))
  }
  return rawBlocks
})

async function loadPage() {
  loading.value = true
  error.value = ''
  page.value = null
  try {
    page.value = await getWebPage(resolvedRoute.value, previewToken.value)
    document.title = page.value.meta_title || page.value.title || 'ERPExtra'
    if (page.value.meta_description) {
      let meta = document.querySelector('meta[name="description"]')
      if (!meta) {
        meta = document.createElement('meta')
        meta.setAttribute('name', 'description')
        document.head.appendChild(meta)
      }
      meta.setAttribute('content', page.value.meta_description)
    }
    await nextTick()
    initCounters()
  } catch (err) {
    error.value = err.message || 'Unable to load page content right now.'
  } finally {
    loading.value = false
  }
}

onMounted(loadPage)
watch(resolvedRoute, loadPage)
</script>

<template>
  <div ref="contentRef" class="erp-cms-page w-full overflow-x-clip">
    <UiSkeleton v-if="loading" variant="page" />

    <div v-else-if="error" class="erp-cms-error-wrap">
      <UiEmptyState
        tone="error"
        title="Could not load this page"
        :description="error"
      >
        <template #actions>
          <UiButton variant="primary" @click="loadPage">
            <RotateCw :size="16" aria-hidden="true" />
            <span>Try again</span>
          </UiButton>
          <UiButton variant="secondary" to="/">Back to home</UiButton>
        </template>
      </UiEmptyState>
    </div>

    <div v-else>
      <div v-if="page?.is_preview" class="erp-preview-banner" role="status">
        <span>Preview mode — {{ page.published ? 'Published page' : 'Unpublished draft' }} (<code>/{{ page.route }}</code>)</span>
      </div>
      <PageBlocks :blocks="visibleBlocks" />
    </div>
  </div>
</template>

<style scoped>
.erp-preview-banner {
  padding: 8px 16px;
  border-bottom: 1px solid var(--erp-border);
  background: var(--erp-warning-bg);
  color: var(--erp-warning);
  font-size: 13px;
  font-weight: 500;
  text-align: center;
}

.erp-cms-error-wrap {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--space-16) var(--space-8);
}

@media (max-width: 768px) {
  .erp-cms-error-wrap {
    padding: var(--space-10) var(--space-4);
  }
}
</style>
