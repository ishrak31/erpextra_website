<script setup>
import { onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { Copy, FileText, RefreshCw, Search, Trash2, Upload } from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'
import { useAdminSession } from '@/admin/composables/useAdminSession'
import { useAdminToast } from '@/admin/composables/useAdminToast'
import AdminConfirmDialog from '@/admin/components/AdminConfirmDialog.vue'
import AdminEmptyState from '@/admin/components/AdminEmptyState.vue'
import PermissionGate from '@/admin/components/PermissionGate.vue'

const { can } = useAdminSession()
const toast = useAdminToast()

const rows = ref([])
const total = ref(0)
const page = ref(1)
const loading = ref(true)
const error = ref('')
const search = ref('')
const fileType = ref('all')

const uploading = ref(false)
const fileInputRef = ref(null)
const deleteTarget = ref(null)
const deleting = ref(false)

function formatSize(bytes) {
  if (!bytes) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

async function fetchMedia() {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.listMedia({ search: search.value, file_type: fileType.value, page: page.value, page_size: 30 })
    rows.value = res.rows || []
    total.value = res.total || 0
  } catch (err) {
    error.value = err.message || 'Could not load media library.'
  } finally {
    loading.value = false
  }
}

async function handleFileSelect(event) {
  const files = Array.from(event.target.files || [])
  if (!files.length) return
  uploading.value = true
  let okCount = 0
  for (const file of files) {
    try {
      await adminApi.uploadMedia(file, false)
      okCount++
    } catch (err) {
      toast.error(`Upload failed: ${file.name}`, err.message)
    }
  }
  uploading.value = false
  if (fileInputRef.value) fileInputRef.value.value = ''
  if (okCount) {
    toast.success('Uploaded', `${okCount} file(s) added to media library.`)
    fetchMedia()
  }
}

async function copyUrl(url) {
  try {
    await navigator.clipboard.writeText(url)
    toast.info('URL copied', url)
  } catch (_) {
    toast.warning('Copy failed', url)
  }
}

async function confirmDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await adminApi.deleteMedia(deleteTarget.value.name)
    toast.success('File deleted', deleteTarget.value.file_name)
    deleteTarget.value = null
    await fetchMedia()
  } catch (err) {
    toast.error('Cannot delete file', err.message)
  } finally {
    deleting.value = false
  }
}

watch(fileType, () => {
  page.value = 1
  fetchMedia()
})

onMounted(fetchMedia)
</script>

