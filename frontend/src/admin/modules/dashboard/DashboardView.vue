<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, RefreshCw, Trash2 } from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'
import { useAdminSession } from '@/admin/composables/useAdminSession'
import { useAdminToast } from '@/admin/composables/useAdminToast'
import AdminEmptyState from '@/admin/components/AdminEmptyState.vue'

const { can } = useAdminSession()
const toast = useAdminToast()

const state = ref({ status: 'loading', data: null, error: '' })
const clearingCache = ref(false)

async function load() {
  state.value = { status: 'loading', data: state.value.data, error: '' }
  try {
    const data = await adminApi.getDashboard()
    state.value = { status: 'success', data, error: '' }
  } catch (err) {
    state.value = { status: 'error', data: null, error: err.message || 'Could not load dashboard.' }
  }
}

async function clearCache() {
  clearingCache.value = true
  try {
    await adminApi.clearSiteCache()
    toast.success('Site cache cleared', 'Published pages, navigation, and industry catalogs will refresh.')
  } catch (err) {
    toast.error('Failed to clear cache', err.message)
  } finally {
    clearingCache.value = false
  }
}

function formatMoney(currency, amount) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount || 0)
  } catch (_) {
    return `${currency} ${Number(amount || 0).toLocaleString()}`
  }
}

function formatDate(raw) {
  if (!raw) return '—'
  const d = new Date(raw.replace(' ', 'T'))
  if (Number.isNaN(d.getTime())) return raw
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

onMounted(load)
</script>

<template>
  <div class="adm-page">
    <header class="adm-page-header">
      <div>
        <h1 class="adm-page-title">Dashboard</h1>
        <p class="adm-page-subtitle">Live overview of leads, website content, and system health.</p>
      </div>
      <div class="adm-actions">
        <button type="button" class="adm-btn" :disabled="state.status === 'loading'" @click="load">
          <RefreshCw :size="14" aria-hidden="true" />
          <span>Refresh</span>
        </button>
        <button
          v-if="can('settings', 'write')"
          type="button"
          class="adm-btn"
          :disabled="clearingCache"
          @click="clearCache"
        >
          <Trash2 :size="14" aria-hidden="true" />
          <span>{{ clearingCache ? 'Clearing…' : 'Clear Cache' }}</span>
        </button>
      </div>
    </header>

    <div v-if="state.status === 'error'" class="adm-panel">
      <AdminEmptyState tone="error" title="Could not load dashboard" :description="state.error">
        <template #actions>
          <button type="button" class="adm-btn adm-btn--primary" @click="load">Try again</button>
        </template>
      </AdminEmptyState>
    </div>

    <div v-else-if="state.status === 'loading' && !state.data" class="adm-dash-sk">
      <div v-for="n in 4" :key="n" class="adm-panel adm-panel-body">
        <div class="adm-sk-line" style="width: 40%" />
        <div class="adm-sk-line" style="width: 25%; height: 24px; margin-top: 10px" />
      </div>
    </div>

    <template v-else-if="state.data">
      <!-- Summary strip -->
      <section class="adm-stat-strip" aria-label="Key counts">
        <div v-if="state.data.leads" class="adm-stat-cell">
          <span class="adm-stat-label">New Leads (7d / 30d)</span>
          <strong class="adm-stat-val adm-num">
            {{ state.data.leads.new_7d }} <small>/ {{ state.data.leads.new_30d }}</small>
          </strong>
          <span class="adm-stat-foot">
            {{ state.data.leads.unactioned_new }} waiting in New
          </span>
        </div>

        <div v-if="state.data.leads" class="adm-stat-cell">
          <span class="adm-stat-label">Tailored Demo Pipeline</span>
          <strong class="adm-stat-val adm-num">
            <template v-if="state.data.leads.demo_pipeline.length">
              {{ formatMoney(state.data.leads.demo_pipeline[0].currency, state.data.leads.demo_pipeline[0].amount) }}
            </template>
            <template v-else>0</template>
          </strong>
          <span class="adm-stat-foot">
            {{ state.data.leads.demo_total }} demos · {{ state.data.leads.contact_total }} contacts
          </span>
        </div>

        <div v-if="state.data.content" class="adm-stat-cell">
          <span class="adm-stat-label">CMS Pages</span>
          <strong class="adm-stat-val adm-num">
            {{ state.data.content.pages_published }}
            <small>published</small>
          </strong>
          <span class="adm-stat-foot">
            {{ state.data.content.pages_unpublished }} unpublished draft{{ state.data.content.pages_unpublished === 1 ? '' : 's' }}
          </span>
        </div>

        <div v-if="state.data.content" class="adm-stat-cell">
          <span class="adm-stat-label">Industry Catalog</span>
          <strong class="adm-stat-val adm-num">
            {{ state.data.content.industries_published }}
            <small>/ {{ state.data.content.industry_groups }} groups</small>
          </strong>
          <span class="adm-stat-foot">
            {{ state.data.content.demo_modules }} demo modules · {{ state.data.content.media_files }} media files
          </span>
        </div>
      </section>

      <div class="adm-dash-grid">
        <!-- Leads breakdown -->
        <section v-if="state.data.leads" class="adm-panel">
          <header class="adm-panel-header">
            <h2 class="adm-panel-title">Leads by Status</h2>
            <RouterLink to="/admin/leads" class="adm-btn adm-btn--sm adm-btn--ghost">
              <span>Open Inbox</span>
              <ArrowRight :size="13" aria-hidden="true" />
            </RouterLink>
          </header>
          <div class="adm-panel-body">
            <dl class="adm-kv-list">
              <div v-for="(count, label) in state.data.leads.by_status" :key="label" class="adm-kv-row">
                <dt>{{ label }}</dt>
                <dd class="adm-num">{{ count }}</dd>
              </div>
            </dl>
            <div v-if="state.data.leads.demo_pipeline.length > 1" class="adm-subblock">
              <h3>Estimated Value by Currency</h3>
              <dl class="adm-kv-list">
                <div v-for="item in state.data.leads.demo_pipeline" :key="item.currency" class="adm-kv-row">
                  <dt>{{ item.currency }}</dt>
                  <dd class="adm-num">{{ formatMoney(item.currency, item.amount) }}</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <!-- Recent edits -->
        <section class="adm-panel">
          <header class="adm-panel-header">
            <h2 class="adm-panel-title">Recent Changes</h2>
            <RouterLink v-if="can('audit', 'read')" to="/admin/audit" class="adm-btn adm-btn--sm adm-btn--ghost">
              <span>Full Log</span>
              <ArrowRight :size="13" aria-hidden="true" />
            </RouterLink>
          </header>
          <div class="adm-panel-body">
            <p v-if="!state.data.recent_activity.length" class="adm-muted">No tracked edits recorded yet.</p>
            <ul v-else class="adm-activity-list">
              <li v-for="act in state.data.recent_activity" :key="act.name" class="adm-activity-row">
                <div>
                  <span class="adm-badge">{{ act.doctype }}</span>
                  <strong class="adm-activity-doc">{{ act.docname }}</strong>
                </div>
                <span class="adm-activity-meta adm-num">{{ act.user }} · {{ formatDate(act.creation) }}</span>
              </li>
            </ul>
          </div>
        </section>

        <!-- System health -->
        <section class="adm-panel">
          <header class="adm-panel-header">
            <h2 class="adm-panel-title">System Health</h2>
            <RouterLink v-if="can('settings', 'read')" to="/admin/settings" class="adm-btn adm-btn--sm adm-btn--ghost">
              <span>Settings</span>
              <ArrowRight :size="13" aria-hidden="true" />
            </RouterLink>
          </header>
          <div class="adm-panel-body">
            <dl class="adm-kv-list">
              <div class="adm-kv-row">
                <dt>Site</dt>
                <dd class="adm-mono">{{ state.data.system.site }}</dd>
              </div>
              <div class="adm-kv-row">
                <dt>Frappe Framework</dt>
                <dd class="adm-mono">{{ state.data.system.frappe_version }}</dd>
              </div>
              <div class="adm-kv-row">
                <dt>ERPExtra Website</dt>
                <dd class="adm-mono">{{ state.data.system.app_version }}</dd>
              </div>
              <div class="adm-kv-row">
                <dt>YouTube Data API Key</dt>
                <dd>
                  <span class="adm-badge" :class="state.data.system.youtube_configured ? 'adm-badge--success' : 'adm-badge--warning'">
                    {{ state.data.system.youtube_configured ? 'Configured' : 'Not set' }}
                  </span>
                </dd>
              </div>
              <div class="adm-kv-row">
                <dt>Two-Factor Auth</dt>
                <dd>
                  <span class="adm-badge" :class="state.data.system.two_factor_enabled ? 'adm-badge--success' : ''">
                    {{ state.data.system.two_factor_enabled ? 'Enforced' : 'Off' }}
                  </span>
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.adm-dash-sk {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.adm-sk-line {
  height: 14px;
  border-radius: 4px;
  background: var(--erp-surface-2);
}

.adm-stat-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  border: 1px solid var(--adm-border);
  border-radius: var(--adm-radius-lg);
  background: var(--adm-surface);
  overflow: hidden;
}

.adm-stat-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px 18px;
  border-right: 1px solid var(--adm-border);
}

