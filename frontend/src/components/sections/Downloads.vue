<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const v = computed(() => props.values || {})
const items = computed(() => (Array.isArray(v.value.downloads) ? v.value.downloads : []))
</script>

<template>
  <section class="erp-section erp-downloads" id="erpDownloads">
    <div class="erp-container">
      <div class="erp-dl-header">
        <div>
          <span class="erp-dl-kicker">// {{ (v.section_tag || 'Downloads').toUpperCase() }}</span>
          <h2 class="erp-title">{{ v.title || 'Resources & Downloads' }}</h2>
        </div>
        <p v-if="v.description" class="erp-desc">{{ v.description }}</p>
      </div>

      <div v-if="items.length" class="erp-dl-list">
        <a
          v-for="(item, idx) in items"
          :key="idx"
          :href="item.file_url || item.link || '#'"
          class="erp-dl-row"
        >
          <span class="erp-dl-idx">{{ String(idx + 1).padStart(2, '0') }}</span>
          <div class="erp-dl-info">
            <h3>{{ item.title || 'Download' }}</h3>
            <p v-if="item.description">{{ item.description }}</p>
          </div>
          <span class="erp-dl-action">Download ↓</span>
        </a>
      </div>

      <div v-else class="erp-dl-empty">
        <div>
          <strong>Product Brochures &amp; Architecture Briefs</strong>
          <p>{{ v.empty_message || 'Contact our team for tailored technical whitepapers, deployment checklists, or custom solution briefs.' }}</p>
        </div>
        <RouterLink to="/request-a-demo" class="erp-dl-cta">Request Materials →</RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-downloads {
  background: var(--erp-bg) !important;
  padding: clamp(64px, 8vw, 104px) 0 !important;
}

.erp-dl-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px 40px;
  margin-bottom: clamp(28px, 4vw, 40px);
  text-align: left !important;
}

.erp-dl-kicker {
  display: block;
  margin-bottom: 10px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-dl-header .erp-title {
  margin: 0 !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(1.9rem, 3.4vw, 2.9rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.04em !important;
}

.erp-dl-list {
  display: grid;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  overflow: hidden;
}

.erp-dl-row {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 20px 24px;
  border-bottom: 1px solid var(--erp-border);
  background: var(--erp-bg-alt);
  text-decoration: none;
  transition: background 0.2s ease;
}

.erp-dl-row:last-child {
  border-bottom: 0;
}

.erp-dl-row:hover {
  background: var(--erp-surface);
}

.erp-dl-idx {
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.76rem;
  font-weight: 700;
}

.erp-dl-info {
  flex: 1;
}

.erp-dl-info h3 {
  margin: 0 0 3px;
  font-family: var(--erp-font-display);
  font-size: 1.08rem;
  color: var(--erp-text);
}

.erp-dl-info p {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: 0.85rem;
}

.erp-dl-action {
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.76rem;
  font-weight: 700;
}

.erp-dl-empty {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 26px 28px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-bg-alt);
}

.erp-dl-empty strong {
  display: block;
  margin-bottom: 4px;
  font-family: var(--erp-font-display);
  font-size: 1.12rem;
  color: var(--erp-text);
}

.erp-dl-empty p {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: 0.88rem;
  max-width: 56ch;
}

.erp-dl-cta {
  padding: 10px 18px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.78rem;
  font-weight: 700;
  text-decoration: none;
}

.erp-dl-cta:hover {
  border-color: var(--erp-accent);
  background: var(--erp-tag-bg);
}
</style>
