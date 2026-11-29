<script setup>
defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  as: {
    type: String,
    default: 'h2',
    validator: (v) => ['h1', 'h2', 'h3'].includes(v),
  },
})
</script>

<template>
  <div class="erp-ui-sechead">
    <div class="erp-ui-sechead__copy">
      <p v-if="eyebrow" class="erp-ui-sechead__eyebrow">{{ eyebrow }}</p>
      <component :is="as" v-if="title" class="erp-ui-sechead__title">{{ title }}</component>
      <p v-if="description" class="erp-ui-sechead__desc">{{ description }}</p>
    </div>

    <div v-if="$slots.actions" class="erp-ui-sechead__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.erp-ui-sechead {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-6);
  text-align: left;
}

.erp-ui-sechead__copy {
  max-width: 680px;
}

.erp-ui-sechead__eyebrow {
  margin: 0 0 var(--space-3);
  color: var(--erp-accent-2);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.erp-ui-sechead__title {
  margin: 0;
  color: var(--erp-text);
  font-family: var(--erp-font-display);
  font-size: clamp(1.75rem, 3vw, 2.25rem);
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: var(--leading-tight);
}

.erp-ui-sechead__desc {
  margin: var(--space-4) 0 0;
  max-width: 60ch;
  color: var(--erp-text-soft);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.erp-ui-sechead__actions {
  flex-shrink: 0;
}
</style>