<template>
  <div class="adm-page">
    <PermissionGate module="media" action="read" fallback>
      <header class="adm-page-header">
        <div>
          <h1 class="adm-page-title">Media Library</h1>
          <p class="adm-page-subtitle">Upload images and PDFs, check where each asset is used, and protect referenced files from deletion.</p>
        </div>
        <div class="adm-actions">
          <button type="button" class="adm-btn" @click="fetchMedia">
            <RefreshCw :size="14" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <template v-if="can('media', 'create')">
            <input
              ref="fileInputRef"
              type="file"
              multiple
              accept="image/*,.pdf"
              class="adm-sr-only"
              @change="handleFileSelect"
            />
            <button type="button" class="adm-btn adm-btn--primary" :disabled="uploading" @click="fileInputRef?.click()">
              <Upload :size="14" aria-hidden="true" />
              <span>{{ uploading ? 'Uploading…' : 'Upload Files' }}</span>
            </button>
          </template>
        </div>
      </header>

      <div class="adm-panel">
        <div class="adm-toolbar">
          <div class="adm-toolbar-group" style="flex: 1">
            <div class="adm-search-inline">
              <Search :size="14" aria-hidden="true" />
              <input
                v-model="search"
                type="search"
                class="adm-input"
                placeholder="Search filename or path…"
                @keyup.enter="page = 1; fetchMedia()"
              />
            </div>
            <select v-model="fileType" class="adm-select" style="width: auto" aria-label="Filter by file type">
              <option value="all">All types</option>
              <option value="image">Images</option>
              <option value="document">PDF documents</option>
            </select>
          </div>
          <span class="adm-muted adm-num">{{ total }} file{{ total === 1 ? '' : 's' }}</span>
        </div>

        <AdminEmptyState v-if="error" tone="error" title="Could not load media" :description="error">
          <template #actions>
            <button type="button" class="adm-btn adm-btn--primary" @click="fetchMedia">Retry</button>
          </template>
        </AdminEmptyState>

        <div v-else-if="loading" class="adm-panel-body adm-muted">Scanning media library and page usage…</div>

        <AdminEmptyState
          v-else-if="!rows.length"
          title="No media files found"
          description="Upload PNG, JPEG, WebP, SVG, GIF, or PDF files (up to 10 MB, verified by magic bytes)."
        >
          <template #actions>
            <button v-if="can('media', 'create')" type="button" class="adm-btn adm-btn--primary" @click="fileInputRef?.click()">
              Upload First File
            </button>
          </template>
        </AdminEmptyState>

        <div v-else class="adm-media-grid">
          <article v-for="item in rows" :key="item.name" class="adm-media-card">
            <div class="adm-media-thumb">
              <img v-if="item.kind === 'image'" :src="item.file_url" :alt="item.file_name" loading="lazy" />
              <div v-else class="adm-media-doc">
                <FileText :size="26" aria-hidden="true" />
                <span class="adm-mono">{{ item.file_type }}</span>
              </div>
            </div>

            <div class="adm-media-body">
              <strong class="adm-media-name" :title="item.file_name">{{ item.file_name }}</strong>
              <span class="adm-mono adm-media-meta">{{ formatSize(item.file_size) }} · {{ item.file_type }}</span>

              <div v-if="item.used_in.length" class="adm-used-in">
                <span class="adm-badge adm-badge--accent adm-num">Used in {{ item.used_in.length }}</span>
                <RouterLink
                  v-for="(refItem, rIdx) in item.used_in.slice(0, 2)"
                  :key="rIdx"
                  :to="refItem.to"
                  class="adm-used-link"
                >
                  {{ refItem.label }}
                </RouterLink>
              </div>
              <span v-else class="adm-badge">Unused</span>
            </div>

            <div class="adm-media-foot">
              <button type="button" class="adm-btn adm-btn--sm" @click="copyUrl(item.file_url)">
                <Copy :size="12" aria-hidden="true" />
                <span>Copy URL</span>
              </button>
              <button
                v-if="can('media', 'delete')"
                type="button"
                class="adm-btn adm-btn--sm adm-btn--danger-ghost"
                :disabled="item.usage_count > 0"
                :title="item.usage_count > 0 ? 'File is in use — remove references before deleting' : 'Delete file'"
                @click="deleteTarget = item"
              >
                <Trash2 :size="13" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      </div>

      <AdminConfirmDialog
        :open="Boolean(deleteTarget)"
        title="Delete media file?"
        :message="`Permanently delete '${deleteTarget?.file_name}'?`"
        confirm-label="Delete File"
        destructive
        :busy="deleting"
        @confirm="confirmDelete"
        @cancel="deleteTarget = null"
      />
    </PermissionGate>
  </div>
</template>

<style scoped>
.adm-search-inline { position: relative; display: flex; align-items: center; min-width: 220px; max-width: 320px; flex: 1; }
.adm-search-inline svg { position: absolute; left: 10px; color: var(--adm-ink-faint); pointer-events: none; }
.adm-search-inline .adm-input { padding-left: 30px; }
.adm-muted { font-size: 13px; color: var(--adm-ink-soft); }

.adm-media-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
  padding: 16px;
}

.adm-media-card {
  display: flex; flex-direction: column;
  border: 1px solid var(--adm-border); border-radius: var(--adm-radius);
  background: var(--adm-surface-subtle); overflow: hidden;
}

.adm-media-thumb {
  display: grid; place-items: center; aspect-ratio: 16 / 10;
  background: var(--adm-surface); border-bottom: 1px solid var(--adm-border); overflow: hidden;
}
.adm-media-thumb img { width: 100%; height: 100%; object-fit: cover; }
.adm-media-doc { display: flex; flex-direction: column; align-items: center; gap: 4px; color: var(--adm-ink-soft); font-size: 12px; }

.adm-media-body { display: flex; flex-direction: column; gap: 5px; padding: 10px 12px; flex: 1; }
.adm-media-name { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.adm-media-meta { font-size: 11.5px; color: var(--adm-ink-faint); }
.adm-used-in { display: flex; flex-direction: column; gap: 3px; margin-top: 2px; }
.adm-used-link { font-size: 11.5px; color: var(--erp-accent-2); text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.adm-used-link:hover { text-decoration: underline; }

.adm-media-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
  padding: 8px 12px; border-top: 1px solid var(--adm-border); background: var(--adm-surface);
}
</style>
