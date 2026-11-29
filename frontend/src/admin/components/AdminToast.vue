<script setup>
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-vue-next'
import { useAdminToast } from '@/admin/composables/useAdminToast'

const { toasts, liveAnnouncement, dismiss, pause, resume } = useAdminToast()

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
}
</script>

<template>
  <div class="adm-toast-region" role="region" aria-label="Notifications">
    <p class="adm-sr-only">Screen reader notifications</p>
    <div class="adm-sr-only" aria-live="polite" aria-atomic="true">{{ liveAnnouncement }}</div>

    <div
      v-for="item in toasts"
      :key="item.id"
      class="adm-toast"
      :class="`adm-toast--${item.tone}`"
      @mouseenter="pause(item.id)"
      @mouseleave="resume(item.id)"
      @focusin="pause(item.id)"
      @focusout="resume(item.id)"
    >
      <component :is="icons[item.tone] || Info" :size="16" class="adm-toast__icon" aria-hidden="true" />
      <div class="adm-toast__body">
        <strong class="adm-toast__title">{{ item.title }}</strong>
        <p v-if="item.description" class="adm-toast__desc">{{ item.description }}</p>
      </div>
      <button
        type="button"
        class="adm-toast__close"
        aria-label="Dismiss notification"
        @click="dismiss(item.id)"
      >
        <X :size="14" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.adm-toast-region {
  position: fixed;
  z-index: 400;
  right: 16px;
  bottom: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(380px, calc(100vw - 32px));
  pointer-events: none;
}

.adm-toast {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 12px;
  border: 1px solid var(--adm-border-strong);
  border-radius: var(--adm-radius-lg);
  background: var(--adm-surface);
  color: var(--adm-ink);
  box-shadow: var(--erp-shadow-md);
  pointer-events: auto;
}

.adm-toast--success {
  border-left: 3px solid var(--erp-success);
}

.adm-toast--error {
  border-left: 3px solid var(--erp-error);
}

.adm-toast--warning {
  border-left: 3px solid var(--erp-warning);
}

.adm-toast--info {
  border-left: 3px solid var(--erp-accent-2);
}

.adm-toast__icon {
  margin-top: 2px;
  flex-shrink: 0;
}

.adm-toast--success .adm-toast__icon { color: var(--erp-success); }
.adm-toast--error .adm-toast__icon { color: var(--erp-error); }
.adm-toast--warning .adm-toast__icon { color: var(--erp-warning); }
.adm-toast--info .adm-toast__icon { color: var(--erp-accent-2); }

.adm-toast__body {
  flex: 1;
  min-width: 0;
}

.adm-toast__title {
  display: block;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.3;
}

.adm-toast__desc {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: var(--adm-ink-soft);
  overflow-wrap: anywhere;
}

.adm-toast__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--adm-ink-soft);
  cursor: pointer;
}

.adm-toast__close:hover {
  background: var(--erp-surface-2);
  color: var(--adm-ink);
}
</style>
