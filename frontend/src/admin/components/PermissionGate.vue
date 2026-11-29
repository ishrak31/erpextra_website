<script setup>
import { computed } from 'vue'
import { ShieldAlert } from 'lucide-vue-next'
import { useAdminSession } from '@/admin/composables/useAdminSession'

const props = defineProps({
  module: { type: String, required: true },
  action: { type: String, default: 'read' },
  fallback: { type: Boolean, default: false },
})

const { can } = useAdminSession()
const allowed = computed(() => can(props.module, props.action))
</script>

<template>
  <slot v-if="allowed" />
  <div v-else-if="fallback" class="adm-denied adm-panel">
    <ShieldAlert :size="24" class="adm-denied__icon" aria-hidden="true" />
    <h2>Access restricted</h2>
    <p>Your current role does not have permission to view or edit this section.</p>
  </div>
</template>

<style scoped>
.adm-denied {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 40px 24px;
  text-align: center;
}

.adm-denied__icon {
  color: var(--erp-warning);
  margin-bottom: 4px;
}

.adm-denied h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.adm-denied p {
  margin: 0;
  font-size: 13.5px;
  color: var(--adm-ink-soft);
}
</style>
