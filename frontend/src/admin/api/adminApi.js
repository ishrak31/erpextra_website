import { getCsrfToken } from '@/api/frappe'

const ADMIN_BASE = 'erpextra_website.erpextra_website.admin_api'

export class AdminRequestError extends Error {
  constructor({ code = 'unknown', message = 'Request failed', status = 500, field_errors = {}, meta = {} }) {
    super(message)
    this.name = 'AdminRequestError'
    this.code = code
    this.status = status
    this.fieldErrors = field_errors || {}
    this.meta = meta || {}
  }
}

let cachedCsrf = ''

export function setAdminCsrfToken(token) {
  if (token) cachedCsrf = token
}

function resolveCsrf() {
  return cachedCsrf || getCsrfToken()
}

function extractFrappeError(json, status) {
  if (json?.message && typeof json.message === 'object' && json.message.ok === false && json.message.error) {
    const err = json.message.error
    return new AdminRequestError({
      code: err.code || 'error',
      message: err.message || 'Request failed',
      status,
      field_errors: err.field_errors || {},
      meta: err.meta || {},
    })
  }

  let msg = json?._error_message || json?.exception || ''
  if (!msg && json?._server_messages) {
    try {
      const list = JSON.parse(json._server_messages)
      const first = typeof list[0] === 'string' ? JSON.parse(list[0]) : list[0]
      msg = first?.message || ''
    } catch (_) {
      /* ignore */
    }
  }
  const cleanMsg = String(msg || `Request failed (${status})`).replace(/<[^>]+>/g, '').trim()
  const code = status === 401 ? 'unauthenticated' : status === 403 ? 'permission' : status === 404 ? 'not_found' : status === 409 ? 'conflict' : status === 429 ? 'rate_limited' : 'error'
  return new AdminRequestError({ code, message: cleanMsg, status })
}

export async function adminGet(method, args = {}) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(args)) {
    if (value === undefined || value === null || value === '') continue
    params.set(key, typeof value === 'object' ? JSON.stringify(value) : String(value))
  }
  const url = `/api/method/${ADMIN_BASE}.${method}${params.toString() ? `?${params}` : ''}`
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'X-Frappe-CSRF-Token': resolveCsrf(),
    },
    credentials: 'same-origin',
  })

  let json = null
  try {
    json = await res.json()
  } catch (_) {
    throw new AdminRequestError({ code: 'network', message: `Server returned status ${res.status}`, status: res.status })
  }

  if (!res.ok || json?.message?.ok === false) {
    throw extractFrappeError(json, res.status)
  }
  return json.message?.data ?? json.message
}

