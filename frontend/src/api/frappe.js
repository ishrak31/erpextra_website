/* global __ERPEXTRA_STANDALONE__ */

const STANDALONE_MODE =
  typeof __ERPEXTRA_STANDALONE__ !== 'undefined' ? Boolean(__ERPEXTRA_STANDALONE__) : false

const API_BASE = String(import.meta.env?.VITE_FRAPPE_URL || '').replace(/\/+$/, '')

let standaloneModulePromise = null

function loadStandaloneAdapter() {
  if (!standaloneModulePromise) {
    standaloneModulePromise = import('./standaloneAdapter.js')
  }
  return standaloneModulePromise
}

function getCsrfToken() {
  if (typeof window !== 'undefined' && window.csrf_token) {
    return window.csrf_token
  }
  if (typeof document === 'undefined') return ''
  const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : ''
}

async function parseJsonResponse(res) {
  let json = null
  try {
    json = await res.json()
  } catch {
    throw new Error(`Request failed (${res.status})`)
  }
  if (!res.ok || json?.exc) {
    const message = json?._error_message || json?.exception || json?.message || 'Request failed'
    throw new Error(typeof message === 'string' ? message : JSON.stringify(message))
  }
  return json.message
}

export async function call(method, args = {}) {
  if (STANDALONE_MODE) {
    const { invokeStandaloneMethod } = await loadStandaloneAdapter()
    return invokeStandaloneMethod(method, args)
  }

  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(args)) {
    if (value === undefined || value === null) continue
    params.set(key, typeof value === 'object' ? JSON.stringify(value) : String(value))
  }

  const url = `${API_BASE}/api/method/${method}${params.toString() ? `?${params}` : ''}`
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'X-Frappe-CSRF-Token': getCsrfToken(),
    },
    credentials: API_BASE ? 'include' : 'same-origin',
  })

  return parseJsonResponse(res)
}

export async function post(method, args = {}) {
  if (STANDALONE_MODE) {
    const { invokeStandaloneMethod } = await loadStandaloneAdapter()
    return invokeStandaloneMethod(method, args)
  }

  const res = await fetch(`${API_BASE}/api/method/${method}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-Frappe-CSRF-Token': getCsrfToken(),
    },
    credentials: API_BASE ? 'include' : 'same-origin',
    body: JSON.stringify(args),
  })

  return parseJsonResponse(res)
}

export function getWebsiteShell() {
  return call('erpextra_website.erpextra_website.website_api.get_website_shell')
}

export function getWebPage(route, previewToken = '') {
  const args = { route }
  if (previewToken) args.preview_token = previewToken
  return call('erpextra_website.erpextra_website.website_api.get_web_page', args)
}

export function getIndustryCatalog() {
  return call('erpextra_website.erpextra_website.industry_api.get_industry_catalog')
}

export function getIndustry(slug) {
  return call('erpextra_website.erpextra_website.industry_api.get_industry', { slug })
}

export function getIndustryMatrix() {
  return call('erpextra_website.erpextra_website.industry_api.get_industry_matrix')
}

export function getDemoModules() {
  return call('erpextra_website.erpextra_website.industry_api.get_demo_modules')
}

export function getCurrencyRates() {
  return call('erpextra_website.erpextra_website.api.get_currency_rates')
}

export function getIndustryDetails(industryId) {
  return getIndustry(industryId)
}

export { getCsrfToken }
