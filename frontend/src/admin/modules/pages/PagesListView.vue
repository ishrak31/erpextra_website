<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Copy, ExternalLink, Plus, RefreshCw, Search, Trash2 } from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'
import { useAdminSession } from '@/admin/composables/useAdminSession'
import { useAdminToast } from '@/admin/composables/useAdminToast'
import AdminDataTable from '@/admin/components/AdminDataTable.vue'
import AdminDialog from '@/admin/components/AdminDialog.vue'
import AdminConfirmDialog from '@/admin/components/AdminConfirmDialog.vue'
import AdminField from '@/admin/components/AdminField.vue'
import AdminEmptyState from '@/admin/components/AdminEmptyState.vue'
import PermissionGate from '@/admin/components/PermissionGate.vue'
import { slugifyRoute } from './blockSchema'

const router = useRouter()
const { can } = useAdminSession()
const toast = useAdminToast()

const rows = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 25
const loading = ref(true)
const error = ref('')
const search = ref('')
const publishedFilter = ref('')
const sortKey = ref('modified')
const sortDir = ref('desc')

// Create modal
const createOpen = ref(false)
const creating = ref(false)
const createForm = reactive({ title: '', route: '', published: false })
const createErrors = ref({})

// Duplicate modal
const dupSource = ref(null)
const dupForm = reactive({ title: '', route: '' })
const dupErrors = ref({})
const duplicating = ref(false)

// Delete modal
const deleteTarget = ref(null)
const deleting = ref(false)

const columns = [
  { key: 'title', label: 'Page', sortable: true },
  { key: 'route', label: 'URL Route', sortable: true, mono: true },
  { key: 'blocks_count', label: 'Blocks', align: 'right', mono: true, width: '85px' },
  { key: 'published', label: 'Status', sortable: true, width: '110px' },
  { key: 'has_seo', label: 'SEO', width: '90px' },
  { key: 'modified', label: 'Updated', sortable: true, mono: true, width: '140px' },
  { key: 'actions', label: '', align: 'right', width: '120px' },
]

function formatDate(raw) {
  if (!raw) return '—'
  const d = new Date(raw.replace(' ', 'T'))
  if (Number.isNaN(d.getTime())) return raw
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

async function fetchPages() {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.listPages({
      filters: publishedFilter.value === '' ? {} : { published: publishedFilter.value },
      search: search.value,
      order_by: `${sortKey.value} ${sortDir.value}`,
      page: page.value,
      page_size: pageSize,
    })
    rows.value = res.rows || []
    total.value = res.total || 0
  } catch (err) {
    error.value = err.message || 'Could not load pages.'
  } finally {
    loading.value = false
  }
}

async function submitCreate() {
  creating.value = true
  createErrors.value = {}
  try {
    const created = await adminApi.createPage({ ...createForm })
    toast.success('Page created', created.title)
    createOpen.value = false
    router.push(`/admin/pages/${created.name}`)
  } catch (err) {
    createErrors.value = err.fieldErrors || {}
    toast.error('Could not create page', err.message)
  } finally {
    creating.value = false
  }
}

function openDuplicate(row) {
  dupSource.value = row
  dupForm.title = `${row.title} (Copy)`
  dupForm.route = slugifyRoute(`${row.route}-copy`)
  dupErrors.value = {}
}

async function submitDuplicate() {
  if (!dupSource.value) return
  duplicating.value = true
  dupErrors.value = {}
  try {
    const cloned = await adminApi.duplicatePage(dupSource.value.name, dupForm.title, dupForm.route)
    toast.success('Page duplicated', cloned.title)
    dupSource.value = null
    router.push(`/admin/pages/${cloned.name}`)
  } catch (err) {
    dupErrors.value = err.fieldErrors || {}
    toast.error('Duplicate failed', err.message)
  } finally {
    duplicating.value = false
  }
}

