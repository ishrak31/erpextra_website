import webPagesSeed from '../../../erpextra_website/seed_data/web_page.json' with { type: 'json' }
import industryGroupsSeed from '../../../erpextra_website/seed_data/erpextra_industry_group.json' with { type: 'json' }
import industriesSeed from '../../../erpextra_website/seed_data/erpextra_industry.json' with { type: 'json' }
import demoModulesSeed from '../../../erpextra_website/seed_data/eppextra_modules_for_demo.json' with { type: 'json' }

const PAGE_COVERAGE = new Set(['Flagship', 'Configured'])
const RELEVANCE_RANK = { Core: 0, Recommended: 1, Optional: 2 }
const MODULE_TYPE_RANK = { 'Core Module': 0, Operational: 1, Industry: 2 }
const MAX_RELATED = 4
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const DIAL_CODE_RE = /^\+\d{1,4}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const VALID_COMPANY_SIZES = new Set(['', '1-25', '26-100', '101-500', '500+'])

const DEFAULT_NAV_LINKS = [
  { label: 'Platform', url: '/platform', open_in_new_tab: false },
  { label: 'Industries', url: '/industries', open_in_new_tab: false },
  { label: 'Modules', url: '/modules', open_in_new_tab: false },
  { label: 'How We Work', url: '/how-we-work', open_in_new_tab: false },
  { label: 'Clients', url: '/clients', open_in_new_tab: false },
  { label: 'Partners', url: '/partners', open_in_new_tab: false },
  { label: 'Resources', url: '/resources', open_in_new_tab: false },
]

const DEFAULT_FOOTER_ITEMS = [
  { label: 'Platform', url: '/platform', parent_label: 'Features' },
  { label: 'Modules', url: '/modules', parent_label: 'Features' },
  { label: 'Industries', url: '/industries', parent_label: 'Features' },
  { label: 'How We Work', url: '/how-we-work', parent_label: 'Company' },
  { label: 'Clients', url: '/clients', parent_label: 'Company' },
  { label: 'Partners', url: '/partners', parent_label: 'Company' },
  { label: 'Resources', url: '/resources', parent_label: 'Company' },
]

const DEFAULT_NAVBAR = {
  brand_name: 'ERPEXTRA',
  contact_text: 'Contact Us',
  contact_url: '/request-a-demo',
  demo_text: 'Request Demo',
  demo_url: '/request-a-demo',
}

const DEFAULT_FOOTER = {
  company_name: 'ERPEXTRA',
  short_description: 'One system for finance, supply chain, sales, and service.',
  company_email: 'info@erpextra.com',
  company_phone_number: '+880 1700 000 000',
  privacy_policy_url: '/privacy-policy',
  terms_of_service_url: '/privacy-policy',
  copyright_message: '© 2026 ERPEXTRA. All rights reserved.',
}

const FALLBACK_USD_RATES = {
  USD: 1.0,
  BDT: 122.0,
  EUR: 0.92,
  GBP: 0.79,
  AED: 3.67,
  SAR: 3.75,
  INR: 84.5,
  SGD: 1.34,
  MYR: 4.45,
  AUD: 1.54,
  CAD: 1.4,
  CHF: 0.88,
  CNY: 7.25,
  JPY: 153.0,
}

const CURRENCY_SYMBOL_FALLBACKS = {
  USD: '$',
  BDT: '৳',
  EUR: '€',
  GBP: '£',
  AED: 'د.إ',
  SAR: '﷼',
  INR: '₹',
  SGD: 'S$',
  MYR: 'RM',
  AUD: 'A$',
  CAD: 'C$',
  CHF: 'CHF',
  CNY: '¥',
  JPY: '¥',
}

const PRIORITY_CURRENCIES = ['USD', 'BDT', 'EUR', 'GBP', 'AED', 'INR', 'AUD', 'CHF', 'CNY', 'JPY']

let cachedFxSnapshot = null
let cachedFxExpiresAt = 0
const FX_TTL_MS = 6 * 60 * 60 * 1000

