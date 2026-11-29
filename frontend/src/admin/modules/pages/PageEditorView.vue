<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  Plus,
  Save,
  Trash2,
} from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'
import { useAdminSession } from '@/admin/composables/useAdminSession'
import { useAdminToast } from '@/admin/composables/useAdminToast'
import { useUnsavedGuard } from '@/admin/composables/useUnsavedGuard'
import AdminDialog from '@/admin/components/AdminDialog.vue'
import AdminField from '@/admin/components/AdminField.vue'
import AdminEmptyState from '@/admin/components/AdminEmptyState.vue'
import MediaPickerModal from '@/admin/components/MediaPickerModal.vue'
import BlockFormEditor from './BlockFormEditor.vue'
import { buildDefaultBlockValues } from './blockSchema'

const route = useRoute()
const router = useRouter()
const { can } = useAdminSession()
const toast = useAdminToast()

const loading = ref(true)
const saving = ref(false)
const error = ref('')
const conflictError = ref('')
const fieldErrors = ref({})

const pageDoc = ref(null)
const savedSnapshot = ref('')
const templates = ref([])
const expandedBlocks = ref(new Set([0]))

// Add block picker
const addBlockOpen = ref(false)
const templateFilter = ref('')

// Drag-and-drop state
const dragIndex = ref(null)

// Meta image picker
const metaMediaOpen = ref(false)

// Live preview modal
const previewUrl = ref('')
const previewOpen = ref(false)
const previewLoading = ref(false)

const isDirty = computed(() => pageDoc.value && JSON.stringify(pageDoc.value) !== savedSnapshot.value)
useUnsavedGuard(isDirty)

const templateMap = computed(() => {
  const map = new Map()
  for (const t of templates.value) map.set(t.name, t)
  return map
})

const filteredTemplates = computed(() => {
  const q = templateFilter.value.trim().toLowerCase()
  if (!q) return templates.value
  return templates.value.filter((t) => t.name.toLowerCase().includes(q) || (t.module || '').toLowerCase().includes(q))
})

async function load() {
  loading.value = true
  error.value = ''
  conflictError.value = ''
  try {
    const [doc, tplRes] = await Promise.all([
      adminApi.getPage(String(route.params.name)),
      adminApi.listWebTemplates(),
    ])
    pageDoc.value = doc
    savedSnapshot.value = JSON.stringify(doc)
    templates.value = tplRes.templates || []
    expandedBlocks.value = new Set(doc.blocks.length ? [0] : [])
  } catch (err) {
    error.value = err.message || 'Could not load page.'
  } finally {
    loading.value = false
  }
}

async function save() {
  if (!pageDoc.value) return
  saving.value = true
  fieldErrors.value = {}
  conflictError.value = ''
  try {
    const updated = await adminApi.savePage(pageDoc.value.name, pageDoc.value, pageDoc.value.modified)
    pageDoc.value = updated
    savedSnapshot.value = JSON.stringify(updated)
    toast.success('Page saved', updated.published ? `Live at /${updated.is_home ? '' : updated.route}` : 'Saved as draft.')
    return true
  } catch (err) {
    if (err.code === 'conflict') {
      conflictError.value = err.message
    } else {
      fieldErrors.value = err.fieldErrors || {}
      toast.error('Save failed', err.message)
    }
    return false
  } finally {
    saving.value = false
  }
}

async function openPreview() {
  if (isDirty.value && can('pages', 'write')) {
    const ok = await save()
    if (!ok) return
  }
  previewLoading.value = true
  try {
    const res = await adminApi.createPreviewToken(pageDoc.value.name)
    previewUrl.value = res.preview_url
    previewOpen.value = true
  } catch (err) {
    toast.error('Could not generate preview link', err.message)
  } finally {
    previewLoading.value = false
  }
}

function toggleExpand(idx) {
  const next = new Set(expandedBlocks.value)
  if (next.has(idx)) next.delete(idx)
  else next.add(idx)
  expandedBlocks.value = next
}

function addBlock(template) {
  const newIdx = pageDoc.value.blocks.length
  pageDoc.value.blocks.push({
    idx: newIdx + 1,
    web_template: template.name,
    values: buildDefaultBlockValues(template),
    css_class: '',
    section_id: '',
    add_container: false,
    add_top_padding: false,
    add_bottom_padding: false,
    add_border_at_top: false,
    add_border_at_bottom: false,
    add_shade: false,
    hide_block: false,
    add_background_image: false,
    background_image: '',
  })
  expandedBlocks.value = new Set([...expandedBlocks.value, newIdx])
  addBlockOpen.value = false
}

function duplicateBlock(idx) {
  const clone = JSON.parse(JSON.stringify(pageDoc.value.blocks[idx]))
  delete clone.name
  pageDoc.value.blocks.splice(idx + 1, 0, clone)
  expandedBlocks.value = new Set([...expandedBlocks.value, idx + 1])
}

