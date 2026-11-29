<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ExternalLink, Plus, RefreshCw, Search, Trash2 } from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'
import { useAdminSession } from '@/admin/composables/useAdminSession'
import { useAdminToast } from '@/admin/composables/useAdminToast'
import AdminDataTable from '@/admin/components/AdminDataTable.vue'
import AdminDialog from '@/admin/components/AdminDialog.vue'
import AdminConfirmDialog from '@/admin/components/AdminConfirmDialog.vue'
import AdminField from '@/admin/components/AdminField.vue'
import AdminEmptyState from '@/admin/components/AdminEmptyState.vue'
import PermissionGate from '@/admin/components/PermissionGate.vue'

const router = useRouter()
const { can } = useAdminSession()
const toast = useAdminToast()

const activeTab = ref('industries') // 'industries' | 'groups' | 'matrix'

// Industries list
const rows = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 50
const loading = ref(true)
const error = ref('')
const search = ref('')
const sortKey = ref('sort_order')
const sortDir = ref('asc')
const filters = reactive({ industry_group: '', coverage: '', published: '' })

// Groups list
const groups = ref([])
const tones = ref(['forest', 'teal', 'ocean', 'plum', 'clay', 'amber', 'slate', 'olive'])
const groupDialogOpen = ref(false)
const savingGroup = ref(false)
const groupForm = reactive({ name: null, title: '', slug: '', sort_order: 0, tone: 'forest', description: '', modified: '' })
const groupErrors = ref({})
const deleteGroupTarget = ref(null)
const deletingGroup = ref(false)

// New industry modal
const newIndustryOpen = ref(false)
const creatingIndustry = ref(false)
const newIndForm = reactive({ title: '', slug: '', industry_group: '', coverage: 'Directory', published: false })
const newIndErrors = ref({})

// Matrix preview
const matrix = ref(null)
const loadingMatrix = ref(false)

const industryColumns = [
  { key: 'title', label: 'Industry', sortable: true },
  { key: 'industry_group_title', label: 'Group', width: '180px' },
  { key: 'coverage', label: 'Coverage', sortable: true, width: '120px' },
  { key: 'published', label: 'Status', width: '105px' },
  { key: 'sort_order', label: 'Order', sortable: true, align: 'right', mono: true, width: '76px' },
  { key: 'actions', label: '', align: 'right', width: '76px' },
]

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

async function fetchGroups() {
  try {
    const res = await adminApi.listGroups()
    groups.value = res.rows || []
    if (res.tones?.length) tones.value = res.tones
  } catch (err) {
    toast.error('Failed to load industry groups', err.message)
  }
}

async function fetchIndustries() {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.listIndustries({
      filters: { ...filters },
      search: search.value,
      order_by: `${sortKey.value} ${sortDir.value}`,
      page: page.value,
      page_size: pageSize,
    })
    rows.value = res.rows || []
    total.value = res.total || 0
  } catch (err) {
    error.value = err.message || 'Could not load industries.'
  } finally {
    loading.value = false
  }
}

async function fetchMatrix() {
  loadingMatrix.value = true
  try {
    matrix.value = await adminApi.getCoverageMatrix()
  } catch (err) {
    toast.error('Failed to load coverage matrix', err.message)
  } finally {
    loadingMatrix.value = false
  }
}

function openCreateIndustry() {
  newIndForm.title = ''
  newIndForm.slug = ''
  newIndForm.industry_group = groups.value[0]?.name || ''
  newIndForm.coverage = 'Directory'
  newIndForm.published = false
  newIndErrors.value = {}
  newIndustryOpen.value = true
}

async function submitNewIndustry() {
  creatingIndustry.value = true
  newIndErrors.value = {}
  try {
    const created = await adminApi.saveIndustry(null, { ...newIndForm })
    toast.success('Industry created', created.title)
    newIndustryOpen.value = false
    router.push(`/admin/catalog/industries/${created.name}`)
  } catch (err) {
    newIndErrors.value = err.fieldErrors || {}
    toast.error('Could not create industry', err.message)
  } finally {
    creatingIndustry.value = false
  }
}

