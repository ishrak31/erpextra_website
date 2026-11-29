<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Loader2 } from 'lucide-vue-next'

const props = defineProps({
  variant: {
    type: String,
    default: 'primary',
    validator: (v) => ['primary', 'secondary', 'ghost', 'inverse', 'inverse-outline'].includes(v),
  },
  size: {
    type: String,
    default: 'md',
    validator: (v) => ['sm', 'md', 'lg'].includes(v),
  },
  to: { type: [String, Object], default: null },
  href: { type: String, default: '' },
  type: { type: String, default: 'button' },
  disabled: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  block: { type: Boolean, default: false },
})

const componentTag = computed(() => {
  if (props.to) return RouterLink
  if (props.href) return 'a'
  return 'button'
})

const classes = computed(() => [
  'erp-ui-btn',
  `erp-ui-btn--${props.variant}`,
  `erp-ui-btn--${props.size}`,
  {
    'erp-ui-btn--block': props.block,
    'erp-ui-btn--disabled': props.disabled || props.loading,
  },
])
</script>

<template>
  <component
    :is="componentTag"
    :to="to || undefined"
    :href="href || undefined"
    :type="componentTag === 'button' ? type : undefined"
    :disabled="componentTag === 'button' ? disabled || loading : undefined"
    :aria-disabled="disabled || loading ? 'true' : undefined"
    :aria-busy="loading ? 'true' : undefined"
    :class="classes"
  >
    <Loader2 v-if="loading" class="erp-ui-btn__spin" :size="16" aria-hidden="true" />
    <slot />
  </component>
</template>

<style scoped>
.erp-ui-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: 2.5rem;
  padding: 0 var(--space-5);
  border-radius: var(--erp-radius-sm);
  border: 1px solid transparent;
  font-family: var(--erp-font-body);
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ui-btn--sm {
  min-height: 2.25rem;
  padding: 0 var(--space-4);
}

.erp-ui-btn--lg {
  min-height: 2.75rem;
  padding: 0 var(--space-6);
  font-size: var(--text-base);
}

@media (pointer: coarse) {
  .erp-ui-btn,
  .erp-ui-btn--sm {
    min-height: 44px;
  }

  .erp-ui-btn--lg {
    min-height: 48px;
  }
}

.erp-ui-btn--block {
  width: 100%;
}

.erp-ui-btn--primary {
  background: var(--erp-accent);
  border-color: var(--erp-accent);
  color: var(--erp-on-accent);
}

.erp-ui-btn--primary:hover:not(:disabled) {
  background: var(--erp-accent-hover);
  border-color: var(--erp-accent-hover);
}

.erp-ui-btn--primary:active:not(:disabled) {
  background: var(--erp-accent-active);
}

.erp-ui-btn--secondary {
  background: var(--erp-surface);
  border-color: var(--erp-border-2);
  color: var(--erp-text);
}

.erp-ui-btn--secondary:hover:not(:disabled) {
  background: var(--erp-surface-2);
  border-color: var(--erp-strong);
}

.erp-ui-btn--ghost {
  background: transparent;
  border-color: transparent;
  color: var(--erp-text-soft);
}

.erp-ui-btn--ghost:hover:not(:disabled) {
  background: var(--erp-surface-2);
  color: var(--erp-text);
}

.erp-ui-btn--inverse {
  background: #00e5a0;
  border-color: #00e5a0;
  color: #003d06;
}

.erp-ui-btn--inverse:hover:not(:disabled) {
  background: #29f0b3;
  border-color: #29f0b3;
}

.erp-ui-btn--inverse-outline {
  background: transparent;
  border-color: rgba(255, 255, 255, 0.32);
  color: #ffffff;
}

.erp-ui-btn--inverse-outline:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.1);
  border-color: #ffffff;
}

.erp-ui-btn--disabled,
.erp-ui-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  pointer-events: none;
}

.erp-ui-btn__spin {
  animation: erp-btn-spin 0.9s linear infinite;
}

@keyframes erp-btn-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-ui-btn {
    transition: none;
  }
}
</style>