function parseJsonField(value) {
  if (!value) return {}
  if (typeof value === 'object') return value
  try {
    return JSON.parse(value)
  } catch {
    return {}
  }
}

function splitSynonyms(value) {
  if (!value) return []
  const seen = new Set()
  const result = []
  for (const raw of String(value).split(/[,\n]/)) {
    const term = raw.trim().replace(/\s+/g, ' ').toLowerCase()
    if (term && !seen.has(term)) {
      seen.add(term)
      result.push(term)
    }
  }
  return result
}

function splitList(value) {
  return String(value || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
}

function isValidSlug(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 80 && SLUG_RE.test(value)
}

function industryCard(row) {
  return {
    slug: row.slug,
    title: row.title,
    tagline: row.tagline || '',
    coverage: row.coverage,
    has_page: PAGE_COVERAGE.has(row.coverage),
    synonyms: splitSynonyms(row.synonyms),
  }
}

function getWebsiteShell() {
  return {
    navbar: { ...DEFAULT_NAVBAR },
    footer: { ...DEFAULT_FOOTER },
    nav_links: DEFAULT_NAV_LINKS.map((item) => ({ ...item })),
    footer_items: DEFAULT_FOOTER_ITEMS.map((item) => ({ ...item })),
    brand_html: null,
    copyright: null,
    site_settings: {
      enable_chatbot: true,
      default_meta_image: '',
      social_links: {
        linkedin: '',
        twitter: '',
        youtube: '',
        facebook: '',
        github: '',
      },
    },
  }
}

function getWebPage(args = {}) {
  const rawRoute = args?.route
  const normalized =
    !rawRoute || rawRoute === '/' || rawRoute === ''
      ? 'erpextra'
      : String(rawRoute).replace(/^\/+|\/+$/g, '')

  const doc =
    webPagesSeed.find((p) => p.route === normalized && Boolean(p.published)) ||
    webPagesSeed.find((p) => p.name === normalized && Boolean(p.published))

  if (!doc) {
    throw new Error(`Page not found: ${normalized}`)
  }

  const blocks = []
  for (const block of doc.page_blocks || []) {
    if (block.hide_block) continue
    blocks.push({
      web_template: block.web_template,
      values: parseJsonField(block.web_template_values),
      css_class: block.css_class,
      section_id: block.section_id,
      add_container: block.add_container,
      add_top_padding: block.add_top_padding,
      add_bottom_padding: block.add_bottom_padding,
      add_border_at_top: block.add_border_at_top,
      add_border_at_bottom: block.add_border_at_bottom,
      add_shade: block.add_shade,
      add_background_image: block.add_background_image,
      background_image: block.background_image,
    })
  }

  return {
    name: doc.name,
    title: doc.title,
    route: doc.route,
    published: Boolean(doc.published),
    is_preview: false,
    meta_title: doc.meta_title,
    meta_description: doc.meta_description,
    meta_image: doc.meta_image,
    blocks,
  }
}

function getIndustryCatalog() {
  const groups = [...industryGroupsSeed].sort(
    (a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999) || String(a.title).localeCompare(String(b.title))
  )
  const publishedIndustries = industriesSeed
    .filter((row) => Boolean(row.published))
    .sort(
      (a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999) || String(a.title).localeCompare(String(b.title))
    )

  const byGroup = new Map()
  for (const row of publishedIndustries) {
    if (!byGroup.has(row.industry_group)) byGroup.set(row.industry_group, [])
    byGroup.get(row.industry_group).push(industryCard(row))
  }

  const result = []
  for (const group of groups) {
    const items = byGroup.get(group.name)
    if (!items || !items.length) continue
    result.push({
      slug: group.slug,
      title: group.title,
      tone: group.tone || 'forest',
      description: group.description || '',
      industries: items,
    })
  }

  return {
    groups: result,
    total: result.reduce((sum, g) => sum + g.industries.length, 0),
  }
}

function resolveIndustryModules(rows = []) {
  const detailsByName = new Map(demoModulesSeed.map((m) => [m.name, m]))
  const resolved = []

  for (const row of rows) {
    if (!row?.module) continue
    const info = detailsByName.get(row.module)
    if (!info) continue
    resolved.push({
      module: info.name,
      module_name: info.module_name || info.name,
      module_type: info.module_type || '',
      relevance: row.relevance,
      why: row.why || '',
      module_price: info.module_price || 0,
      implementation_cost: info.implementation_cost || 0,
      implementation_days: info.implementation_duration || 0,
      currency: info.pricing_currency || 'USD',
    })
  }

  resolved.sort((a, b) => (RELEVANCE_RANK[a.relevance] ?? 99) - (RELEVANCE_RANK[b.relevance] ?? 99))
  return resolved
}

function relatedIndustries(doc) {
  const peers = industriesSeed
    .filter((r) => Boolean(r.published) && r.industry_group === doc.industry_group && r.name !== doc.name)
    .sort(
      (a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999) || String(a.title).localeCompare(String(b.title))
    )
    .map(industryCard)

  peers.sort((a, b) => Number(!a.has_page) - Number(!b.has_page))
  return peers.slice(0, MAX_RELATED)
}

function getIndustry(args = {}) {
  const slug = String(args?.slug ?? args?.industry_id ?? '').trim().toLowerCase()
  if (!isValidSlug(slug)) {
    throw new Error('Industry not found')
  }

  const doc = industriesSeed.find((r) => (r.name === slug || r.slug === slug) && Boolean(r.published))
  if (!doc) {
    throw new Error('Industry not found')
  }

  const group = industryGroupsSeed.find((g) => g.name === doc.industry_group) || {}
  const firstVideoStep = (doc.flow_steps || []).find((r) => String(r.video_url || '').trim())
  const flowVideoUrl =
    String(doc.flow_video_url || '').trim() || String(firstVideoStep?.video_url || '').trim()
  const flowVideoDuration =
    String(doc.flow_video_duration || '').trim() || String(firstVideoStep?.video_duration || '').trim()

  return {
    industry: {
      slug: doc.slug,
      title: doc.title,
      tagline: doc.tagline || '',
      summary: doc.summary || '',
      coverage: doc.coverage,
      has_page: PAGE_COVERAGE.has(doc.coverage),
      flow_video_url: flowVideoUrl,
      flow_video_duration: flowVideoDuration,
      meta_title: doc.meta_title || `${doc.title} ERP | ERPExtra`,
      meta_description: doc.meta_description || doc.tagline || '',
      group: {
        slug: group.slug || '',
        title: group.title || '',
        tone: group.tone || 'forest',
      },
    },
    challenges: (doc.challenges || []).map((r) => ({
      challenge: r.challenge,
      solution: r.solution,
    })),
    modules: resolveIndustryModules(doc.modules || []),
    flow_steps: (doc.flow_steps || []).map((r) => ({
      title: r.step_title,
      module: r.module || '',
      documents: splitList(r.documents),
      detail: r.detail || '',
      video_url: String(r.video_url || '').trim(),
      video_duration: String(r.video_duration || '').trim(),
    })),
    kpis: (doc.kpis || []).map((r) => ({
      label: r.kpi_label,
      sample_value: r.sample_value || '',
      unit: r.unit || '',
      description: r.description || '',
    })),
    faqs: (doc.faqs || []).map((r) => ({
      question: r.question,
      answer: r.answer,
    })),
    related: relatedIndustries(doc),
  }
}

function getDemoModules() {
  const sorted = [...demoModulesSeed].sort((a, b) => {
    const rankDiff = (MODULE_TYPE_RANK[a.module_type] ?? 99) - (MODULE_TYPE_RANK[b.module_type] ?? 99)
    if (rankDiff !== 0) return rankDiff
    return String(a.module_name || a.name).toLowerCase().localeCompare(String(b.module_name || b.name).toLowerCase())
  })

  return sorted.map((m) => ({
    name: m.name,
    module_name: m.module_name || m.name,
    module_type: m.module_type || '',
    module_price: m.module_price || 0,
    implementation_cost: m.implementation_cost || 0,
    implementation_duration: m.implementation_duration || 0,
    pricing_currency: m.pricing_currency || 'USD',
  }))
}

function getIndustryMatrix() {
  const modules = getDemoModules().map((m) => ({
    module: m.name,
    module_name: m.module_name,
    module_type: m.module_type,
  }))

  const groupsByName = new Map(industryGroupsSeed.map((g) => [g.name, g]))
  const published = industriesSeed.filter((r) => Boolean(r.published))

  const sortedIndustries = [...published].sort((a, b) => {
    const ga = groupsByName.get(a.industry_group)?.sort_order ?? 999
    const gb = groupsByName.get(b.industry_group)?.sort_order ?? 999
    if (ga !== gb) return ga - gb
    const sa = a.sort_order ?? 0
    const sb = b.sort_order ?? 0
    if (sa !== sb) return sa - sb
    return String(a.title).toLowerCase().localeCompare(String(b.title).toLowerCase())
  })

  const rows = []
  for (const ind of sortedIndustries) {
    const modRows = ind.modules || []
    if (!modRows.length) continue
    const cells = {}
    for (const row of modRows) {
      if (row.module && row.relevance) {
        cells[row.module] = row.relevance
      }
    }
    if (!Object.keys(cells).length) continue
    const group = groupsByName.get(ind.industry_group)
    rows.push({
      slug: ind.slug,
      title: ind.title,
      coverage: ind.coverage,
      has_page: PAGE_COVERAGE.has(ind.coverage),
      group_slug: group?.slug || '',
      group_title: group?.title || '',
      cells,
    })
  }

  return { modules, rows }
}

async function getUsdFxSnapshot() {
  const now = Date.now()
  if (cachedFxSnapshot && now < cachedFxExpiresAt) {
    return cachedFxSnapshot
  }

  const rates = { ...FALLBACK_USD_RATES }
  let source = 'fallback'
  let updatedAt = ''

  if (typeof fetch === 'function') {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timer = controller ? setTimeout(() => controller.abort(), 3500) : null
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD', {
        signal: controller?.signal,
      })
      if (res.ok) {
        const payload = await res.json()
        if (payload?.rates && typeof payload.rates === 'object' && Number(payload.rates.USD) > 0) {
          for (const [code, val] of Object.entries(payload.rates)) {
            const num = Number(val)
            if (Number.isFinite(num) && num > 0) {
              rates[String(code).toUpperCase()] = num
            }
          }
          rates.USD = 1.0
          source = 'live'
          updatedAt = String(payload.time_last_update_utc || '')
        }
      }
    } catch {
      // Offline or blocked; fallback rates remain authoritative.
    } finally {
      if (timer) clearTimeout(timer)
    }
  }

  cachedFxSnapshot = { base: 'USD', source, updated_at: updatedAt, rates }
  cachedFxExpiresAt = now + FX_TTL_MS
  return cachedFxSnapshot
}

