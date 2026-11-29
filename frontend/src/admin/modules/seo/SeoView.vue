<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { AlertCircle, AlertTriangle, ExternalLink, Plus, RefreshCw, Save, Trash2 } from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'
import { useAdminSession } from '@/admin/composables/useAdminSession'
import { useAdminToast } from '@/admin/composables/useAdminToast'
import AdminEmptyState from '@/admin/components/AdminEmptyState.vue'
import PermissionGate from '@/admin/components/PermissionGate.vue'

const { can } = useAdminSession()
const toast = useAdminToast()

const activeTab = ref('audit') // 'audit' | 'redirects' | 'robots'
const loading = ref(true)
const error = ref('')
const data = ref(null)

const redirects = ref([])
const savingRedirects = ref(false)
const robotsTxt = ref('')
const savingRobots = ref(false)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.getSeoOverview()
    data.value = res
    redirects.value = (res.redirects || []).map((r) => ({ ...r }))
    robotsTxt.value = res.robots_txt || ''
  } catch (err) {
    error.value = err.message || 'Could not load SEO data.'
  } finally {
    loading.value = false
  }
}

async function saveRedirects() {
  savingRedirects.value = true
  try {
    const res = await adminApi.saveRedirects(redirects.value, data.value?.modified)
    data.value = res
    redirects.value = (res.redirects || []).map((r) => ({ ...r }))
    toast.success('Redirects saved', `${redirects.value.length} redirect rule(s) active.`)
  } catch (err) {
    toast.error('Failed to save redirects', err.message)
  } finally {
    savingRedirects.value = false
  }
}

