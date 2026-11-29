<script setup>
import { computed, useId } from 'vue'
import { AlertCircle } from 'lucide-vue-next'

const props = defineProps({
  label: { type: String, required: true },
  hint: { type: String, default: '' },
  error: { type: String, default: '' },
  required: { type: Boolean, default: false },
  forId: { type: String, default: '' },
})

const generatedId = `adm-fld-${useId()}`
const inputId = computed(() => props.forId || generatedId)
const hintId = computed(() => `${inputId.value}-hint`)
const errorId = computed(() => `${inputId.value}-error`)
const describedBy = computed(() => {
  const ids = []
  if (props.hint) ids.push(hintId.value)
  if (props.error) ids.push(errorId.value)
  return ids.length ? ids.join(' ') : undefined
})
</script>

<template>
  <div class="adm-field">
    <label :for="inputId" class="adm-field__label">
      <span>{{ label }}</span>
      <span v-if="required" class="adm-field__req" aria-hidden="true">*</span>
    </label>
    <p v-if="hint" :id="hintId" class="adm-field__hint">{{ hint }}</p>
    <slot :input-id="inputId" :described-by="describedBy" :is-invalid="Boolean(error)" />
    <p v-if="error" :id="errorId" class="adm-field__error">
      <AlertCircle :size="13" aria-hidden="true" />
      <span>Error: {{ error }}</span>
    </p>
  </div>
</template>

<style scoped>
.adm-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.adm-field__label {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--adm-ink);
}

.adm-field__req {
  color: var(--erp-error);
}

.adm-field__hint {
  margin: 0;
  font-size: 12px;
  color: var(--adm-ink-faint);
}

.adm-field__error {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin: 2px 0 0;
  font-size: 12px;
  font-weight: 500;
  color: var(--erp-error);
}
</style>
