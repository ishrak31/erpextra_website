const VALID_TONES = new Set([
  'forest',
  'teal',
  'ocean',
  'clay',
  'plum',
  'amber',
  'slate',
  'olive',
])

export function normalizeTone(tone) {
  return VALID_TONES.has(tone) ? tone : 'forest'
}

export const MODULE_CATEGORIES = [
  {
    key: 'core',
    label: 'Core Modules',
    shortLabel: 'Core',
    phaseLabel: 'Phase 1 · Core Modules',
    description: 'Foundational finance, inventory, purchasing, sales, and HR ledger.',
  },
  {
    key: 'adhoc',
    label: 'Add-Ons',
    shortLabel: 'Add-Ons',
    phaseLabel: 'Phase 2 · Add-Ons',
    description: 'Add-on operational capabilities activated on demand as scope grows.',
  },
  {
    key: 'industries',
    label: 'Industries',
    shortLabel: 'Industries',
    phaseLabel: 'Phase 3 · Industries',
    description: 'Sector-specific workflows for specialized front-line operations.',
  },
]

export function resolveModuleCategoryKey(moduleType) {
  const raw = String(moduleType || '').trim().toLowerCase()
  if (raw === 'core module' || raw === 'core modules' || raw === 'core') {
    return 'core'
  }
  if (raw === 'industry' || raw === 'industries') {
    return 'industries'
  }
  return 'adhoc'
}

export function getModuleCategoryMeta(moduleType) {
  const key = resolveModuleCategoryKey(moduleType)
  return MODULE_CATEGORIES.find((c) => c.key === key) || MODULE_CATEGORIES[1]
}

export function groupModulesByCategory(modules, { includeEmpty = false } = {}) {
  const list = Array.isArray(modules) ? modules : []
  const buckets = {
    core: [],
    adhoc: [],
    industries: [],
  }

  for (const mod of list) {
    const key = resolveModuleCategoryKey(mod?.module_type)
    buckets[key].push(mod)
  }

  const groups = MODULE_CATEGORIES.map((cat) => ({
    ...cat,
    modules: buckets[cat.key],
  }))

  return includeEmpty ? groups : groups.filter((g) => g.modules.length > 0)
}