function openGroupEditor(group = null) {
  groupErrors.value = {}
  if (group) {
    groupForm.name = group.name
    groupForm.title = group.title
    groupForm.slug = group.slug
    groupForm.sort_order = group.sort_order
    groupForm.tone = group.tone
    groupForm.description = group.description
    groupForm.modified = group.modified
  } else {
    groupForm.name = null
    groupForm.title = ''
    groupForm.slug = ''
    groupForm.sort_order = (groups.value.length + 1) * 10
    groupForm.tone = 'forest'
    groupForm.description = ''
    groupForm.modified = ''
  }
  groupDialogOpen.value = true
}

async function submitGroup() {
  savingGroup.value = true
  groupErrors.value = {}
  try {
    await adminApi.saveGroup(
      groupForm.name,
      {
        title: groupForm.title,
        slug: groupForm.slug,
        sort_order: groupForm.sort_order,
        tone: groupForm.tone,
        description: groupForm.description,
      },
      groupForm.modified || null
    )
    toast.success(groupForm.name ? 'Group updated' : 'Group created', groupForm.title)
    groupDialogOpen.value = false
    await fetchGroups()
    await fetchIndustries()
  } catch (err) {
    groupErrors.value = err.fieldErrors || {}
    toast.error('Could not save group', err.message)
  } finally {
    savingGroup.value = false
  }
}

async function confirmDeleteGroup() {
  if (!deleteGroupTarget.value) return
  deletingGroup.value = true
  try {
    await adminApi.deleteGroup(deleteGroupTarget.value.name)
    toast.success('Group deleted', deleteGroupTarget.value.title)
    deleteGroupTarget.value = null
    await fetchGroups()
  } catch (err) {
    toast.error('Cannot delete group', err.message)
  } finally {
    deletingGroup.value = false
  }
}

function coverageClass(cov) {
  if (cov === 'Flagship') return 'adm-badge--accent'
  if (cov === 'Configured') return 'adm-badge--success'
  return ''
}

watch(() => [filters.industry_group, filters.coverage, filters.published], () => {
  page.value = 1
  fetchIndustries()
})

watch(activeTab, (tab) => {
  if (tab === 'matrix' && !matrix.value) fetchMatrix()
})

onMounted(async () => {
  await Promise.all([fetchGroups(), fetchIndustries()])
})
</script>

