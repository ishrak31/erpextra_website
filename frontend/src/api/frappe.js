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

function normalizeBootRoute(route) {
  const clean = String(route || '').trim().replace(/^\/+|\/+$/g, '')
  return !clean || clean === 'index' || clean === 'spa' ? 'erpextra' : clean
}

let bootCache = null
let bootParsed = false

function readBootPayload() {
  if (bootParsed) return bootCache
  bootParsed = true
  if (STANDALONE_MODE || typeof document === 'undefined') return null
  const el = document.getElementById('erpextra-boot')
  if (!el) return null
  try {
    const raw = (el.textContent || '').trim()
    bootCache = raw ? JSON.parse(raw) : null
  } catch {
    bootCache = null
  }
  return bootCache
}

export function consumeBootWebsiteShell() {
  const boot = readBootPayload()
  if (!boot?.website_shell) return null
  const value = boot.website_shell
  boot.website_shell = null
  return value
}

export function consumeBootWebPage(route) {
  const boot = readBootPayload()
  const key = normalizeBootRoute(route)
  if (!boot?.web_page || !(key in boot.web_page)) return null
  const value = boot.web_page[key]
  delete boot.web_page[key]
  return value
}

export function consumeBootIndustry(slug) {
  const boot = readBootPayload()
  const key = String(slug || '').trim().toLowerCase()
  if (!boot?.industry || !(key in boot.industry)) return null
  const value = boot.industry[key]
  delete boot.industry[key]
  return value
}

export function getWebsiteShell() {
  const booted = consumeBootWebsiteShell()
  if (booted) return Promise.resolve(booted)
  return call('erpextra_website.erpextra_website.website_api.get_website_shell')
}

export function getWebPage(route, previewToken = '') {
  if (!previewToken) {
    const booted = consumeBootWebPage(route)
    if (booted) return Promise.resolve(booted)
  }
  const args = { route }
  if (previewToken) args.preview_token = previewToken
  return call('erpextra_website.erpextra_website.website_api.get_web_page', args)
}

export function getIndustryCatalog() {
  return call('erpextra_website.erpextra_website.industry_api.get_industry_catalog')
}

export function getIndustry(slug) {
  const booted = consumeBootIndustry(slug)
  if (booted) return Promise.resolve(booted)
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