const YOUTUBE_URL_RE =
  /^https?:\/\/(?:(?:www|m)\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#/]|$)/i
const VIMEO_URL_RE = /^https?:\/\/(?:www\.)?(?:player\.)?vimeo\.com\/(?:video\/)?(\d+)(?:[?&#/]|$)/i
const DIRECT_VIDEO_RE = /^(?:https?:\/\/|\/)[^\s]+\.(?:mp4|webm|ogg|mov)(?:[?#].*)?$/i

export function parseVideoSource(rawUrl) {
  const url = String(rawUrl || '').trim()
  if (!url) return { kind: 'none' }

  const ytMatch = url.match(YOUTUBE_URL_RE)
  if (ytMatch) {
    const id = ytMatch[1]
    return {
      kind: 'youtube',
      id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
      watchUrl: `https://www.youtube.com/watch?v=${id}`,
    }
  }

  const vimeoMatch = url.match(VIMEO_URL_RE)
  if (vimeoMatch) {
    const id = vimeoMatch[1]
    return {
      kind: 'vimeo',
      id,
      embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1`,
      watchUrl: `https://vimeo.com/${id}`,
    }
  }

  if (DIRECT_VIDEO_RE.test(url)) {
    return {
      kind: 'file',
      src: url,
      watchUrl: url,
    }
  }

  return { kind: 'none' }
}

export const COUNTRY_DIAL_CODES = [
  { code: '+880', iso: 'BD', label: 'BD +880' },
  { code: '+1', iso: 'US', label: 'US/CA +1' },
  { code: '+44', iso: 'GB', label: 'UK +44' },
  { code: '+971', iso: 'AE', label: 'UAE +971' },
  { code: '+966', iso: 'SA', label: 'SA +966' },
  { code: '+65', iso: 'SG', label: 'SG +65' },
  { code: '+60', iso: 'MY', label: 'MY +60' },
  { code: '+91', iso: 'IN', label: 'IN +91' },
  { code: '+92', iso: 'PK', label: 'PK +92' },
  { code: '+974', iso: 'QA', label: 'QA +974' },
  { code: '+968', iso: 'OM', label: 'OM +968' },
  { code: '+965', iso: 'KW', label: 'KW +965' },
  { code: '+973', iso: 'BH', label: 'BH +973' },
  { code: '+61', iso: 'AU', label: 'AU +61' },
  { code: '+49', iso: 'DE', label: 'DE +49' },
  { code: '+33', iso: 'FR', label: 'FR +33' },
  { code: '+31', iso: 'NL', label: 'NL +31' },
  { code: '+41', iso: 'CH', label: 'CH +41' },
  { code: '+81', iso: 'JP', label: 'JP +81' },
  { code: '+82', iso: 'KR', label: 'KR +82' },
  { code: '+86', iso: 'CN', label: 'CN +86' },
  { code: '+852', iso: 'HK', label: 'HK +852' },
  { code: '+62', iso: 'ID', label: 'ID +62' },
  { code: '+66', iso: 'TH', label: 'TH +66' },
  { code: '+84', iso: 'VN', label: 'VN +84' },
  { code: '+63', iso: 'PH', label: 'PH +63' },
  { code: '+94', iso: 'LK', label: 'LK +94' },
  { code: '+977', iso: 'NP', label: 'NP +977' },
  { code: '+90', iso: 'TR', label: 'TR +90' },
  { code: '+20', iso: 'EG', label: 'EG +20' },
  { code: '+27', iso: 'ZA', label: 'ZA +27' },
  { code: '+234', iso: 'NG', label: 'NG +234' },
  { code: '+254', iso: 'KE', label: 'KE +254' },
]

export function normalizeWhatsappInput(countryCode, rawNumber) {
  const codeDigits = String(countryCode || '').replace(/[^0-9]/g, '')
  if (!codeDigits || codeDigits.length > 4) {
    return { ok: false, error: 'Enter a valid country code (e.g. +880).' }
  }
  const cleanCode = `+${codeDigits}`

  const trimmed = String(rawNumber || '').trim()
  if (!trimmed) {
    return { ok: false, error: 'Enter your WhatsApp number.' }
  }
  if (/[a-zA-Z]/.test(trimmed)) {
    return { ok: false, error: 'WhatsApp number should contain digits only.' }
  }

  let digits = trimmed.replace(/[^0-9]/g, '')
  if (trimmed.startsWith('+') && digits.startsWith(codeDigits) && digits.length > codeDigits.length + 5) {
    digits = digits.slice(codeDigits.length)
  }
  if (digits.startsWith('0') && digits.length >= 7) {
    digits = digits.replace(/^0+/, '')
  }

  if (digits.length < 6 || digits.length > 14 || codeDigits.length + digits.length > 15) {
    return { ok: false, error: 'Enter a valid WhatsApp number (6 to 14 digits).' }
  }

  return {
    ok: true,
    countryCode: cleanCode,
    localNumber: digits,
    formatted: `${cleanCode} ${digits}`,
  }
}

export function convertCurrencyAmount(amount, fromCurrency, toCurrency, rates) {
  const num = Number(amount) || 0
  if (num === 0) return 0
  const from = String(fromCurrency || 'USD').toUpperCase()
  const to = String(toCurrency || from).toUpperCase()
  if (from === to) return num
  const fromRate = Number(rates?.[from])
  const toRate = Number(rates?.[to])
  if (!Number.isFinite(fromRate) || !Number.isFinite(toRate) || fromRate <= 0 || toRate <= 0) {
    return num
  }
  return (num / fromRate) * toRate
}

export function formatCurrencyAmount(amount, symbol, currencyCode = 'USD') {
  const num = Number(amount) || 0
  const code = String(currencyCode || 'USD').toUpperCase()
  const sym = symbol || code
  if (num === 0) return `${sym} 0`
  const wholeOnly = code === 'JPY' || code === 'KRW' || code === 'BDT'
  const rounded = wholeOnly ? Math.round(num) : Math.round(num * 100) / 100
  return `${sym} ${rounded.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: wholeOnly ? 0 : 2,
  })}`
}


export function industryHref(industry) {
  if (!industry?.slug) return '/industries'
  if (industry.has_page) {
    return `/industries/${encodeURIComponent(industry.slug)}`
  }
  return `/request-a-demo?industry=${encodeURIComponent(industry.slug)}`
}

function normalizeQuery(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

function scoreIndustryMatch(item, query, queryTokens) {
  const title = (item.title || '').toLowerCase()
  const slug = (item.slug || '').toLowerCase()
  const tagline = (item.tagline || '').toLowerCase()
  const groupTitle = (item.groupTitle || '').toLowerCase()
  const synonyms = Array.isArray(item.synonyms) ? item.synonyms : []

  if (title === query || slug === query) return 100
  if (title.startsWith(query)) return 90
  if (synonyms.some((syn) => syn === query)) return 85
  if (synonyms.some((syn) => syn.startsWith(query))) return 78

  const titleWords = title.split(/[^a-z0-9]+/).filter(Boolean)
  if (titleWords.some((w) => w.startsWith(query))) return 72
  if (title.includes(query)) return 65
  if (synonyms.some((syn) => syn.includes(query))) return 58
  if (groupTitle.startsWith(query) || groupTitle.includes(query)) return 44
  if (tagline.includes(query)) return 36

  if (queryTokens.length > 1) {
    const haystack = `${title} ${synonyms.join(' ')} ${groupTitle} ${tagline}`
    if (queryTokens.every((tok) => haystack.includes(tok))) {
      return 30
    }
  }

  return 0
}

export function matchedSynonym(item, rawQuery) {
  const query = normalizeQuery(rawQuery)
  if (!query || !item) return ''
  const title = (item.title || '').toLowerCase()
  if (title.includes(query)) return ''
  const synonyms = Array.isArray(item.synonyms) ? item.synonyms : []
  return (
    synonyms.find((syn) => syn === query) ||
    synonyms.find((syn) => syn.startsWith(query)) ||
    synonyms.find((syn) => syn.includes(query)) ||
    ''
  )
}

export function findIndustries(items, rawQuery) {
  const list = Array.isArray(items) ? items : []
  const query = normalizeQuery(rawQuery)
  if (!query) return list

  const tokens = query.split(' ').filter(Boolean)
  const scored = []

  for (let idx = 0; idx < list.length; idx += 1) {
    const item = list[idx]
    const score = scoreIndustryMatch(item, query, tokens)
    if (score > 0) {
      scored.push({ item, score, idx })
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    if (Boolean(b.item.has_page) !== Boolean(a.item.has_page)) {
      return b.item.has_page ? 1 : -1
    }
    return a.idx - b.idx
  })

  return scored.map((entry) => entry.item)
}
