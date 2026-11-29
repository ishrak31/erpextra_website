<script setup>
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { X } from 'lucide-vue-next'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  width: { type: String, default: '560px' },
  dirty: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])
const dialogRef = ref(null)
const sheetRef = ref(null)
const titleId = `adm-drw-${useId()}`
const dirtyNoticeId = `adm-drw-dirty-${useId()}`
const showDirtyWarning = ref(false)

function attemptClose() {
  if (props.dirty && !showDirtyWarning.value) {
    showDirtyWarning.value = true
    return
  }
  showDirtyWarning.value = false
  emit('close')
}

function forceDiscard() {
  showDirtyWarning.value = false
  emit('close')
}

function handleBackdropClick(event) {
  if (sheetRef.value && !sheetRef.value.contains(event.target)) {
    attemptClose()
  }
}

function handleCancel(event) {
  event.preventDefault()
  attemptClose()
}

function syncOpen(next) {
  const el = dialogRef.value
  if (!el) return
  if (next) {
    showDirtyWarning.value = false
    if (!el.open) el.showModal()
  } else if (el.open) {
    el.close()
  }
}

watch(() => props.open, syncOpen)
watch(
  () => props.dirty,
  (isDirty) => {
    if (!isDirty) showDirtyWarning.value = false
  }
)
onMounted(() => syncOpen(props.open))
onBeforeUnmount(() => {
  if (dialogRef.value?.open) dialogRef.value.close()
})
</script>

<template>
  <dialog
    ref="dialogRef"
    class="adm-drawer"
    :aria-labelledby="titleId"
    :closedby="dirty ? 'none' : 'closerequest'"
    @click="handleBackdropClick"
    @cancel="handleCancel"
  >
    <div ref="sheetRef" class="adm-drawer__sheet" :style="{ '--drawer-w': width }">
      <header class="adm-drawer__header">
        <div class="adm-drawer__heading">
          <h1 :id="titleId" class="adm-drawer__title">{{ title }}</h1>
          <p v-if="subtitle" class="adm-drawer__subtitle">{{ subtitle }}</p>
        </div>
        <button
          type="button"
          class="adm-btn adm-btn--ghost adm-btn--icon"
          aria-label="Close panel"
          autofocus
          @click="attemptClose"
        >
          <X :size="16" aria-hidden="true" />
        </button>
      </header>

      <div
        class="adm-drawer__dirty-bar"
        :class="{ 'is-visible': showDirtyWarning }"
        :aria-hidden="!showDirtyWarning"
      >
        <span :id="dirtyNoticeId">Unsaved changes will be lost if you close this panel.</span>
        <div class="adm-drawer__dirty-actions">
          <button
            type="button"
            class="adm-btn adm-btn--sm adm-btn--danger"
            :aria-describedby="dirtyNoticeId"
            @click="forceDiscard"
          >
            Discard
          </button>
          <button type="button" class="adm-btn adm-btn--sm" @click="showDirtyWarning = false">
            Keep editing
          </button>
        </div>
      </div>

      <div class="adm-drawer__body">
        <slot />
      </div>

      <footer v-if="$slots.footer" class="adm-drawer__footer">
        <slot name="footer" />
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.adm-drawer {
  inset: 0;
  width: 100dvw;
  height: 100dvh;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  overflow: hidden;
}

.adm-drawer[open] {
  display: flex;
  justify-content: flex-end;
}

.adm-drawer__sheet {
  display: flex;
  flex-direction: column;
  width: min(var(--drawer-w, 560px), 100dvw);
  height: 100svh;
  border-left: 1px solid var(--adm-border-strong);
  background: var(--adm-surface);
  color: var(--adm-ink);
  box-shadow: var(--erp-shadow-md);
}

.adm-drawer__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--adm-border);
}

.adm-drawer__heading {
  min-width: 0;
}

.adm-drawer__title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.adm-drawer__subtitle {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: var(--adm-ink-soft);
}

.adm-drawer__dirty-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--adm-border);
  background: var(--erp-warning-bg);
  color: var(--erp-warning);
  font-size: 12.5px;
  visibility: hidden;
  max-height: 0;
  padding-block: 0;
  border-bottom-width: 0;
  overflow: hidden;
}

.adm-drawer__dirty-bar.is-visible {
  visibility: visible;
  max-height: 80px;
  padding-block: 8px;
  border-bottom-width: 1px;
}

.adm-drawer__dirty-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.adm-drawer__body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.adm-drawer__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--adm-border);
  background: var(--adm-surface-subtle);
}
</style>
