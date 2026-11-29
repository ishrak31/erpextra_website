<script setup>
import { onBeforeUnmount, watch } from 'vue'
import { X } from 'lucide-vue-next'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  maxWidth: { type: String, default: '560px' },
})

const emit = defineEmits(['close'])

function onKeydown(event) {
  if (event.key === 'Escape' && props.open) {
    emit('close')
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (typeof document === 'undefined') return
    document.body.style.overflow = isOpen ? 'hidden' : ''
    if (isOpen) {
      window.addEventListener('keydown', onKeydown)
    } else {
      window.removeEventListener('keydown', onKeydown)
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = ''
  }
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="erp-ui-modal-scrim"
      role="dialog"
      aria-modal="true"
      :aria-label="title || 'Dialog'"
      @click.self="emit('close')"
    >
      <div class="erp-ui-modal" :style="{ maxWidth }">
        <header class="erp-ui-modal__head">
          <div class="erp-ui-modal__titles">
            <h3 v-if="title" class="erp-ui-modal__title">{{ title }}</h3>
            <p v-if="description" class="erp-ui-modal__desc">{{ description }}</p>
          </div>
          <button
            type="button"
            class="erp-ui-modal__close"
            aria-label="Close modal"
            @click="emit('close')"
          >
            <X :size="20" aria-hidden="true" />
          </button>
        </header>

        <div class="erp-ui-modal__body">
          <slot />
        </div>

        <footer v-if="$slots.footer" class="erp-ui-modal__foot">
          <slot name="footer" />
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.erp-ui-modal-scrim {
  position: fixed;
  inset: 0;
  z-index: 240;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
  background: rgba(12, 18, 22, 0.56);
}

.erp-ui-modal {
  width: 100%;
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
  color: var(--erp-text);
  box-shadow: var(--erp-shadow-md);
}

.erp-ui-modal__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-5) var(--space-6);
  border-bottom: 1px solid var(--erp-border);
}

.erp-ui-modal__title {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--erp-text);
}

.erp-ui-modal__desc {
  margin: var(--space-1) 0 0;
  font-size: var(--text-sm);
  color: var(--erp-text-soft);
}

.erp-ui-modal__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  margin: -8px -8px 0 0;
  border: 1px solid transparent;
  border-radius: var(--erp-radius-sm);
  background: transparent;
  color: var(--erp-text-soft);
  cursor: pointer;
  transition:
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ui-modal__close:hover {
  background: var(--erp-surface-2);
  color: var(--erp-text);
}

.erp-ui-modal__body {
  padding: var(--space-6);
}

.erp-ui-modal__foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-6);
  border-top: 1px solid var(--erp-border);
  background: var(--erp-bg-alt);
}
</style>