<template>
  <div class="adm-page">
    <PermissionGate module="catalog" action="read" fallback>
      <header class="adm-page-header">
        <div>
          <h1 class="adm-page-title">Industries Catalog</h1>
          <p class="adm-page-subtitle">Manage sector pages, taxonomy groups, and module coverage across the site.</p>
        </div>
        <div class="adm-actions">
          <button
            v-if="activeTab === 'groups' && can('catalog', 'create')"
            type="button"
            class="adm-btn adm-btn--primary"
            @click="openGroupEditor(null)"
          >
            <Plus :size="14" aria-hidden="true" />
            <span>New Group</span>
          </button>
          <button
            v-else-if="can('catalog', 'create')"
            type="button"
            class="adm-btn adm-btn--primary"
            @click="openCreateIndustry"
          >
            <Plus :size="14" aria-hidden="true" />
            <span>New Industry</span>
          </button>
        </div>
      </header>

      <div class="adm-panel">
        <div class="adm-tabs" role="tablist">
          <button type="button" role="tab" class="adm-tab" :aria-selected="activeTab === 'industries'" @click="activeTab = 'industries'">
            Industries <span class="adm-badge adm-num">{{ total }}</span>
          </button>
          <button type="button" role="tab" class="adm-tab" :aria-selected="activeTab === 'groups'" @click="activeTab = 'groups'">
            Industry Groups <span class="adm-badge adm-num">{{ groups.length }}</span>
          </button>
          <button type="button" role="tab" class="adm-tab" :aria-selected="activeTab === 'matrix'" @click="activeTab = 'matrix'">
            Coverage Matrix
          </button>
        </div>

        <!-- Industries tab -->
        <template v-if="activeTab === 'industries'">
          <div class="adm-toolbar">
            <div class="adm-toolbar-group" style="flex: 1">
              <div class="adm-search-inline">
                <Search :size="14" aria-hidden="true" />
                <input
                  v-model="search"
                  type="search"
                  class="adm-input"
                  placeholder="Search industry, slug, synonyms…"
                  @keyup.enter="page = 1; fetchIndustries()"
                />
              </div>
              <select v-model="filters.industry_group" class="adm-select adm-sel" aria-label="Filter by group">
                <option value="">All groups</option>
                <option v-for="g in groups" :key="g.name" :value="g.name">{{ g.title }}</option>
              </select>
              <select v-model="filters.coverage" class="adm-select adm-sel" aria-label="Filter by coverage">
                <option value="">All coverage</option>
                <option value="Flagship">Flagship</option>
                <option value="Configured">Configured</option>
                <option value="Directory">Directory</option>
              </select>
              <select v-model="filters.published" class="adm-select adm-sel" aria-label="Filter by published state">
                <option value="">All status</option>
                <option value="1">Published</option>
                <option value="0">Draft</option>
              </select>
            </div>
            <button type="button" class="adm-btn adm-btn--sm" @click="fetchIndustries">
              <RefreshCw :size="13" aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          <AdminEmptyState v-if="error" tone="error" title="Could not load industries" :description="error">
            <template #actions>
              <button type="button" class="adm-btn adm-btn--primary" @click="fetchIndustries">Retry</button>
            </template>
          </AdminEmptyState>

          <AdminDataTable
            v-else
            caption="Industries list"
            :columns="industryColumns"
            :rows="rows"
            :loading="loading"
            :sort-key="sortKey"
            :sort-dir="sortDir"
            :page="page"
            :page-size="pageSize"
            :total="total"
            clickable-rows
            @sort="({ key, dir }) => { sortKey = key; sortDir = dir; fetchIndustries() }"
            @row-click="(row) => router.push(`/admin/catalog/industries/${row.name}`)"
            @page-change="(p) => { page = p; fetchIndustries() }"
          >
            <template #cell-title="{ row }">
              <div class="adm-ind-cell">
                <strong>{{ row.title }}</strong>
                <span class="adm-mono adm-ind-slug">/industries/{{ row.slug }}</span>
              </div>
            </template>
            <template #cell-coverage="{ value }">
              <span class="adm-badge" :class="coverageClass(value)">{{ value }}</span>
            </template>
            <template #cell-published="{ value }">
              <span class="adm-badge" :class="value ? 'adm-badge--success' : 'adm-badge--warning'">
                {{ value ? 'Published' : 'Draft' }}
              </span>
            </template>
            <template #cell-actions="{ row }">
              <a
                v-if="row.published"
                :href="`/industries/${row.slug}`"
                target="_blank"
                rel="noopener"
                class="adm-btn adm-btn--sm adm-btn--ghost"
                title="View live page"
                @click.stop
              >
                <ExternalLink :size="13" aria-hidden="true" />
              </a>
            </template>
          </AdminDataTable>
        </template>

        <!-- Groups tab -->
        <template v-else-if="activeTab === 'groups'">
          <div class="adm-groups-grid">
            <article v-for="g in groups" :key="g.name" class="adm-group-card">
              <div class="adm-group-head">
                <div class="adm-group-title">
                  <span class="adm-tone-dot" :style="{ background: `var(--ind-tone-${g.tone || 'forest'})` }" aria-hidden="true" />
                  <strong>{{ g.title }}</strong>
                </div>
                <span class="adm-badge adm-num">{{ g.industries_count }} industries</span>
              </div>
              <p class="adm-group-desc">{{ g.description || 'No description.' }}</p>
              <div class="adm-group-foot">
                <span class="adm-mono adm-ind-slug">{{ g.slug }} · order {{ g.sort_order }}</span>
                <div class="adm-actions">
                  <button v-if="can('catalog', 'write')" type="button" class="adm-btn adm-btn--sm" @click="openGroupEditor(g)">
                    Edit
                  </button>
                  <button
                    v-if="can('catalog', 'delete')"
                    type="button"
                    class="adm-btn adm-btn--sm adm-btn--danger-ghost"
                    :disabled="g.industries_count > 0"
                    :title="g.industries_count > 0 ? 'Reassign industries before deleting' : 'Delete group'"
                    @click="deleteGroupTarget = g"
                  >
                    <Trash2 :size="13" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          </div>
        </template>

        <!-- Coverage Matrix tab -->
        <template v-else>
          <div class="adm-panel-body">
            <p v-if="loadingMatrix" class="adm-muted">Loading matrix…</p>
            <div v-else-if="matrix" class="adm-matrix-wrap" tabindex="0" role="region" aria-label="Industry by Module coverage matrix">
              <table class="adm-matrix">
                <thead>
                  <tr>
                    <th scope="col" class="adm-matrix-sticky">Industry</th>
                    <th v-for="mod in matrix.modules" :key="mod.module" scope="col">{{ mod.module_name }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="r in matrix.rows" :key="r.slug">
                    <th scope="row" class="adm-matrix-sticky">
                      <button type="button" class="adm-link-btn" @click="router.push(`/admin/catalog/industries/${r.slug}`)">
                        {{ r.title }}
                      </button>
                    </th>
                    <td v-for="mod in matrix.modules" :key="mod.module" class="adm-matrix-cell">
                      <span
                        v-if="r.cells[mod.module]"
                        class="adm-badge"
                        :class="r.cells[mod.module] === 'Core' ? 'adm-badge--accent' : r.cells[mod.module] === 'Recommended' ? 'adm-badge--success' : ''"
                      >
                        {{ r.cells[mod.module][0] }}
                      </span>
                      <span v-else class="adm-matrix-empty">·</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </template>
      </div>

      <!-- Create Industry Modal -->
      <AdminDialog :open="newIndustryOpen" title="New Industry" description="Create a draft industry record, then fill in challenges, modules, and value chain." @close="newIndustryOpen = false">
        <form id="new-ind-form" class="adm-form-stack" @submit.prevent="submitNewIndustry">
          <AdminField label="Industry Title" required :error="newIndErrors.title">
            <template #default="{ inputId }">
              <input
                :id="inputId"
                v-model="newIndForm.title"
                required
                class="adm-input"
                placeholder="e.g. Cold Chain Logistics"
                @input="newIndForm.slug = slugify(newIndForm.title)"
              />
            </template>
          </AdminField>
          <AdminField label="URL Slug" hint="Lowercase letters, numbers, and hyphens (/industries/<slug>)" required :error="newIndErrors.slug">
            <template #default="{ inputId }">
              <input :id="inputId" v-model="newIndForm.slug" required class="adm-input adm-mono" placeholder="cold-chain-logistics" />
            </template>
          </AdminField>
          <AdminField label="Industry Group" required :error="newIndErrors.industry_group">
            <template #default="{ inputId }">
              <select :id="inputId" v-model="newIndForm.industry_group" required class="adm-select">
                <option v-for="g in groups" :key="g.name" :value="g.name">{{ g.title }}</option>
              </select>
            </template>
          </AdminField>
          <AdminField label="Coverage Level">
            <template #default="{ inputId }">
              <select :id="inputId" v-model="newIndForm.coverage" class="adm-select">
                <option value="Directory">Directory (listing only)</option>
                <option value="Configured">Configured (tagline + summary + modules)</option>
                <option value="Flagship">Flagship (full blueprint + value chain + challenges)</option>
              </select>
            </template>
          </AdminField>
        </form>
        <template #footer>
          <button type="button" class="adm-btn" @click="newIndustryOpen = false">Cancel</button>
          <button type="submit" form="new-ind-form" class="adm-btn adm-btn--primary" :disabled="creatingIndustry">
            {{ creatingIndustry ? 'Creating…' : 'Create & Edit' }}
          </button>
        </template>
      </AdminDialog>

      <!-- Group Editor Modal -->
      <AdminDialog :open="groupDialogOpen" :title="groupForm.name ? 'Edit Industry Group' : 'New Industry Group'" @close="groupDialogOpen = false">
        <form id="group-form" class="adm-form-stack" @submit.prevent="submitGroup">
          <AdminField label="Group Title" required :error="groupErrors.title">
            <template #default="{ inputId }">
              <input
                :id="inputId"
                v-model="groupForm.title"
                required
                class="adm-input"
                @input="!groupForm.name && (groupForm.slug = slugify(groupForm.title))"
              />
            </template>
          </AdminField>
          <AdminField label="Slug" required :error="groupErrors.slug" :hint="groupForm.name ? 'Slug is fixed after creation.' : 'URL-safe identifier'">
            <template #default="{ inputId }">
              <input :id="inputId" v-model="groupForm.slug" :disabled="Boolean(groupForm.name)" required class="adm-input adm-mono" />
            </template>
          </AdminField>
          <div class="adm-grid-2">
            <AdminField label="Sort Order">
              <template #default="{ inputId }">
                <input :id="inputId" v-model.number="groupForm.sort_order" type="number" class="adm-input adm-num" />
              </template>
            </AdminField>
            <AdminField label="Accent Tone">
              <template #default="{ inputId }">
                <select :id="inputId" v-model="groupForm.tone" class="adm-select">
                  <option v-for="t in tones" :key="t" :value="t">{{ t }}</option>
                </select>
              </template>
            </AdminField>
          </div>
          <AdminField label="Description">
            <template #default="{ inputId }">
              <textarea :id="inputId" v-model="groupForm.description" rows="3" class="adm-textarea" />
            </template>
          </AdminField>
        </form>
        <template #footer>
          <button type="button" class="adm-btn" @click="groupDialogOpen = false">Cancel</button>
          <button type="submit" form="group-form" class="adm-btn adm-btn--primary" :disabled="savingGroup">
            {{ savingGroup ? 'Saving…' : 'Save Group' }}
          </button>
        </template>
      </AdminDialog>

      <AdminConfirmDialog
        :open="Boolean(deleteGroupTarget)"
        title="Delete industry group?"
        :message="`Delete '${deleteGroupTarget?.title}'?`"
        confirm-label="Delete"
        destructive
        :busy="deletingGroup"
        @confirm="confirmDeleteGroup"
        @cancel="deleteGroupTarget = null"
      />
    </PermissionGate>
  </div>
</template>

<style scoped>
.adm-search-inline {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 220px;
  max-width: 300px;
  flex: 1;
}
.adm-search-inline svg {
  position: absolute;
  left: 10px;
  color: var(--adm-ink-faint);
  pointer-events: none;
}
.adm-search-inline .adm-input { padding-left: 30px; }
.adm-sel { width: auto; min-width: 130px; }

.adm-ind-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.adm-ind-slug {
  font-size: 11.5px;
  color: var(--adm-ink-faint);
}

.adm-groups-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(290px, 100%), 1fr));
  gap: 12px;
  padding: 16px;
}

