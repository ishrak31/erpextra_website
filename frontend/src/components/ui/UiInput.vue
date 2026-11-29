<script setup>
import { computed, useId } from 'vue'
import { AlertCircle } from 'lucide-vue-next'

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  id: { type: String, default: '' },
  label: { type: String, default: '' },
  type: { type: String, default: 'text' },
  placeholder: { type: String, default: '' },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  error: { type: String, default: '' },
  hint: { type: String, default: '' },
  autocomplete: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'blur'])
const uid = useId()
const inputId = computed(() => props.id || `erp-input-${uid}`)
const describedBy = computed(() => {
  if (props.error) return `${inputId.value}-error`
  if (props.hint) return `${inputId.value}-hint`
  return undefined
})
</script>

<template>
  <div class="erp-ui-field">
    <label v-if="label" :for="inputId" class="erp-ui-field__label">
      <span>{{ label }}</span>
      <span v-if="required" class="erp-ui-field__req" aria-hidden="true">*</span>
    </label>

    <input
      :id="inputId"
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :required="required"
      :disabled="disabled"
      :autocomplete="autocomplete"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      class="erp-ui-field__control"
      :class="{ 'erp-ui-field__control--error': Boolean(error) }"
      @input="emit('update:modelValue', $event.target.value)"
      @blur="emit('blur', $event)"
    />

    <p v-if="error" :id="`${inputId}-error`" class="erp-ui-field__error" role="alert">
      <AlertCircle :size="14" aria-hidden="true" />
      <span>{{ error }}</span>
    </p>
    <p v-else-if="hint" :id="`${inputId}-hint`" class="erp-ui-field__hint">
      {{ hint }}
    </p>
  </div>
</template>

<style scoped>
.erp-ui-field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.erp-ui-field__label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 500;
}

.erp-ui-field__req {
  color: var(--erp-error);
}

.erp-ui-field__control {
  width: 100%;
  min-height: 44px;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    box-shadow var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ui-field__control::placeholder {
  color: var(--erp-text-faint);
}

.erp-ui-field__control:focus {
  outline: none;
  border-color: var(--erp-accent-2);
  box-shadow: 0 0 0 3px var(--erp-input-focus-ring);
}

.erp-ui-field__control--error {
  border-color: var(--erp-error);
}

.erp-ui-field__control:disabled {
  background: var(--erp-surface-2);
  color: var(--erp-text-faint);
  cursor: not-allowed;
}

.erp-ui-field__error {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  margin: 0;
  color: var(--erp-error);
  font-size: var(--text-xs);
  font-weight: 500;
}

.erp-ui-field__hint {
  margin: 0;
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}
</style>
