<script setup>
import { AlertCircle, Inbox } from 'lucide-vue-next'

defineProps({
  title: { type: String, default: 'Nothing to show yet' },
  description: { type: String, default: '' },
  tone: {
    type: String,
    default: 'neutral',
    validator: (v) => ['neutral', 'error'].includes(v),
  },
})
</script>

<template>
  <div
    class="erp-ui-empty"
    :class="`erp-ui-empty--${tone}`"
    :role="tone === 'error' ? 'alert' : 'status'"
  >
    <div class="erp-ui-empty__icon" aria-hidden="true">
      <slot name="icon">
        <AlertCircle v-if="tone === 'error'" :size="24" />
        <Inbox v-else :size="24" />
      </slot>
    </div>
    <h3 class="erp-ui-empty__title">{{ title }}</h3>
    <p v-if="description" class="erp-ui-empty__desc">{{ description }}</p>
    <div v-if="$slots.actions" class="erp-ui-empty__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.erp-ui-empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-8);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
  text-align: left;
}

.erp-ui-empty__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  border: 1px solid var(--erp-border);
  color: var(--erp-text-soft);
}

.erp-ui-empty--error .erp-ui-empty__icon {
  background: var(--erp-error-bg);
  color: var(--erp-error);
}

.erp-ui-empty__title {
  margin: 0;
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--erp-text);
}

.erp-ui-empty__desc {
  margin: 0;
  max-width: 56ch;
  font-size: var(--text-sm);
  color: var(--erp-text-soft);
}

.erp-ui-empty__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-2);
}
</style>
