<script setup>
defineProps({
  tone: {
    type: String,
    default: 'neutral',
    validator: (v) => ['neutral', 'brand', 'success', 'warning', 'error'].includes(v),
  },
  dot: { type: Boolean, default: false },
})
</script>

<template>
  <span class="erp-ui-badge" :class="`erp-ui-badge--${tone}`">
    <span v-if="dot" class="erp-ui-badge__dot" aria-hidden="true"></span>
    <slot />
  </span>
</template>

<style scoped>
.erp-ui-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-2);
  border-radius: var(--erp-radius-sm);
  border: 1px solid var(--erp-border);
  background: var(--erp-surface-2);
  color: var(--erp-text-soft);
  font-family: var(--erp-font-body);
  font-size: var(--text-xs);
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
}

.erp-ui-badge--brand {
  background: var(--erp-tag-bg);
  border-color: var(--erp-tag-border);
  color: var(--erp-accent-2);
}

.erp-ui-badge--success {
  background: var(--erp-success-bg);
  border-color: var(--erp-tag-border);
  color: var(--erp-success);
}

.erp-ui-badge--warning {
  background: var(--erp-warning-bg);
  border-color: rgba(180, 83, 9, 0.24);
  color: var(--erp-warning);
}

.erp-ui-badge--error {
  background: var(--erp-error-bg);
  border-color: rgba(185, 28, 28, 0.24);
  color: var(--erp-error);
}

.erp-ui-badge__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
</style>