async function confirmDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await adminApi.deletePage(deleteTarget.value.name)
    toast.success('Page deleted', deleteTarget.value.title)
    deleteTarget.value = null
    await fetchPages()
  } catch (err) {
    toast.error('Delete failed', err.message)
  } finally {
    deleting.value = false
  }
}

watch(publishedFilter, () => {
  page.value = 1
  fetchPages()
})

onMounted(fetchPages)
</script>

<template>
  <div class="adm-page">
    <PermissionGate module="pages" action="read" fallback>
      <header class="adm-page-header">
        <div>
          <h1 class="adm-page-title">Pages &amp; Blocks</h1>
          <p class="adm-page-subtitle">Create, edit, preview, and publish Vue SPA pages assembled from Page Builder blocks.</p>
        </div>
        <div class="adm-actions">
          <button type="button" class="adm-btn" @click="fetchPages">
            <RefreshCw :size="14" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            v-if="can('pages', 'create')"
            type="button"
            class="adm-btn adm-btn--primary"
            @click="createForm.title = ''; createForm.route = ''; createForm.published = false; createErrors = {}; createOpen = true"
          >
            <Plus :size="14" aria-hidden="true" />
            <span>New Page</span>
          </button>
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
                placeholder="Search page title or route…"
                @keyup.enter="page = 1; fetchPages()"
              />
            </div>
            <select v-model="publishedFilter" class="adm-select" style="width: auto" aria-label="Filter by publish status">
              <option value="">All status</option>
              <option value="1">Published</option>
              <option value="0">Draft</option>
            </select>
          </div>
        </div>

        <AdminEmptyState v-if="error" tone="error" title="Could not load pages" :description="error">
          <template #actions>
            <button type="button" class="adm-btn adm-btn--primary" @click="fetchPages">Retry</button>
          </template>
        </AdminEmptyState>

        <AdminDataTable
          v-else
          caption="Website CMS pages"
          :columns="columns"
          :rows="rows"
          :loading="loading"
          :sort-key="sortKey"
          :sort-dir="sortDir"
          :page="page"
          :page-size="pageSize"
          :total="total"
          clickable-rows
          @sort="({ key, dir }) => { sortKey = key; sortDir = dir; fetchPages() }"
          @row-click="(row) => router.push(`/admin/pages/${row.name}`)"
          @page-change="(p) => { page = p; fetchPages() }"
        >
          <template #cell-title="{ row }">
            <div class="adm-pg-title">
              <strong>{{ row.title }}</strong>
              <span v-if="row.is_home" class="adm-badge adm-badge--accent">Home</span>
            </div>
          </template>
          <template #cell-route="{ row }">
            /{{ row.is_home ? '' : row.route }}
          </template>
          <template #cell-published="{ value }">
            <span class="adm-badge" :class="value ? 'adm-badge--success' : 'adm-badge--warning'">
              {{ value ? 'Published' : 'Draft' }}
            </span>
          </template>
          <template #cell-has_seo="{ value }">
            <span class="adm-badge" :class="value ? 'adm-badge--success' : ''">
              {{ value ? 'Ready' : 'Missing' }}
            </span>
          </template>
          <template #cell-modified="{ value }">
            {{ formatDate(value) }}
          </template>
          <template #cell-actions="{ row }">
            <div class="adm-actions" style="justify-content: flex-end" @click.stop>
              <a
                v-if="row.published"
                :href="row.is_home ? '/' : `/${row.route}`"
                target="_blank"
                rel="noopener"
                class="adm-btn adm-btn--sm adm-btn--ghost"
                title="View live page"
              >
                <ExternalLink :size="13" aria-hidden="true" />
              </a>
              <button
                v-if="can('pages', 'create')"
                type="button"
                class="adm-btn adm-btn--sm adm-btn--ghost"
                title="Duplicate page"
                @click="openDuplicate(row)"
              >
                <Copy :size="13" aria-hidden="true" />
              </button>
              <button
                v-if="can('pages', 'delete') && !row.is_home"
                type="button"
                class="adm-btn adm-btn--sm adm-btn--danger-ghost"
                title="Delete page"
                @click="deleteTarget = row"
              >
                <Trash2 :size="13" aria-hidden="true" />
              </button>
            </div>
          </template>
        </AdminDataTable>
      </div>

      <!-- Create Page Dialog -->
      <AdminDialog :open="createOpen" title="Create New Page" description="New pages automatically resolve in the SPA once published." @close="createOpen = false">
        <form id="create-page-form" class="adm-form-stack" @submit.prevent="submitCreate">
          <AdminField label="Page Title" required :error="createErrors.title">
            <template #default="{ inputId }">
              <input
                :id="inputId"
                v-model="createForm.title"
                required
                class="adm-input"
                placeholder="e.g. Security & Compliance"
                @input="createForm.route = slugifyRoute(createForm.title)"
              />
            </template>
          </AdminField>
          <AdminField label="URL Route" hint="Lowercase path without leading slash (e.g. security-compliance)" required :error="createErrors.route">
            <template #default="{ inputId }">
              <input :id="inputId" v-model="createForm.route" required class="adm-input adm-mono" placeholder="security-compliance" />
            </template>
          </AdminField>
          <label class="adm-check-row">
            <input v-model="createForm.published" type="checkbox" />
            <span>Publish immediately</span>
          </label>
        </form>
        <template #footer>
          <button type="button" class="adm-btn" @click="createOpen = false">Cancel</button>
          <button type="submit" form="create-page-form" class="adm-btn adm-btn--primary" :disabled="creating">
            {{ creating ? 'Creating…' : 'Create & Open Editor' }}
          </button>
        </template>
      </AdminDialog>

      <!-- Duplicate Dialog -->
      <AdminDialog :open="Boolean(dupSource)" title="Duplicate Page" :description="`Clone all blocks from '${dupSource?.title || ''}' as a draft.`" @close="dupSource = null">
        <form id="dup-page-form" class="adm-form-stack" @submit.prevent="submitDuplicate">
          <AdminField label="New Page Title" required :error="dupErrors.title">
            <template #default="{ inputId }"><input :id="inputId" v-model="dupForm.title" required class="adm-input" /></template>
          </AdminField>
          <AdminField label="New Route" required :error="dupErrors.route">
            <template #default="{ inputId }"><input :id="inputId" v-model="dupForm.route" required class="adm-input adm-mono" /></template>
          </AdminField>
        </form>
        <template #footer>
          <button type="button" class="adm-btn" @click="dupSource = null">Cancel</button>
          <button type="submit" form="dup-page-form" class="adm-btn adm-btn--primary" :disabled="duplicating">
            {{ duplicating ? 'Cloning…' : 'Duplicate' }}
          </button>
        </template>
      </AdminDialog>

      <AdminConfirmDialog
        :open="Boolean(deleteTarget)"
        title="Delete page?"
        :message="`Permanently delete '${deleteTarget?.title}' (/${deleteTarget?.route}) and all its blocks?`"
        confirm-label="Delete Page"
        destructive
        :busy="deleting"
        @confirm="confirmDelete"
        @cancel="deleteTarget = null"
      />
    </PermissionGate>
  </div>
</template>

<style scoped>
.adm-search-inline {
  position: relative; display: flex; align-items: center; min-width: 220px; max-width: 320px; flex: 1;
}
.adm-search-inline svg { position: absolute; left: 10px; color: var(--adm-ink-faint); pointer-events: none; }
.adm-search-inline .adm-input { padding-left: 30px; }
.adm-pg-title { display: inline-flex; align-items: center; gap: 8px; }
.adm-form-stack { display: flex; flex-direction: column; gap: 12px; }
.adm-check-row { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; font-size: 13.5px; }
</style>
