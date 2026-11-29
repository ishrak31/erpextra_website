<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { Plus, RefreshCw, Search, ShieldCheck } from 'lucide-vue-next'
import { adminApi } from '@/admin/api/adminApi'
import { useAdminToast } from '@/admin/composables/useAdminToast'
import AdminDialog from '@/admin/components/AdminDialog.vue'
import AdminField from '@/admin/components/AdminField.vue'
import AdminEmptyState from '@/admin/components/AdminEmptyState.vue'
import PermissionGate from '@/admin/components/PermissionGate.vue'

const toast = useAdminToast()

const rows = ref([])
const managedRoles = ref(['System Manager', 'Website Manager', 'Website Editor', 'Sales Rep'])
const twoFactorEnabled = ref(false)
const loading = ref(true)
const error = ref('')
const search = ref('')
const roleFilter = ref('')
const savingUser = ref('')
const toggling2fa = ref(false)

// Invite modal
const inviteOpen = ref(false)
const inviting = ref(false)
const inviteErrors = ref({})
const inviteForm = reactive({
  email: '',
  first_name: '',
  last_name: '',
  roles: ['Website Editor'],
  new_password: '',
  send_welcome_email: false,
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.listUsers({ search: search.value, role: roleFilter.value })
    rows.value = res.rows || []
    if (res.managed_roles?.length) managedRoles.value = res.managed_roles
    twoFactorEnabled.value = Boolean(res.two_factor_enabled)
  } catch (err) {
    error.value = err.message || 'Could not load users.'
  } finally {
    loading.value = false
  }
}

async function toggleRole(user, role) {
  const nextRoles = user.roles.includes(role)
    ? user.roles.filter((r) => r !== role)
    : [...user.roles, role]

  savingUser.value = user.name
  try {
    const updated = await adminApi.updateUserAccess(user.name, nextRoles, user.enabled, user.modified)
    user.roles = updated.roles
    user.modified = updated.modified
    toast.success('Roles updated', `${user.full_name}: ${updated.roles.join(', ') || 'No admin roles'}`)
  } catch (err) {
    toast.error('Update blocked', err.message)
  } finally {
    savingUser.value = ''
  }
}

async function toggleEnabled(user) {
  savingUser.value = user.name
  try {
    const updated = await adminApi.updateUserAccess(user.name, user.roles, !user.enabled, user.modified)
    user.enabled = updated.enabled
    user.modified = updated.modified
    toast.success(updated.enabled ? 'User enabled' : 'User disabled', user.full_name)
  } catch (err) {
    toast.error('Update blocked', err.message)
  } finally {
    savingUser.value = ''
  }
}

async function toggle2FA() {
  toggling2fa.value = true
  try {
    const res = await adminApi.updateSecuritySettings(!twoFactorEnabled.value)
    twoFactorEnabled.value = Boolean(res.two_factor_enabled)
    toast.success('Security setting updated', twoFactorEnabled.value ? 'Two-factor authentication enforced.' : 'Two-factor authentication disabled.')
  } catch (err) {
    toast.error('Could not update 2FA setting', err.message)
  } finally {
    toggling2fa.value = false
  }
}

function toggleInviteRole(role) {
  if (inviteForm.roles.includes(role)) {
    inviteForm.roles = inviteForm.roles.filter((r) => r !== role)
  } else {
    inviteForm.roles = [...inviteForm.roles, role]
  }
}

async function submitInvite() {
  inviting.value = true
  inviteErrors.value = {}
  try {
    await adminApi.inviteUser({ ...inviteForm })
    toast.success('User created', inviteForm.email)
    inviteOpen.value = false
    inviteForm.email = ''
    inviteForm.first_name = ''
    inviteForm.last_name = ''
    inviteForm.new_password = ''
    await load()
  } catch (err) {
    inviteErrors.value = err.fieldErrors || {}
    toast.error('Could not create user', err.message)
  } finally {
    inviting.value = false
  }
}