export async function adminPost(method, body = {}) {
  const res = await fetch(`/api/method/${ADMIN_BASE}.${method}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-Frappe-CSRF-Token': resolveCsrf(),
    },
    credentials: 'same-origin',
    body: JSON.stringify(body),
  })

  let json = null
  try {
    json = await res.json()
  } catch (_) {
    throw new AdminRequestError({ code: 'network', message: `Server returned status ${res.status}`, status: res.status })
  }

  if (!res.ok || json?.message?.ok === false) {
    throw extractFrappeError(json, res.status)
  }
  return json.message?.data ?? json.message
}

export async function adminUpload(file, isPrivate = false) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('is_private', isPrivate ? '1' : '0')

  const res = await fetch(`/api/method/${ADMIN_BASE}.upload_media`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'X-Frappe-CSRF-Token': resolveCsrf(),
    },
    credentials: 'same-origin',
    body: formData,
  })

  let json = null
  try {
    json = await res.json()
  } catch (_) {
    throw new AdminRequestError({ code: 'network', message: `Upload failed (${res.status})`, status: res.status })
  }

  if (!res.ok || json?.message?.ok === false) {
    throw extractFrappeError(json, res.status)
  }
  return json.message?.data ?? json.message
}

export async function adminLogout() {
  await fetch('/api/method/logout', {
    method: 'POST',
    headers: { 'X-Frappe-CSRF-Token': resolveCsrf() },
    credentials: 'same-origin',
  })
}

export const adminApi = {
  // Session & Dashboard
  getSession: () => adminGet('get_admin_session'),
  getDashboard: () => adminGet('get_dashboard'),
  globalSearch: (query) => adminGet('global_search', { query }),

  // Leads
  listLeads: (params) => adminPost('list_leads', params),
  getLead: (leadType, name) => adminGet('get_lead', { lead_type: leadType, name }),
  updateLead: (leadType, name, data, modified) =>
    adminPost('update_lead', { lead_type: leadType, name, data, modified }),
  bulkUpdateLeads: (items, status, assignedTo) =>
    adminPost('bulk_update_leads', { items, status, assigned_to: assignedTo }),
  deleteLead: (leadType, name) => adminPost('delete_lead', { lead_type: leadType, name }),
  exportLeadsCsv: (filters, search) => adminPost('export_leads_csv', { filters, search }),

  // Pages & Templates
  listPages: (params) => adminPost('list_pages', params),
  getPage: (name) => adminGet('get_page', { name }),
  listWebTemplates: () => adminGet('list_web_templates'),
  createPage: (data) => adminPost('create_page', { data }),
  savePage: (name, data, modified) => adminPost('save_page', { name, data, modified }),
  duplicatePage: (name, newTitle, newRoute) =>
    adminPost('duplicate_page', { name, new_title: newTitle, new_route: newRoute }),
  deletePage: (name) => adminPost('delete_page', { name }),
  createPreviewToken: (name) => adminPost('create_preview_token', { name }),

  // Catalog
  listGroups: () => adminGet('list_groups'),
  saveGroup: (name, data, modified) => adminPost('save_group', { name, data, modified }),
  deleteGroup: (name) => adminPost('delete_group', { name }),
  listIndustries: (params) => adminPost('list_industries', params),
  getIndustry: (name) => adminGet('get_industry', { name }),
  saveIndustry: (name, data, modified) => adminPost('save_industry', { name, data, modified }),
  deleteIndustry: (name) => adminPost('delete_industry', { name }),
  getCoverageMatrix: () => adminGet('get_coverage_matrix'),
  listModules: () => adminGet('list_modules'),
  saveModule: (name, data, modified) => adminPost('save_module', { name, data, modified }),
  bulkUpdateModules: (updates) => adminPost('bulk_update_modules', { updates }),
  deleteModule: (name) => adminPost('delete_module', { name }),

  // Navigation
  getNavigation: () => adminGet('get_navigation'),
  saveNavigation: (data, modified) => adminPost('save_navigation', { data, modified }),

  // Media
  listMedia: (params) => adminGet('list_media', params),
  uploadMedia: (file, isPrivate = false) => adminUpload(file, isPrivate),
  deleteMedia: (name) => adminPost('delete_media', { name }),

  // SEO
  getSeoOverview: () => adminGet('get_seo_overview'),
  saveRedirects: (redirects, modified) => adminPost('save_redirects', { redirects, modified }),
  saveRobotsTxt: (robotsTxt, modified) => adminPost('save_robots_txt', { robots_txt: robotsTxt, modified }),

  // Settings
  getSettings: () => adminGet('get_settings'),
  saveSettings: (data) => adminPost('save_settings', { data }),
  clearSiteCache: () => adminPost('clear_site_cache'),

  // Users
  listUsers: (params) => adminGet('list_users', params),
  inviteUser: (data) => adminPost('invite_user', { data }),
  updateUserAccess: (name, roles, enabled, modified) =>
    adminPost('update_user_access', { name, roles, enabled, modified }),
  updateSecuritySettings: (enableTwoFactorAuth) =>
    adminPost('update_security_settings', { enable_two_factor_auth: enableTwoFactorAuth }),

  // Audit
  listVersions: (params) => adminGet('list_versions', params),
  restoreVersion: (versionName) => adminPost('restore_version', { version_name: versionName }),
}
