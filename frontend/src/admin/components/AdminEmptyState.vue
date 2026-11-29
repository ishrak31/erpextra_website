<script setup>
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  tone: { type: String, default: 'neutral' }, // 'neutral' | 'error'
})
</script>

<template>
  <div class="adm-empty" :class="`adm-empty--${tone}`">
    <h3 class="adm-empty__title">{{ title }}</h3>
    <p v-if="description" class="adm-empty__desc">{{ description }}</p>
    <div v-if="$slots.actions" class="adm-empty__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.adm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 36px 20px;
  text-align: center;
}

.adm-empty__title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--adm-ink);
}

.adm-empty--error .adm-empty__title {
  color: var(--erp-error);
}

.adm-empty__desc {
  margin: 0;
  max-width: 44ch;
  font-size: 13px;
  color: var(--adm-ink-soft);
}

.adm-empty__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}
</style>