.adm-group-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  border: 1px solid var(--adm-border);
  border-radius: var(--adm-radius);
  background: var(--adm-surface-subtle);
}

.adm-group-head,
.adm-group-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.adm-group-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.adm-tone-dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  flex-shrink: 0;
}

.adm-group-desc {
  margin: 0;
  font-size: 12.5px;
  color: var(--adm-ink-soft);
  flex: 1;
}

.adm-matrix-wrap {
  overflow: auto;
  max-height: 68vh;
  border: 1px solid var(--adm-border);
  border-radius: var(--adm-radius);
}

.adm-matrix {
  border-collapse: separate;
  border-spacing: 0;
  width: 100%;
  font-size: 12.5px;
}

.adm-matrix th,
.adm-matrix td {
  padding: 7px 10px;
  border-bottom: 1px solid var(--adm-border);
  border-right: 1px solid var(--adm-border);
  white-space: nowrap;
}

.adm-matrix thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  background: var(--adm-surface-subtle);
  font-weight: 600;
}

.adm-matrix-sticky {
  position: sticky;
  left: 0;
  z-index: 1;
  background: var(--adm-surface);
  text-align: left;
  font-weight: 500;
}

.adm-matrix thead .adm-matrix-sticky {
  z-index: 3;
  background: var(--adm-surface-subtle);
}

.adm-matrix-cell { text-align: center; }
.adm-matrix-empty { color: var(--adm-ink-faint); }

.adm-link-btn {
  border: 0;
  background: transparent;
  padding: 0;
  color: var(--adm-ink);
  font: inherit;
  cursor: pointer;
}
.adm-link-btn:hover { color: var(--erp-accent-2); text-decoration: underline; }

.adm-form-stack { display: flex; flex-direction: column; gap: 12px; }
.adm-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.adm-muted { margin: 0; color: var(--adm-ink-soft); font-size: 13px; }
</style>
