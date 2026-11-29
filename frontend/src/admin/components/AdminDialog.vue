<script setup>
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { X } from 'lucide-vue-next'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  size: { type: String, default: 'md' }, // 'sm' | 'md' | 'lg'
  lightDismiss: { type: Boolean, default: true },
})

const emit = defineEmits(['close'])
const dialogRef = ref(null)
const titleId = `adm-dlg-${useId()}`
let pressedOutside = false

function isOutside(event, el) {
  const rect = el.getBoundingClientRect()
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  )
}

function handlePointerDown(event) {
  if (!props.lightDismiss || !dialogRef.value) return
  pressedOutside = isOutside(event, dialogRef.value)
}

function handlePointerUp(event) {
  if (!props.lightDismiss || !dialogRef.value) return
  if (pressedOutside && isOutside(event, dialogRef.value)) {
    requestDismiss()
  }
  pressedOutside = false
}

function requestDismiss() {
  emit('close')
}

function handleClose() {
  if (dialogRef.value) {
    dialogRef.value.returnValue = ''
  }
  if (props.open) {
    emit('close')
  }
}

function handleCancel(event) {
  event.preventDefault()
  requestDismiss()
}

function syncOpen(next) {
  const el = dialogRef.value
  if (!el) return
  if (next && !el.open) {
    el.showModal()
  } else if (!next && el.open) {
    el.close()
  }
}

watch(() => props.open, syncOpen)
onMounted(() => syncOpen(props.open))
onBeforeUnmount(() => {
  if (dialogRef.value?.open) dialogRef.value.close()
})
</script>

<template>
  <dialog
    ref="dialogRef"
    class="adm-dialog"
    :class="`adm-dialog--${size}`"
    :aria-labelledby="titleId"
    :closedby="lightDismiss ? 'any' : 'closerequest'"
    @close="handleClose"
    @cancel="handleCancel"
    @pointerdown="handlePointerDown"
    @pointerup="handlePointerUp"
  >
    <div class="adm-dialog__surface">
      <header class="adm-dialog__header">
        <div>
          <h1 :id="titleId" class="adm-dialog__title">{{ title }}</h1>
          <p v-if="description" class="adm-dialog__desc">{{ description }}</p>
        </div>
        <button
          type="button"
          class="adm-btn adm-btn--ghost adm-btn--icon"
          aria-label="Close dialog"
          @click="requestDismiss"
        >
          <X :size="16" aria-hidden="true" />
        </button>
      </header>

      <div class="adm-dialog__body">
        <slot />
      </div>

      <footer v-if="$slots.footer" class="adm-dialog__footer">
        <slot name="footer" />
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.adm-dialog {
  padding: 0;
  border: 1px solid var(--adm-border-strong);
  border-radius: var(--adm-radius-lg);
  background: var(--adm-surface);
  color: var(--adm-ink);
  box-shadow: var(--erp-shadow-md);
  max-height: calc(100dvh - 32px);
  width: min(520px, calc(100vw - 24px));
  margin: auto;
  overflow: hidden;
}

.adm-dialog--sm {
  width: min(420px, calc(100vw - 24px));
}

.adm-dialog--lg {
  width: min(740px, calc(100vw - 24px));
}

.adm-dialog[open] {
  display: flex;
  flex-direction: column;
}

.adm-dialog__surface {
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - 34px);
}

.adm-dialog__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--adm-border);
}

.adm-dialog__title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.3;
}

.adm-dialog__desc {
  margin: 3px 0 0;
  font-size: 13px;
  color: var(--adm-ink-soft);
}

.adm-dialog__body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.adm-dialog__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--adm-border);
  background: var(--adm-surface-subtle);
}
</style>