watch(roleFilter, load)
onMounted(load)
</script>

<template>
  <div class="adm-page">
    <PermissionGate module="users" action="read" fallback>
      <header class="adm-page-header">
        <div>
          <h1 class="adm-page-title">Users &amp; Access</h1>
          <p class="adm-page-subtitle">Invite team members, assign ERPExtra admin roles, and enforce two-factor authentication.</p>
        </div>
        <div class="adm-actions">
          <button type="button" class="adm-btn" @click="load">
            <RefreshCw :size="14" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button type="button" class="adm-btn adm-btn--primary" @click="inviteErrors = {}; inviteOpen = true">
            <Plus :size="14" aria-hidden="true" />
            <span>Invite User</span>
          </button>
        </div>
      </header>

      <!-- 2FA Policy Strip -->
      <section class="adm-panel adm-panel-body adm-sec-strip">
        <div class="adm-sec-info">
          <ShieldCheck :size="18" aria-hidden="true" />
          <div>
            <strong>Two-Factor Authentication (2FA)</strong>
            <p>Require OTP verification on sign-in for System Users via Frappe System Settings.</p>
          </div>
        </div>
        <button
          type="button"
          class="adm-btn"
          :class="twoFactorEnabled ? '' : 'adm-btn--primary'"
          :disabled="toggling2fa"
          @click="toggle2FA"
        >
          {{ twoFactorEnabled ? 'Enforced (Disable)' : 'Enable 2FA' }}
        </button>
      </section>

      <div class="adm-panel">
        <div class="adm-toolbar">
          <div class="adm-toolbar-group" style="flex: 1">
            <div class="adm-search-inline">
              <Search :size="14" aria-hidden="true" />
              <input v-model="search" type="search" class="adm-input" placeholder="Search name or email…" @keyup.enter="load" />
            </div>
            <select v-model="roleFilter" class="adm-select" style="width: auto" aria-label="Filter by role">
              <option value="">All roles</option>
              <option v-for="r in managedRoles" :key="r" :value="r">{{ r }}</option>
            </select>
          </div>
        </div>

        <AdminEmptyState v-if="error" tone="error" title="Could not load users" :description="error">
          <template #actions><button type="button" class="adm-btn adm-btn--primary" @click="load">Retry</button></template>
        </AdminEmptyState>

        <div v-else class="adm-tbl-wrap">
          <table class="adm-u-table">
            <thead>
              <tr>
                <th scope="col">User</th>
                <th v-for="r in managedRoles" :key="r" scope="col" class="is-center">{{ r }}</th>
                <th scope="col" class="is-center">Status</th>
              </tr>
            </thead>
            <tbody v-if="loading">
              <tr><td :colspan="managedRoles.length + 2" class="adm-muted">Loading users…</td></tr>
            </tbody>
            <tbody v-else>
              <tr v-for="u in rows" :key="u.name">
                <td>
                  <div class="adm-u-cell">
                    <strong>{{ u.full_name }} <span v-if="u.is_self" class="adm-badge">You</span></strong>
                    <span class="adm-mono adm-u-email">{{ u.email }}</span>
                  </div>
                </td>
                <td v-for="r in managedRoles" :key="r" class="is-center">
                  <input
                    type="checkbox"
                    :checked="u.roles.includes(r)"
                    :disabled="u.is_administrator || savingUser === u.name || (u.is_self && r === 'System Manager')"
                    :aria-label="`${u.full_name} — ${r}`"
                    @change="toggleRole(u, r)"
                  />
                </td>
                <td class="is-center">
                  <button
                    type="button"
                    class="adm-btn adm-btn--sm"
                    :class="u.enabled ? '' : 'adm-btn--danger-ghost'"
                    :disabled="u.is_administrator || u.is_self || savingUser === u.name"
                    @click="toggleEnabled(u)"
                  >
                    {{ u.enabled ? 'Active' : 'Disabled' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <AdminDialog :open="inviteOpen" title="Invite Admin User" description="Create a System User and assign one or more ERPExtra admin roles." @close="inviteOpen = false">
        <form id="invite-user-form" class="adm-form-stack" @submit.prevent="submitInvite">
          <AdminField label="Work Email" required :error="inviteErrors.email">
            <template #default="{ inputId }"><input :id="inputId" v-model="inviteForm.email" type="email" required class="adm-input" placeholder="editor@erpextra.com" /></template>
          </AdminField>
          <div class="adm-grid-2">
            <AdminField label="First Name" required :error="inviteErrors.first_name">
              <template #default="{ inputId }"><input :id="inputId" v-model="inviteForm.first_name" required class="adm-input" /></template>
            </AdminField>
            <AdminField label="Last Name">
              <template #default="{ inputId }"><input :id="inputId" v-model="inviteForm.last_name" class="adm-input" /></template>
            </AdminField>
          </div>
          <AdminField label="Initial Password (optional)" hint="Leave empty to send a welcome email, or set at least 8 characters." :error="inviteErrors.new_password">
            <template #default="{ inputId }"><input :id="inputId" v-model="inviteForm.new_password" type="password" minlength="8" autocomplete="new-password" class="adm-input" /></template>
          </AdminField>
          <AdminField label="Admin Roles" required :error="inviteErrors.roles">
            <template #default>
              <div class="adm-roles-box">
                <label v-for="r in managedRoles" :key="r" class="adm-role-chk">
                  <input type="checkbox" :checked="inviteForm.roles.includes(r)" @change="toggleInviteRole(r)" />
                  <span>{{ r }}</span>
                </label>
              </div>
            </template>
          </AdminField>
        </form>
        <template #footer>
          <button type="button" class="adm-btn" @click="inviteOpen = false">Cancel</button>
          <button type="submit" form="invite-user-form" class="adm-btn adm-btn--primary" :disabled="inviting">
            {{ inviting ? 'Creating…' : 'Create User' }}
          </button>
        </template>
      </AdminDialog>
    </PermissionGate>
  </div>
</template>

<style scoped>
.adm-sec-strip { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
.adm-sec-info { display: flex; align-items: center; gap: 10px; }
.adm-sec-info p { margin: 2px 0 0; font-size: 12.5px; color: var(--adm-ink-soft); }

.adm-search-inline { position: relative; display: flex; align-items: center; min-width: 220px; max-width: 320px; flex: 1; }
.adm-search-inline svg { position: absolute; left: 10px; color: var(--adm-ink-faint); pointer-events: none; }
.adm-search-inline .adm-input { padding-left: 30px; }

.adm-tbl-wrap { overflow-x: auto; }
.adm-u-table { width: 100%; min-width: 680px; border-collapse: separate; border-spacing: 0; }
.adm-u-table th {
  padding: 9px 12px; border-bottom: 1px solid var(--adm-border); background: var(--adm-surface-subtle);
  font-size: 11.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; color: var(--adm-ink-soft); text-align: left;
}
.adm-u-table td { padding: 10px 12px; border-bottom: 1px solid var(--adm-border); }
.adm-u-table tr:last-child td { border-bottom: 0; }
.is-center { text-align: center !important; }
.adm-u-cell { display: flex; flex-direction: column; gap: 2px; }
.adm-u-email { font-size: 11.5px; color: var(--adm-ink-faint); }
.adm-muted { font-size: 13px; color: var(--adm-ink-soft); }

.adm-form-stack { display: flex; flex-direction: column; gap: 12px; }
.adm-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.adm-roles-box { display: flex; flex-wrap: wrap; gap: 10px; padding: 8px 10px; border: 1px solid var(--adm-border); border-radius: var(--adm-radius); }
.adm-role-chk { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; cursor: pointer; }
</style>