.adm-stat-cell:last-child {
  border-right: 0;
}

.adm-stat-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--adm-ink-soft);
}

.adm-stat-val {
  font-size: 24px;
  font-weight: 600;
  line-height: 1.15;
  color: var(--adm-ink);
}

.adm-stat-val small {
  font-size: 13px;
  font-weight: 400;
  color: var(--adm-ink-soft);
}

.adm-stat-foot {
  font-size: 12px;
  color: var(--adm-ink-faint);
}

.adm-dash-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr));
  gap: 16px;
}

.adm-kv-list {
  margin: 0;
  display: flex;
  flex-direction: column;
}

.adm-kv-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 0;
  border-bottom: 1px solid var(--adm-border);
  font-size: 13.5px;
}

.adm-kv-row:last-child {
  border-bottom: 0;
}

.adm-kv-row dt {
  color: var(--adm-ink-soft);
}

.adm-kv-row dd {
  margin: 0;
  font-weight: 500;
  color: var(--adm-ink);
}

.adm-subblock {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--adm-border);
}

.adm-subblock h3 {
  margin: 0 0 6px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--adm-ink-faint);
}

.adm-activity-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.adm-activity-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px 0;
  border-bottom: 1px solid var(--adm-border);
}

.adm-activity-row:last-child {
  border-bottom: 0;
}

.adm-activity-doc {
  margin-left: 8px;
  font-size: 13px;
  font-weight: 500;
}

.adm-activity-meta {
  font-size: 12px;
  color: var(--adm-ink-faint);
}

.adm-muted {
  margin: 0;
  font-size: 13px;
  color: var(--adm-ink-soft);
}

@media (max-width: 768px) {
  .adm-stat-cell {
    border-right: 0;
    border-bottom: 1px solid var(--adm-border);
  }
  .adm-stat-cell:last-child {
    border-bottom: 0;
  }
}
</style>
