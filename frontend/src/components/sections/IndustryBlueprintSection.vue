<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import IndustryBlueprint from '@/components/industries/IndustryBlueprint.vue'
import UiSectionHeader from '@/components/ui/UiSectionHeader.vue'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const v = computed(() => props.values || {})
const blueprintRef = ref(null)

function onExternalSelect(event) {
  const slug = event?.detail?.slug
  const mod = event?.detail?.module || ''
  if (slug && blueprintRef.value) {
    blueprintRef.value.selectIndustry(slug, mod)
  }
}

onMounted(() => {
  window.addEventListener('erpextra-blueprint-select', onExternalSelect)
})

onBeforeUnmount(() => {
  window.removeEventListener('erpextra-blueprint-select', onExternalSelect)
})
</script>

<template>
  <section id="erpIndustryBlueprint" class="erp-bp-section">
    <div class="erp-bp-container">
      <UiSectionHeader
        :eyebrow="v.section_tag || 'Blueprint Configurator'"
        :title="v.title || 'Estimate your sector rollout in three steps'"
        :description="
          v.description ||
          'Choose your industry and team size to get a recommended module stack, phased rollout duration, and a server-verified estimate sent to our architects.'
        "
      />

      <IndustryBlueprint ref="blueprintRef" />
    </div>
  </section>
</template>

<style scoped>
.erp-bp-section {
  scroll-margin-top: 80px;
  background: var(--erp-bg);
  border-bottom: 1px solid var(--erp-border);
  padding: var(--erp-section-pad);
}

.erp-bp-container {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8);
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}
</style>
