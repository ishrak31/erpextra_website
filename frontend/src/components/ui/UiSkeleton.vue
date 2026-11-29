<script setup>
defineProps({
  variant: {
    type: String,
    default: 'page',
    validator: (v) => ['page', 'cards', 'line'].includes(v),
  },
})
</script>

<template>
  <div v-if="variant === 'page'" class="erp-sk-page" aria-live="polite" aria-label="Loading page content">
    <div class="erp-sk-hero">
      <div class="erp-sk-copy">
        <span class="erp-sk-block erp-sk-w-28 erp-sk-h-4"></span>
        <span class="erp-sk-block erp-sk-w-90 erp-sk-h-12"></span>
        <span class="erp-sk-block erp-sk-w-75 erp-sk-h-4"></span>
        <span class="erp-sk-block erp-sk-w-60 erp-sk-h-4"></span>
      </div>
      <span class="erp-sk-block erp-sk-panel"></span>
    </div>
    <div class="erp-sk-grid">
      <span class="erp-sk-block erp-sk-card"></span>
      <span class="erp-sk-block erp-sk-card"></span>
      <span class="erp-sk-block erp-sk-card"></span>
    </div>
  </div>

  <div v-else-if="variant === 'cards'" class="erp-sk-grid" aria-live="polite" aria-label="Loading items">
    <span class="erp-sk-block erp-sk-card"></span>
    <span class="erp-sk-block erp-sk-card"></span>
    <span class="erp-sk-block erp-sk-card"></span>
  </div>

  <span v-else class="erp-sk-block erp-sk-w-60 erp-sk-h-4"></span>
</template>

<style scoped>
.erp-sk-page {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--space-16) var(--space-8);
}

.erp-sk-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 0.9fr);
  gap: var(--space-12);
  align-items: center;
  margin-bottom: var(--space-12);
}

.erp-sk-copy {
  display: grid;
  gap: var(--space-4);
}

.erp-sk-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
}

.erp-sk-block {
  display: block;
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface-2);
  animation: erp-sk-pulse 1.5s ease-in-out infinite;
}

.erp-sk-w-28 { width: 28%; }
.erp-sk-w-60 { width: 60%; }
.erp-sk-w-75 { width: 75%; }
.erp-sk-w-90 { width: 90%; }
.erp-sk-h-4 { height: 16px; }
.erp-sk-h-12 { height: 64px; }
.erp-sk-panel { height: 320px; border-radius: var(--erp-radius-md); }
.erp-sk-card { height: 128px; border-radius: var(--erp-radius-md); }

@keyframes erp-sk-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
}

@media (max-width: 768px) {
  .erp-sk-page {
    padding: var(--space-10) var(--space-4);
  }

  .erp-sk-hero,
  .erp-sk-grid {
    grid-template-columns: 1fr;
    gap: var(--space-6);
  }

  .erp-sk-panel {
    height: 220px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-sk-block {
    animation: none;
  }
}
</style>