function buildCurrencyList(rates) {
  const codes = Object.keys(CURRENCY_SYMBOL_FALLBACKS).filter((code) => code in rates)
  codes.sort((a, b) => {
    const ia = PRIORITY_CURRENCIES.indexOf(a)
    const ib = PRIORITY_CURRENCIES.indexOf(b)
    const ra = ia === -1 ? PRIORITY_CURRENCIES.length : ia
    const rb = ib === -1 ? PRIORITY_CURRENCIES.length : ib
    if (ra !== rb) return ra - rb
    return a.localeCompare(b)
  })
  return codes.map((code) => ({
    name: code,
    symbol: CURRENCY_SYMBOL_FALLBACKS[code] || code,
  }))
}

async function getCurrencyRates() {
  const snapshot = await getUsdFxSnapshot()
  const currencies = buildCurrencyList(snapshot.rates)
  const filteredRates = {}
  for (const c of currencies) {
    filteredRates[c.name] = snapshot.rates[c.name]
  }
  filteredRates.USD = 1.0

  return {
    base: 'USD',
    source: snapshot.source,
    updated_at: snapshot.updated_at,
    currencies,
    rates: filteredRates,
  }
}

async function getEnabledCurrencies() {
  const snapshot = await getUsdFxSnapshot()
  return buildCurrencyList(snapshot.rates)
}

