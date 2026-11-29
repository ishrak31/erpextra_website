<script setup>
import { ref, watch } from 'vue'
import { Upload, Check, Search } from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'
import { useAdminToast } from '@/admin/composables/useAdminToast'
import AdminDialog from './AdminDialog.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  selectedUrl: { type: String, default: '' },
  fileType: { type: String, default: 'image' },
})

const emit = defineEmits(['close', 'select'])
const toast = useAdminToast()

const files = ref([])
const loading = ref(false)
const uploading = ref(false)
const search = ref('')
const fileInputRef = ref(null)

async function loadFiles() {
  loading.value = true
  try {
    const res = await adminApi.listMedia({ search: search.value, file_type: props.fileType, page: 1, page_size: 40 })
    files.value = res?.rows || []
  } catch (err) {
    toast.error('Failed to load media', err.message)
  } finally {
    loading.value = false
  }
}

async function handleUpload(event) {
  const file = event.target.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const uploaded = await adminApi.uploadMedia(file, false)
    toast.success('Uploaded', uploaded.file_name)
    files.value = [uploaded, ...files.value]
    emit('select', uploaded.file_url)
    emit('close')
  } catch (err) {
    toast.error('Upload failed', err.message)
  } finally {
    uploading.value = false
    if (fileInputRef.value) fileInputRef.value.value = ''
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) loadFiles()
  }
)
</script>

<template>
  <AdminDialog :open="open" title="Choose Media" description="Select an existing file or upload a new asset." size="lg" @close="emit('close')">
    <div class="adm-mp-bar">
      <div class="adm-mp-search">
        <Search :size="14" aria-hidden="true" />
        <input
          v-model="search"
          type="search"
          class="adm-input"
          placeholder="Filter by filename…"
          @keyup.enter="loadFiles"
        />
        <button type="button" class="adm-btn adm-btn--sm" @click="loadFiles">Search</button>
      </div>
      <div>
        <input
          ref="fileInputRef"
          type="file"
          class="adm-sr-only"
          accept="image/*,.pdf"
          @change="handleUpload"
        />
        <button
          type="button"
          class="adm-btn adm-btn--primary adm-btn--sm"
          :disabled="uploading"
          @click="fileInputRef?.click()"
        >
          <Upload :size="14" aria-hidden="true" />
          <span>{{ uploading ? 'Uploading…' : 'Upload File' }}</span>
        </button>
      </div>
    </div>

    <div v-if="loading" class="adm-mp-status">Loading media library…</div>
    <div v-else-if="!files.length" class="adm-mp-status">No matching files found. Upload one above.</div>
    <div v-else class="adm-mp-grid">
      <button
        v-for="item in files"
        :key="item.name"
        type="button"
        class="adm-mp-card"
        :class="{ 'is-selected': item.file_url === selectedUrl }"
        @click="emit('select', item.file_url); emit('close')"
      >
        <div class="adm-mp-thumb">
          <img v-if="item.kind === 'image'" :src="item.file_url" :alt="item.file_name" loading="lazy" />
          <span v-else class="adm-mono">{{ item.file_type }}</span>
          <span v-if="item.file_url === selectedUrl" class="adm-mp-check" aria-hidden="true">
            <Check :size="13" />
          </span>
        </div>
        <span class="adm-mp-name">{{ item.file_name }}</span>
      </button>
    </div>
  </AdminDialog>
</template>

<style scoped>
.adm-mp-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.adm-mp-search {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  min-width: 220px;
}

.adm-mp-status {
  padding: 28px;
  text-align: center;
  color: var(--adm-ink-soft);
  font-size: 13px;
}

.adm-mp-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(124px, 1fr));
  gap: 10px;
}

.adm-mp-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 6px;
  border: 1px solid var(--adm-border);
  border-radius: var(--adm-radius);
  background: var(--adm-surface-subtle);
  text-align: left;
  cursor: pointer;
}

.adm-mp-card:hover {
  border-color: var(--erp-accent-2);
}

.adm-mp-card.is-selected {
  border-color: var(--erp-accent-2);
  background: var(--adm-accent-subtle);
}

.adm-mp-thumb {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: 4px;
  background: var(--adm-surface);
}

.adm-mp-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.adm-mp-check {
  position: absolute;
  top: 4px;
  right: 4px;
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  background: var(--adm-accent);
  color: var(--adm-on-accent);
}

.adm-mp-name {
  font-size: 11.5px;
  color: var(--adm-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