function removeBlock(idx) {
  pageDoc.value.blocks.splice(idx, 1)
}

function moveBlock(idx, delta) {
  const next = idx + delta
  if (next < 0 || next >= pageDoc.value.blocks.length) return
  const [item] = pageDoc.value.blocks.splice(idx, 1)
  pageDoc.value.blocks.splice(next, 0, item)
}

function onDragStart(idx) {
  dragIndex.value = idx
}

function onDrop(targetIdx) {
  if (dragIndex.value === null || dragIndex.value === targetIdx) {
    dragIndex.value = null
    return
  }
  const [moved] = pageDoc.value.blocks.splice(dragIndex.value, 1)
  pageDoc.value.blocks.splice(targetIdx, 0, moved)
  dragIndex.value = null
}

function blockPreviewText(block) {
  const v = block.values || {}
  return v.title || v.section_title || v.main_title || v.section_tag || v.headline || ''
}

onMounted(load)
</script>

<template>
  <div class="adm-page">
    <div v-if="loading" class="adm-panel adm-panel-body">Loading page editor…</div>
    <div v-else-if="error" class="adm-panel">
      <AdminEmptyState tone="error" title="Could not load page" :description="error">
        <template #actions>
          <button type="button" class="adm-btn" @click="router.push('/admin/pages')">Back to pages</button>
          <button type="button" class="adm-btn adm-btn--primary" @click="load">Retry</button>
        </template>
      </AdminEmptyState>
    </div>

    <template v-else-if="pageDoc">
      <header class="adm-page-header">
        <div>
          <div class="adm-crumb">
            <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" @click="router.push('/admin/pages')">
              <ArrowLeft :size="14" aria-hidden="true" />
              <span>Pages</span>
            </button>
            <span class="adm-mono adm-slug">/{{ pageDoc.is_home ? '' : pageDoc.route }}</span>
            <span class="adm-badge" :class="pageDoc.published ? 'adm-badge--success' : 'adm-badge--warning'">
              {{ pageDoc.published ? 'Published' : 'Draft' }}
            </span>
          </div>
          <h1 class="adm-page-title">{{ pageDoc.title }}</h1>
        </div>

        <div class="adm-actions">
          <button type="button" class="adm-btn" :disabled="previewLoading" @click="openPreview">
            <Eye :size="14" aria-hidden="true" />
            <span>{{ previewLoading ? 'Opening…' : 'Preview' }}</span>
          </button>
          <a
            v-if="pageDoc.published"
            :href="pageDoc.is_home ? '/' : `/${pageDoc.route}`"
            target="_blank"
            rel="noopener"
            class="adm-btn"
          >
            <span>View Live</span>
            <ExternalLink :size="13" aria-hidden="true" />
          </a>
          <button
            v-if="can('pages', 'write')"
            type="button"
            class="adm-btn adm-btn--primary"
            :disabled="saving || !isDirty"
            @click="save"
          >
            <Save :size="14" aria-hidden="true" />
            <span>{{ saving ? 'Saving…' : isDirty ? 'Save Page' : 'Saved' }}</span>
          </button>
        </div>
      </header>

      <div v-if="conflictError" class="adm-conflict" role="alert">
        <span>{{ conflictError }}</span>
        <button type="button" class="adm-btn adm-btn--sm" @click="load">Reload latest</button>
      </div>

      <div class="adm-pe-layout">
        <!-- Main Column: Blocks -->
        <section class="adm-pe-main">
          <div class="adm-panel">
            <header class="adm-panel-header">
              <h2 class="adm-panel-title">Page Builder Blocks ({{ pageDoc.blocks.length }})</h2>
              <button
                v-if="can('pages', 'write')"
                type="button"
                class="adm-btn adm-btn--primary adm-btn--sm"
                @click="templateFilter = ''; addBlockOpen = true"
              >
                <Plus :size="13" aria-hidden="true" />
                <span>Add Block</span>
              </button>
            </header>

            <div class="adm-blocks-list">
              <AdminEmptyState
                v-if="!pageDoc.blocks.length"
                title="No blocks yet"
                description="Add a section block to start assembling this page."
              >
                <template #actions>
                  <button v-if="can('pages', 'write')" type="button" class="adm-btn adm-btn--primary" @click="addBlockOpen = true">
                    Add First Block
                  </button>
                </template>
              </AdminEmptyState>

              <article
                v-for="(block, idx) in pageDoc.blocks"
                :key="`${block.web_template}-${idx}`"
                class="adm-block-card"
                :class="{ 'is-hidden-block': block.hide_block }"
                :draggable="can('pages', 'write')"
                @dragstart="onDragStart(idx)"
                @dragover.prevent
                @drop.prevent="onDrop(idx)"
              >
                <div class="adm-block-head">
                  <button
                    type="button"
                    class="adm-block-toggle"
                    :aria-expanded="expandedBlocks.has(idx) ? 'true' : 'false'"
                    @click="toggleExpand(idx)"
                  >
                    <GripVertical v-if="can('pages', 'write')" :size="14" class="adm-grip" aria-hidden="true" />
                    <ChevronDown v-if="expandedBlocks.has(idx)" :size="15" aria-hidden="true" />
                    <ChevronRight v-else :size="15" aria-hidden="true" />
                    <span class="adm-badge adm-num">{{ idx + 1 }}</span>
                    <strong>{{ block.web_template }}</strong>
                    <span v-if="blockPreviewText(block)" class="adm-block-snippet">{{ blockPreviewText(block) }}</span>
                    <span v-if="block.hide_block" class="adm-badge adm-badge--warning">Hidden</span>
                  </button>

                  <div v-if="can('pages', 'write')" class="adm-actions">
                    <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" :disabled="idx === 0" title="Move block up" @click="moveBlock(idx, -1)">
                      <ArrowUp :size="13" />
                    </button>
                    <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" :disabled="idx === pageDoc.blocks.length - 1" title="Move block down" @click="moveBlock(idx, 1)">
                      <ArrowDown :size="13" />
                    </button>
                    <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" :title="block.hide_block ? 'Show block' : 'Hide block'" @click="block.hide_block = !block.hide_block">
                      <EyeOff v-if="block.hide_block" :size="13" />
                      <Eye v-else :size="13" />
                    </button>
                    <button type="button" class="adm-btn adm-btn--sm adm-btn--ghost" title="Duplicate block" @click="duplicateBlock(idx)">
                      <Copy :size="13" />
                    </button>
                    <button type="button" class="adm-btn adm-btn--sm adm-btn--danger-ghost" title="Remove block" @click="removeBlock(idx)">
                      <Trash2 :size="13" />
                    </button>
                  </div>
                </div>

                <div v-if="expandedBlocks.has(idx)" class="adm-block-body">
                  <BlockFormEditor
                    :block="block"
                    :template="templateMap.get(block.web_template) || null"
                    :readonly="!can('pages', 'write')"
                  />
                </div>
              </article>
            </div>
          </div>
        </section>

        <!-- Side Column: Page Settings & SEO -->
        <aside class="adm-pe-aside">
          <div class="adm-panel">
            <header class="adm-panel-header">
              <h2 class="adm-panel-title">Page Settings</h2>
            </header>
            <div class="adm-panel-body adm-form-stack">
              <AdminField label="Page Title" required :error="fieldErrors.title">
                <template #default="{ inputId }">
                  <input :id="inputId" v-model="pageDoc.title" class="adm-input" :disabled="!can('pages', 'write')" />
                </template>
              </AdminField>

              <AdminField
                label="URL Route"
                :hint="pageDoc.is_home ? 'Home page route is fixed.' : 'Lowercase path segment(s)'"
                required
                :error="fieldErrors.route"
              >
                <template #default="{ inputId }">
                  <input
                    :id="inputId"
                    v-model="pageDoc.route"
                    class="adm-input adm-mono"
                    :disabled="pageDoc.is_home || !can('pages', 'write')"
                  />
                </template>
              </AdminField>

              <label class="adm-check-row">
                <input v-model="pageDoc.published" type="checkbox" :disabled="!can('pages', 'write')" />
                <span>Published on live website</span>
              </label>
            </div>
          </div>

          <div class="adm-panel">
            <header class="adm-panel-header">
              <h2 class="adm-panel-title">SEO &amp; Social</h2>
            </header>
            <div class="adm-panel-body adm-form-stack">
              <AdminField label="Meta Title" :hint="`${(pageDoc.meta_title || '').length}/60 recommended chars`">
                <template #default="{ inputId }">
                  <input :id="inputId" v-model="pageDoc.meta_title" maxlength="140" class="adm-input" :disabled="!can('pages', 'write')" />
                </template>
              </AdminField>

              <AdminField label="Meta Description" :hint="`${(pageDoc.meta_description || '').length}/160 recommended chars`">
                <template #default="{ inputId }">
                  <textarea :id="inputId" v-model="pageDoc.meta_description" rows="3" maxlength="300" class="adm-textarea" :disabled="!can('pages', 'write')" />
                </template>
              </AdminField>

              <AdminField label="Meta / Social Image">
                <template #default="{ inputId }">
                  <div class="adm-img-pick">
                    <input :id="inputId" v-model="pageDoc.meta_image" class="adm-input adm-mono" placeholder="/files/og-image.png" :disabled="!can('pages', 'write')" />
                    <button v-if="can('pages', 'write')" type="button" class="adm-btn adm-btn--sm" @click="metaMediaOpen = true">
                      <ImageIcon :size="13" aria-hidden="true" />
                    </button>
                  </div>
                </template>
              </AdminField>
            </div>
          </div>
        </aside>
      </div>

      <!-- Add Block Dialog -->
      <AdminDialog :open="addBlockOpen" title="Add Section Block" description="Choose a Web Template to append to this page." size="lg" @close="addBlockOpen = false">
        <input
          v-model="templateFilter"
          type="search"
          class="adm-input"
          placeholder="Filter templates (e.g. Banner, Stats, FAQ, Pricing…)"
          style="margin-bottom: 12px"
          autofocus
        />
        <div class="adm-tpl-grid">
          <button
            v-for="tpl in filteredTemplates"
            :key="tpl.name"
            type="button"
            class="adm-tpl-btn"
            @click="addBlock(tpl)"
          >
            <div class="adm-tpl-top">
              <strong>{{ tpl.name }}</strong>
              <span v-if="tpl.is_custom" class="adm-badge adm-badge--accent">ERPExtra</span>
            </div>
            <span class="adm-tpl-meta">
              {{ tpl.root_fields.length }} field{{ tpl.root_fields.length === 1 ? '' : 's' }}
              <template v-if="tpl.tables.length"> · {{ tpl.tables.length }} repeater{{ tpl.tables.length === 1 ? '' : 's' }}</template>
            </span>
          </button>
        </div>
      </AdminDialog>

      <!-- Live Preview Dialog -->
      <AdminDialog :open="previewOpen" :title="`Live Preview — /${pageDoc.route}`" size="lg" @close="previewOpen = false">
        <div class="adm-preview-bar">
          <span class="adm-mono">{{ previewUrl }}</span>
          <a :href="previewUrl" target="_blank" rel="noopener" class="adm-btn adm-btn--sm">
            <span>Open Full Tab</span>
            <ExternalLink :size="13" aria-hidden="true" />
          </a>
        </div>
        <iframe v-if="previewOpen && previewUrl" :src="previewUrl" title="Page live preview" class="adm-preview-frame" />
      </AdminDialog>

      <MediaPickerModal :open="metaMediaOpen" :selected-url="pageDoc.meta_image" @close="metaMediaOpen = false" @select="(u) => { pageDoc.meta_image = u }" />
    </template>
  </div>
