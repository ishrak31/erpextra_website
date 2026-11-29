import { computed, reactive } from 'vue'
import { adminApi, setAdminCsrfToken } from '@/admin/api/adminApi'

const state = reactive({
  status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
  authenticated: false,
  hasAccess: false,
  user: null,
  roles: [],
  permissions: {},
  error: '',
})

let inflight = null

export async function loadAdminSession(force = false) {
  if (!force && state.status === 'ready') return state
  if (inflight && !force) return inflight

  state.status = 'loading'
  state.error = ''
  inflight = adminApi
    .getSession()
    .then((data) => {
      state.authenticated = Boolean(data?.authenticated)
      state.hasAccess = Boolean(data?.has_access)
      state.user = data?.user || null
      state.roles = data?.roles || []
      state.permissions = data?.permissions || {}
      if (data?.csrf_token) setAdminCsrfToken(data.csrf_token)
      state.status = 'ready'
      return state
    })
    .catch((err) => {
      state.error = err.message || 'Could not verify admin session.'
      state.status = 'error'
      return state
    })
    .finally(() => {
      inflight = null
    })
  return inflight
}

export function canAccess(moduleName, action = 'read') {
  return Boolean(state.permissions?.[moduleName]?.[action])
}

export function useAdminSession() {
  return {
    session: state,
    isReady: computed(() => state.status === 'ready'),
    isLoading: computed(() => state.status === 'loading'),
    can: canAccess,
    refresh: () => loadAdminSession(true),
  }
}
