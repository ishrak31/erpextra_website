<script setup>
import { computed } from 'vue'
import { ArrowRight, ArrowUpRight } from 'lucide-vue-next'
import UiButton from '@/components/ui/UiButton.vue'
import { isInternalRoute, normalizeInternalUrl, sanitizeCopy } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const v = computed(() => props.values || {})

function flatten(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .replace(/[?!.…]+$/g, '')
    .trim()
    .toLowerCase()
}

function inferRouteFromLabel(label, fallback) {
  const text = String(label || '').toLowerCase()
  if (text.includes('module')) return '/modules'
  if (text.includes('industr')) return '/industries'
  if (text.includes('client') || text.includes('stor')) return '/clients'
  if (text.includes('work') || text.includes('process')) return '/how-we-work'
  if (text.includes('platform')) return '/platform'
  if (text.includes('partner')) return '/partners'
  if (text.includes('resource') || text.includes('guide')) return '/resources'
  if (text.includes('demo') || text.includes('call') || text.includes('consult') || text.includes('talk') || text.includes('support') || text.includes('expert')) {
    return '/request-a-demo'
  }
  return fallback
}

const sectionTag = computed(() => sanitizeCopy(v.value.section_tag || 'Get Started'))

const title = computed(() => {
  const cleaned = sanitizeCopy(v.value.title)
  return cleaned || 'See ERPExtra running on your workflows'
})

const description = computed(() => {
  const raw = sanitizeCopy(v.value.description)
  if (!raw) {
    return 'Walk through your accounting, purchasing, and operational requirements with an implementation architect.'
  }
  if (flatten(raw) === flatten(title.value)) return ''
  return raw
})

const primaryLabel = computed(() => sanitizeCopy(v.value.primary_text || 'Schedule a Discovery Call'))
const secondaryLabel = computed(() => sanitizeCopy(v.value.secondary_button_text || 'See Client Stories'))

const primaryLink = computed(() => {
  const normalized = normalizeInternalUrl(v.value.primary_button_link)
  return normalized || inferRouteFromLabel(primaryLabel.value, '/request-a-demo')
})

const secondaryLink = computed(() => {
  const normalized = normalizeInternalUrl(v.value.secondary_button_link)
  return normalized || inferRouteFromLabel(secondaryLabel.value, '/clients')
})
</script>

<template>
  <section id="erpEndSection" class="erp-end-section">
    <div id="erpEndInner" class="erp-end-container">
      <div class="erp-end-copy">
        <p class="erp-end-eyebrow">{{ sectionTag }}</p>
        <h2 class="erp-end-title">{{ title }}</h2>
        <p v-if="description" class="erp-end-desc">{{ description }}</p>
      </div>

      <div v-if="!v.hide_buttons" class="erp-end-actions">
        <UiButton
          variant="inverse"
          size="lg"
          :to="isInternalRoute(primaryLink) ? primaryLink : null"
          :href="!isInternalRoute(primaryLink) ? primaryLink : ''"
        >
          <span>{{ primaryLabel }}</span>
          <ArrowRight :size="18" aria-hidden="true" />
        </UiButton>

        <UiButton
          variant="inverse-outline"
          size="lg"
          :to="isInternalRoute(secondaryLink) ? secondaryLink : null"
          :href="!isInternalRoute(secondaryLink) ? secondaryLink : ''"
        >
          <span>{{ secondaryLabel }}</span>
          <ArrowUpRight :size="18" aria-hidden="true" />
        </UiButton>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-end-section {
  background: #003d06;
  color: #ffffff;
  padding: var(--space-16) 0;
}

.erp-end-container {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-8);
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}

.erp-end-copy {
  max-width: 640px;
  text-align: left;
}

.erp-end-eyebrow {
  margin: 0 0 var(--space-3);
  color: #00e5a0;
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.erp-end-title {
  margin: 0;
  color: #ffffff;
  font-size: clamp(1.75rem, 3vw, 2.25rem);
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: var(--leading-tight);
}

.erp-end-desc {
  margin: var(--space-4) 0 0;
  color: rgba(255, 255, 255, 0.84);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.erp-end-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

@media (max-width: 768px) {
  .erp-end-section {
    padding: var(--space-12) 0;
  }
}
</style>
