export function statNum(val, fallback) {
  const raw = val ?? fallback
  return String(raw).replace(/\+|%/g, '')
}

export function industryFilterKey(industry) {
  return (industry || 'General')
    .toLowerCase()
    .replace(/ \/ /g, '-')
    .replace(/\//g, '-')
    .replace(/ /g, '-')
    .replace(/&/g, 'and')
}

export function personInitials(name, secondFallback = 'L') {
  const parts = (name || 'Client').trim().split(/\s+/).filter(Boolean)
  const a = parts[0]?.[0] || 'C'
  const b = parts.length > 1 ? parts[1][0] : secondFallback
  return (a + b).toUpperCase()
}

export function featurePanelId(type) {
  return `panel-${type.replace(/ & /g, '-and-').replace(/ /g, '-').toLowerCase()}`
}

export function youtubeVideoId(url) {
  if (!url) return ''
  const cleaned = url
    .replace(/^https?:\/\/(www\.)?youtube\.com\/watch\?v=/, '')
    .replace(/^https?:\/\/(www\.)?youtube\.com\/shorts\//, '')
    .replace(/^https?:\/\/(www\.)?youtube\.com\/embed\//, '')
    .replace(/^https?:\/\/youtu\.be\//, '')
  return cleaned.split('&')[0].split('?')[0].split('/')[0].slice(0, 11)
}

export function getCsrfToken() {
  if (typeof window !== 'undefined' && window.csrf_token) {
    return window.csrf_token
  }
  const value = `; ${document.cookie}`
  for (const key of ['csrf_token', 'frappe_csrftoken']) {
    const parts = value.split(`; ${key}=`)
    if (parts.length === 2) return decodeURIComponent(parts.pop().split(';').shift())
  }
  return window.frappe?.csrf_token || ''
}

export function parseBulletLines(text) {
  if (!text) return []
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.startsWith('- ') || line.startsWith('* ')) return line.slice(2)
      return line
    })
}

export function formatStepNum(num, index) {
  const n = num ?? index + 1
  return String(n).padStart(2, '0')
}

export function simpleMarkdown(md) {
  if (!md) return ''
  return md
    .split(/\n\n+/)
    .map((block) => {
      const trimmed = block.trim()
      if (!trimmed) return ''
      return `<p>${trimmed.replace(/\n/g, '<br>')}</p>`
    })
    .join('')
}

/**
 * Normalize hardcoded erpextra.com URLs from CMS fixtures into clean SPA routes.
 */
export function normalizeInternalUrl(url) {
  const raw = String(url || '').trim()
  if (!raw || raw === '#') return ''
  const match = raw.match(/^https?:\/\/(?:www\.)?erpextra\.com(\/.*)?$/i)
  if (match) return match[1] || '/'
  return raw
}

export function isInternalRoute(url) {
  return typeof url === 'string' && url.startsWith('/') && !url.startsWith('//')
}

/**
 * Clean known minor copy typos coming from CMS fixtures without touching DB.
 */
export function sanitizeCopy(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .replace(/\?{2,}/g, '?')
    .replace(/\bExpart\b/g, 'Expert')
    .replace(/\bExprore\b/g, 'Explore')
    .replace(/\bGlobal React\b/gi, 'Global Reach')
    .trim()
}

export const ERP_CHECK_ICON = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`