</template>

<style scoped>
.adm-crumb { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.adm-slug { font-size: 12px; color: var(--adm-ink-faint); }
.adm-conflict {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 10px 14px; border: 1px solid var(--erp-error); border-radius: var(--adm-radius);
  background: var(--erp-error-bg); color: var(--erp-error); font-size: 13px;
}

.adm-pe-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 16px;
  align-items: start;
}

.adm-pe-aside {
  display: flex;
  flex-direction: column;
  gap: 14px;
  position: sticky;
  top: 68px;
}

.adm-blocks-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
}

.adm-block-card {
  border: 1px solid var(--adm-border);
  border-radius: var(--adm-radius);
  background: var(--adm-surface-subtle);
  overflow: hidden;
}

.adm-block-card.is-hidden-block {
  opacity: 0.65;
  border-style: dashed;
}

.adm-block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  background: var(--adm-surface);
}

.adm-block-toggle {
  display: flex;
  align-items: center;
  gap: 7px;
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  padding: 2px;
  color: var(--adm-ink);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.adm-grip { color: var(--adm-ink-faint); cursor: grab; flex-shrink: 0; }

.adm-block-snippet {
  font-size: 12px;
  color: var(--adm-ink-faint);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.adm-block-body {
  padding: 14px;
  border-top: 1px solid var(--adm-border);
}

.adm-form-stack { display: flex; flex-direction: column; gap: 12px; }
.adm-check-row { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; font-size: 13.5px; }
.adm-img-pick { display: flex; gap: 6px; }

.adm-tpl-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 8px;
}

.adm-tpl-btn {
  display: flex; flex-direction: column; gap: 4px;
  padding: 10px 12px; border: 1px solid var(--adm-border); border-radius: var(--adm-radius);
  background: var(--adm-surface-subtle); color: var(--adm-ink); text-align: left; cursor: pointer;
}
.adm-tpl-btn:hover { border-color: var(--erp-accent-2); background: var(--adm-accent-subtle); }
.adm-tpl-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 13px; }
.adm-tpl-meta { font-size: 11.5px; color: var(--adm-ink-faint); }

.adm-preview-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-bottom: 10px; font-size: 12px; color: var(--adm-ink-soft);
}
.adm-preview-frame {
  width: 100%; height: 68vh; border: 1px solid var(--adm-border); border-radius: var(--adm-radius); background: #fff;
}

@media (max-width: 1040px) {
  .adm-pe-layout { grid-template-columns: 1fr; }
  .adm-pe-aside { position: static; }
}
</style>