async function getYoutubeVideoMetadata(args = {}) {
  const rawUrl = String(args?.video_url || '').trim()
  const rawId = String(args?.video_id || '').trim()
  const match = rawUrl.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/)
  const videoId = rawId || (match ? match[1] : '')
  if (!videoId) {
    return { ok: false, error: 'invalid_video_url' }
  }
  return { ok: false, error: 'missing_api_key', video_id: videoId }
}

function parseStringList(raw) {
  if (!raw) return []
  let parts = []
  if (Array.isArray(raw)) {
    parts = raw.map((item) => String(item ?? '').trim())
  } else if (typeof raw === 'string') {
    const stripped = raw.trim()
    if (stripped.startsWith('[')) {
      try {
        const parsed = JSON.parse(stripped)
        parts = Array.isArray(parsed)
          ? parsed.map((item) => String(item ?? '').trim())
          : stripped.split(',').map((p) => p.trim())
      } catch {
        parts = stripped.split(',').map((p) => p.trim())
      }
    } else {
      parts = stripped.split(',').map((p) => p.trim())
    }
  }
  const seen = new Set()
  const unique = []
  for (const p of parts) {
    if (p && !seen.has(p)) {
      seen.add(p)
      unique.push(p)
    }
  }
  return unique
}

function formatDuration(totalDays) {
  if (totalDays <= 0) return '0 days'
  const weeks = Math.floor(totalDays / 7)
  const days = totalDays % 7
  const parts = []
  if (weeks) parts.push(`${weeks} week${weeks !== 1 ? 's' : ''}`)
  if (days) parts.push(`${days} day${days !== 1 ? 's' : ''}`)
  return parts.join(' ')
}

