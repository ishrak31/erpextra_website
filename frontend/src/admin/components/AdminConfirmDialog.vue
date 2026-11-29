<script setup>
import AdminDialog from './AdminDialog.vue'

defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, required: true },
  message: { type: String, default: '' },
  confirmLabel: { type: String, default: 'Confirm' },
  cancelLabel: { type: String, default: 'Cancel' },
  destructive: { type: Boolean, default: false },
  busy: { type: Boolean, default: false },
})

const emit = defineEmits(['confirm', 'cancel'])
</script>

<template>
  <AdminDialog
    :open="open"
    :title="title"
    size="sm"
    :light-dismiss="!busy"
    @close="emit('cancel')"
  >
    <p class="adm-confirm-msg">{{ message }}</p>
    <slot />
    <template #footer>
      <button
        type="button"
        class="adm-btn"
        :autofocus="destructive"
        :disabled="busy"
        @click="emit('cancel')"
      >
        {{ cancelLabel }}
      </button>
      <button
        type="button"
        class="adm-btn"
        :class="destructive ? 'adm-btn--danger' : 'adm-btn--primary'"
        :autofocus="!destructive"
        :disabled="busy"
        @click="emit('confirm')"
      >
        {{ busy ? 'Working…' : confirmLabel }}
      </button>
    </template>
  </AdminDialog>
</template>

<style scoped>
.adm-confirm-msg {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--adm-ink-soft);
}
</style>
