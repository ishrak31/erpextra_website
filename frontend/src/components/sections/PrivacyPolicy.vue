<script setup>
import { computed } from 'vue'
import { simpleMarkdown } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const v = computed(() => props.values || {})
const sectionTag = computed(() => v.value.section_tag || 'Legal')
const title = computed(() => v.value.title || 'Privacy Policy')
const bodyHtml = computed(() => simpleMarkdown(v.value.privacy_and_policy_in_detail || ''))
</script>

<template>
  <section class="erp-legal-section">
    <div class="erp-legal-shell">
      <article class="erp-legal-card">
        <div v-if="sectionTag" class="erp-legal-tag">// {{ sectionTag.toUpperCase() }}</div>
        <h1 class="erp-legal-title">{{ title }}</h1>
        <div class="erp-legal-body" v-html="bodyHtml"></div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.erp-legal-section {
  background: var(--erp-bg) !important;
  padding: clamp(56px, 7vw, 96px) clamp(20px, 3.5vw, 48px) !important;
}

.erp-legal-shell {
  max-width: 820px;
  margin: 0 auto;
}

.erp-legal-card {
  padding: clamp(28px, 4vw, 52px);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-bg-alt);
}

.erp-legal-tag {
  margin-bottom: 12px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-legal-title {
  margin: 0 0 28px !important;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--erp-border);
  font-family: var(--erp-font-display) !important;
  font-size: clamp(2rem, 4vw, 3rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.04em !important;
}

.erp-legal-body {
  color: var(--erp-text-soft);
  font-size: 0.96rem;
  line-height: 1.78;
}

.erp-legal-body :deep(p) {
  margin: 0 0 18px;
}
</style>
