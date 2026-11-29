<script setup>
import { computed } from 'vue'
import IndustryModuleMatrix from '@/components/industries/IndustryModuleMatrix.vue'
import UiSectionHeader from '@/components/ui/UiSectionHeader.vue'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const v = computed(() => props.values || {})

function onConfigureBlueprint({ slug, module }) {
  window.dispatchEvent(
    new CustomEvent('erpextra-blueprint-select', {
      detail: { slug, module },
    })
  )
  const target = document.getElementById('erpIndustryBlueprint')
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}
</script>

<template>
  <section id="erpIndustryMatrix" class="erp-mtx-section">
    <div class="erp-mtx-container">
      <UiSectionHeader
        :eyebrow="v.section_tag || 'Capability Coverage'"
        :title="v.title || 'Industry × Module Coverage Matrix'"
        :description="
          v.description ||
          'See at a glance which modules are Core, Recommended, or Optional for each sector. Click any cell to pre-load the Blueprint Builder below.'
        "
      />

      <IndustryModuleMatrix @configure-blueprint="onConfigureBlueprint" />
    </div>
  </section>
</template>

<style scoped>
.erp-mtx-section {
  scroll-margin-top: 80px;
  background: var(--erp-bg-alt);
  border-bottom: 1px solid var(--erp-border);
  padding: var(--erp-section-pad);
}

.erp-mtx-container {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8);
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}
</style>