async function saveRobots() {
  savingRobots.value = true
  try {
    const res = await adminApi.saveRobotsTxt(robotsTxt.value, data.value?.modified)
    if (data.value) data.value.modified = res.modified
    toast.success('robots.txt saved')
  } catch (err) {
    toast.error('Failed to save robots.txt', err.message)
  } finally {
    savingRobots.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="adm-page">
    <PermissionGate module="seo" action="read" fallback>
      <header class="adm-page-header">
        <div>
          <h1 class="adm-page-title">SEO &amp; Redirects</h1>
          <p class="adm-page-subtitle">Audit missing or duplicate metadata, manage HTTP redirects, and configure robots.txt.</p>
        </div>
        <div class="adm-actions">
          <a href="/sitemap.xml" target="_blank" rel="noopener" class="adm-btn">
            <span>Sitemap</span>
            <ExternalLink :size="13" aria-hidden="true" />
          </a>
          <a href="/robots.txt" target="_blank" rel="noopener" class="adm-btn">
            <span>robots.txt</span>
            <ExternalLink :size="13" aria-hidden="true" />
          </a>
          <button type="button" class="adm-btn" @click="load">
            <RefreshCw :size="14" aria-hidden="true" />
            <span>Re-run Audit</span>
          </button>
        </div>
      </header>

      <div v-if="loading" class="adm-panel adm-panel-body">Running SEO audit…</div>
      <div v-else-if="error" class="adm-panel">
        <AdminEmptyState tone="error" title="Could not load SEO overview" :description="error">
          <template #actions>
            <button type="button" class="adm-btn adm-btn--primary" @click="load">Retry</button>
          </template>
        </AdminEmptyState>
      </div>

      <div v-else-if="data" class="adm-panel">
        <div class="adm-tabs" role="tablist">
          <button type="button" role="tab" class="adm-tab" :aria-selected="activeTab === 'audit'" @click="activeTab = 'audit'">
            SEO Lint <span class="adm-badge adm-num" :class="data.issues.length ? 'adm-badge--warning' : 'adm-badge--success'">{{ data.issues.length }}</span>
          </button>
          <button type="button" role="tab" class="adm-tab" :aria-selected="activeTab === 'redirects'" @click="activeTab = 'redirects'">
            URL Redirects <span class="adm-badge adm-num">{{ redirects.length }}</span>
          </button>
          <button type="button" role="tab" class="adm-tab" :aria-selected="activeTab === 'robots'" @click="activeTab = 'robots'">
            robots.txt
          </button>
        </div>

        <!-- Audit tab -->
        <div v-if="activeTab === 'audit'" class="adm-panel-body adm-seo-stack">
          <div class="adm-seo-summary">
            <span class="adm-badge adm-badge--success adm-num">{{ data.published_pages_count }} published pages</span>
            <span class="adm-badge adm-badge--accent adm-num">{{ data.published_industries_count }} published industries</span>
            <span class="adm-badge adm-num" :class="data.issues.length ? 'adm-badge--warning' : 'adm-badge--success'">
              {{ data.issues.length }} issue{{ data.issues.length === 1 ? '' : 's' }} found
            </span>
          </div>

          <AdminEmptyState
            v-if="!data.issues.length"
            title="All published pages pass SEO lint"
            description="No missing descriptions, oversized titles, or duplicate metadata detected."
          />

          <ul v-else class="adm-issue-list">
            <li v-for="(iss, idx) in data.issues" :key="idx" class="adm-issue-row">
              <AlertCircle v-if="iss.severity === 'error'" :size="15" class="adm-ico-err" aria-hidden="true" />
              <AlertTriangle v-else :size="15" class="adm-ico-warn" aria-hidden="true" />
              <div class="adm-issue-main">
                <strong>{{ iss.message }}</strong>
                <span class="adm-mono adm-issue-route">{{ iss.doctype }} · {{ iss.route }}</span>
              </div>
              <RouterLink :to="iss.to" class="adm-btn adm-btn--sm">Fix</RouterLink>
            </li>
          </ul>
        </div>

        <!-- Redirects tab -->
        <div v-else-if="activeTab === 'redirects'" class="adm-panel-body adm-seo-stack">
          <div class="adm-seo-head">
            <p class="adm-muted">Redirect legacy URLs to current SPA routes (stored in Website Settings).</p>
            <div class="adm-actions">
              <button
                v-if="can('seo', 'write')"
                type="button"
                class="adm-btn adm-btn--sm"
                @click="redirects.push({ source: '', target: '', redirect_http_status: '301', forward_query_parameters: false })"
              >
                <Plus :size="13" aria-hidden="true" />
                <span>Add Redirect</span>
              </button>
              <button
                v-if="can('seo', 'write')"
                type="button"
                class="adm-btn adm-btn--primary adm-btn--sm"
                :disabled="savingRedirects"
                @click="saveRedirects"
              >
                <Save :size="13" aria-hidden="true" />
                <span>{{ savingRedirects ? 'Saving…' : 'Save Redirects' }}</span>
              </button>
            </div>
          </div>

          <AdminEmptyState v-if="!redirects.length" title="No redirects configured" description="Add a rule to redirect old paths (e.g. /old-pricing → /modules)." />

          <div v-else class="adm-redir-list">
            <div v-for="(r, idx) in redirects" :key="idx" class="adm-redir-row">
              <input v-model="r.source" class="adm-input adm-mono" placeholder="/old-path" aria-label="Source path" />
              <input v-model="r.target" class="adm-input adm-mono" placeholder="/new-path" aria-label="Target URL" />
              <select v-model="r.redirect_http_status" class="adm-select adm-mono" style="width: 86px" aria-label="HTTP status code">
                <option value="301">301</option>
                <option value="302">302</option>
                <option value="307">307</option>
                <option value="308">308</option>
              </select>
              <label class="adm-chk-sm">
                <input v-model="r.forward_query_parameters" type="checkbox" />
                <span>Forward query</span>
              </label>
              <button v-if="can('seo', 'write')" type="button" class="adm-btn adm-btn--sm adm-btn--danger-ghost" @click="redirects.splice(idx, 1)">
                <Trash2 :size="13" />
              </button>
            </div>
          </div>
        </div>

        <!-- Robots tab -->
        <div v-else class="adm-panel-body adm-seo-stack">
          <p class="adm-muted">Override default crawler directives served at <code>/robots.txt</code>. Note: <code>/admin</code> also sends an HTTP <code>X-Robots-Tag: noindex, nofollow</code> header.</p>
          <textarea
            v-model="robotsTxt"
            rows="10"
            class="adm-textarea adm-mono"
            placeholder="User-agent: *&#10;Disallow: /admin&#10;Disallow: /preview"
            :disabled="!can('seo', 'write')"
          />
          <div v-if="can('seo', 'write')" class="adm-actions">
            <button type="button" class="adm-btn adm-btn--primary" :disabled="savingRobots" @click="saveRobots">
              <Save :size="14" aria-hidden="true" />
              <span>{{ savingRobots ? 'Saving…' : 'Save robots.txt' }}</span>
            </button>
          </div>
        </div>
      </div>
    </PermissionGate>
  </div>
</template>

<style scoped>
.adm-seo-stack { display: flex; flex-direction: column; gap: 14px; }
.adm-seo-summary { display: flex; gap: 8px; flex-wrap: wrap; }
.adm-seo-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.adm-muted { margin: 0; font-size: 13px; color: var(--adm-ink-soft); }

.adm-issue-list { list-style: none; margin: 0; padding: 0; border: 1px solid var(--adm-border); border-radius: var(--adm-radius); }
.adm-issue-row {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-bottom: 1px solid var(--adm-border);
}
.adm-issue-row:last-child { border-bottom: 0; }
.adm-ico-err { color: var(--erp-error); flex-shrink: 0; }
.adm-ico-warn { color: var(--erp-warning); flex-shrink: 0; }
.adm-issue-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; font-size: 13px; }
.adm-issue-route { font-size: 11.5px; color: var(--adm-ink-faint); }

.adm-redir-list { display: flex; flex-direction: column; gap: 8px; }
.adm-redir-row { display: grid; grid-template-columns: 1fr 1fr auto auto auto; gap: 8px; align-items: center; }
.adm-chk-sm { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; white-space: nowrap; color: var(--adm-ink-soft); }

@media (max-width: 720px) {
  .adm-redir-row { grid-template-columns: 1fr; }
}
</style>