function formatMoney(amount, symbol, currency = 'USD') {
  const upper = String(currency || 'USD').toUpperCase()
  if (upper === 'JPY' || upper === 'KRW' || upper === 'BDT') {
    const rounded = Math.round(amount)
    return `${symbol} ${rounded.toLocaleString('en-US')}`
  }
  const roundedCents = Math.round(amount * 100) / 100
  if (Number.isInteger(roundedCents)) {
    return `${symbol} ${roundedCents.toLocaleString('en-US')}`
  }
  return `${symbol} ${roundedCents.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function normalizeWhatsapp(countryCode, whatsappNumber) {
  const rawNum = String(whatsappNumber || '').trim()
  if (!rawNum) return ''

  let rawCode = String(countryCode || '').trim()
  if (rawCode && !rawCode.startsWith('+')) {
    rawCode = `+${rawCode.replace(/[^0-9]/g, '')}`
  }
  if (rawCode && !DIAL_CODE_RE.test(rawCode)) {
    throw new Error('Select a valid country dial code (e.g. +880).')
  }

  let subscriber = ''
  if (rawNum.startsWith('+')) {
    const digitsAll = rawNum.replace(/[^0-9]/g, '')
    const codeDigits = rawCode.replace(/^\+/, '')
    if (codeDigits && digitsAll.startsWith(codeDigits) && digitsAll.length > codeDigits.length + 5) {
      subscriber = digitsAll.slice(codeDigits.length).replace(/^0+/, '')
    } else {
      if (digitsAll.length < 7 || digitsAll.length > 15) {
        throw new Error('Enter a valid WhatsApp number (7 to 15 digits).')
      }
      return `+${digitsAll}`
    }
  } else {
    subscriber = rawNum.replace(/[^0-9]/g, '')
    if (rawCode && subscriber.startsWith('0') && subscriber.length >= 7) {
      subscriber = subscriber.replace(/^0+/, '')
    }
  }

  if (subscriber.length < 6 || subscriber.length > 14) {
    throw new Error('Enter a valid WhatsApp number (6 to 14 digits).')
  }

  const prefix = rawCode || '+880'
  if (prefix.replace(/^\+/, '').length + subscriber.length > 15) {
    throw new Error('WhatsApp number exceeds international E.164 length.')
  }

  return `${prefix} ${subscriber}`
}

async function createTailoredDemo(args = {}) {
  const cleanEmail = String(args.email || '').trim()
  if (!cleanEmail || !EMAIL_RE.test(cleanEmail)) {
    throw new Error('A valid work email address is required.')
  }

  const cleanFullName = String(args.full_name || '').trim().replace(/\s+/g, ' ').slice(0, 140)
  const cleanCompany = String(args.company_name || '').trim().replace(/\s+/g, ' ').slice(0, 140)
  const cleanWhatsapp = normalizeWhatsapp(args.country_code, args.whatsapp_number)

  const requestedNames = parseStringList(args.items)
  if (!requestedNames.length) {
    throw new Error('Select at least one module to configure a tailored demo.')
  }

  const lookup = new Map()
  for (const mod of demoModulesSeed) {
    lookup.set(String(mod.name).toLowerCase(), mod)
    if (mod.module_name) {
      lookup.set(String(mod.module_name).toLowerCase(), mod)
    }
  }

  const matchedModules = []
  const seenIds = new Set()
  for (const reqName of requestedNames) {
    const mod = lookup.get(reqName.toLowerCase())
    if (mod && !seenIds.has(mod.name)) {
      seenIds.add(mod.name)
      matchedModules.push(mod)
    }
  }

  if (!matchedModules.length) {
    throw new Error('None of the selected modules could be verified.')
  }

  const baseCurrency = String(matchedModules[0].pricing_currency || 'USD').toUpperCase()
  const requestedCurrency = String(args.currency || baseCurrency).trim().toUpperCase()
  const fx = await getUsdFxSnapshot()
  const fromUsd = fx.rates[baseCurrency] || 1
  const toUsd = fx.rates[requestedCurrency]
  const effCurrency = toUsd && fromUsd ? requestedCurrency : baseCurrency
  const rate = toUsd && fromUsd ? toUsd / fromUsd : 1
  const symbol = CURRENCY_SYMBOL_FALLBACKS[effCurrency] || effCurrency

  const totalDays = matchedModules.reduce((sum, m) => sum + Number(m.implementation_duration || 0), 0)
  const baseModPrice = matchedModules.reduce((sum, m) => sum + Number(m.module_price || 0), 0)
  const baseImplCost = matchedModules.reduce((sum, m) => sum + Number(m.implementation_cost || 0), 0)

  const modPriceConverted = baseModPrice * rate
  const implCostConverted = baseImplCost * rate
  const grandTotal = modPriceConverted + implCostConverted

  const rawIndustry = String(args.industry || '').trim()
  let resolvedIndustrySlug = ''
  let resolvedIndustryLabel = ''
  if (rawIndustry) {
    const existing = industriesSeed.find(
      (i) => i.slug.toLowerCase() === rawIndustry.toLowerCase() || i.name.toLowerCase() === rawIndustry.toLowerCase()
    )
    if (existing) {
      resolvedIndustrySlug = existing.slug
      resolvedIndustryLabel = existing.title
    } else {
      resolvedIndustryLabel = rawIndustry.slice(0, 140)
    }
  }

  const rawSize = String(args.company_size || '').trim()
  const cleanSize = VALID_COMPANY_SIZES.has(rawSize) ? rawSize : ''
  const canonicalItems = matchedModules.map((m) => m.module_name || m.name).join(', ')
  const estimatedWeek = formatDuration(totalDays)
  const fmtModPrice = formatMoney(modPriceConverted, symbol, effCurrency)
  const fmtImplCost = formatMoney(implCostConverted, symbol, effCurrency)
  const fmtTotal = formatMoney(grandTotal, symbol, effCurrency)
  const refCode = `EST-${Date.now().toString(36).toUpperCase().slice(-6)}`

  return {
    name: refCode,
    status: 'Instant Estimate',
    full_name: cleanFullName,
    company_name: cleanCompany,
    whatsapp_number: cleanWhatsapp,
    industry: resolvedIndustrySlug,
    industry_label: resolvedIndustryLabel,
    company_size: cleanSize,
    items: canonicalItems,
    total_items: matchedModules.length,
    estimated_week: estimatedWeek,
    estimated_module_price: fmtModPrice,
    estimated_implementation_cost: fmtImplCost,
    currency: effCurrency,
    total: fmtTotal,
  }
}

function createContactRecord(args = {}) {
  let payload = args?.data ?? args
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload)
    } catch {
      throw new Error('Invalid contact payload.')
    }
  }
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid contact payload.')
  }

  const workEmail = String(payload.work_email || '').trim()
  if (!workEmail || !EMAIL_RE.test(workEmail)) {
    throw new Error('Please enter a valid work email address.')
  }

  const firstName = String(payload.first_name || '').trim().slice(0, 140)
  const lastName = String(payload.last_name || '').trim().slice(0, 140)
  const company = String(payload.company || '').trim().slice(0, 140)
  const subject = String(payload.subject || 'ERPExtra Inquiry').trim().slice(0, 500)
  const message = String(payload.message || '').trim().slice(0, 5000)
  const queryLabels = {
    general: 'General Inquiry',
    demo: 'Request Demo',
    support: 'Support',
  }
  const category = queryLabels[payload.query_type] || String(payload.query_type || 'General Inquiry')

  const bodyLines = [
    `Category: ${category}`,
    `Name: ${[firstName, lastName].filter(Boolean).join(' ') || '—'}`,
    `Work Email: ${workEmail}`,
    company ? `Company: ${company}` : null,
    '',
    message,
  ].filter((line) => line !== null)

  const mailtoUrl = `mailto:${DEFAULT_FOOTER.company_email}?subject=${encodeURIComponent(
    `[${category}] ${subject}`
  )}&body=${encodeURIComponent(bodyLines.join('\n'))}`

  if (typeof window !== 'undefined' && window.location) {
    window.location.href = mailtoUrl
  }

  return {
    status: 'success',
    mode: 'mailto',
    mailto_url: mailtoUrl,
    recipient: DEFAULT_FOOTER.company_email,
    message: 'Email draft prepared in your mail client.',
  }
}

const STANDALONE_HANDLERS = {
  'erpextra_website.erpextra_website.website_api.get_website_shell': () => getWebsiteShell(),
  'erpextra_website.erpextra_website.website_api.get_web_page': (args) => getWebPage(args),
  'erpextra_website.erpextra_website.website_api.get_industry_details': (args) => getIndustry(args),
  'erpextra_website.erpextra_website.industry_api.get_industry_catalog': () => getIndustryCatalog(),
  'erpextra_website.erpextra_website.industry_api.get_industry': (args) => getIndustry(args),
  'erpextra_website.erpextra_website.industry_api.get_industry_matrix': () => getIndustryMatrix(),
  'erpextra_website.erpextra_website.industry_api.get_demo_modules': () => getDemoModules(),
  'erpextra_website.erpextra_website.api.get_currency_rates': () => getCurrencyRates(),
  'erpextra_website.erpextra_website.api.get_enabled_currencies': () => getEnabledCurrencies(),
  'erpextra_website.erpextra_website.api.get_youtube_video_metadata': (args) => getYoutubeVideoMetadata(args),
  'erpextra_website.erpextra_website.doctype.tailored_demo.tailored_demo.create_tailored_demo': (args) =>
    createTailoredDemo(args),
  'erpextra_website.erpextra_website.doctype.contact_us.contact_us.create_contact_record': (args) =>
    createContactRecord(args),
}

export async function invokeStandaloneMethod(method, args = {}) {
  const handler = STANDALONE_HANDLERS[method]
  if (!handler) {
    throw new Error(`Endpoint "${method}" requires a connected Frappe backend.`)
  }
  return handler(args)
}
