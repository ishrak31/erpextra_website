/** Pure helpers for schema-driven Web Template block editing (unit-tested with Vitest). */

export function parseSelectOptions(optionsStr) {
  if (!optionsStr) return []
  return String(optionsStr)
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function randomRowId() {
  return Math.random().toString(36).slice(2, 10)
}

export function defaultValueForField(field) {
  if (field.default !== undefined && field.default !== '') {
    if (field.fieldtype === 'Check') return field.default === '1' || field.default === 1 || field.default === true ? 1 : 0
    if (field.fieldtype === 'Int') return Number(field.default) || 0
    return field.default
  }
  if (field.fieldtype === 'Check') return 0
  if (field.fieldtype === 'Int') return 0
  if (field.fieldtype === 'Select') {
    const opts = parseSelectOptions(field.options)
    return opts[0] || ''
  }
  return ''
}

export function createEmptyTableRow(tableSpec, idx = 1) {
  const row = { idx, name: randomRowId() }
  for (const field of tableSpec?.fields || []) {
    row[field.fieldname] = defaultValueForField(field)
  }
  return row
}

export function buildDefaultBlockValues(template) {
  const values = {}
  if (!template) return values
  for (const field of template.root_fields || []) {
    values[field.fieldname] = defaultValueForField(field)
  }
  for (const table of template.tables || []) {
    values[table.fieldname] = []
  }
  return values
}

export function safeJsonParse(raw) {
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Block values must be a JSON object ({ ... }).' }
    }
    return { ok: true, value: parsed }
  } catch (err) {
    return { ok: false, error: err.message || 'Invalid JSON syntax.' }
  }
}

export function slugifyRoute(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9/]+/g, '-')
    .replace(/\/+/g, '/')
    .replace(/^-+|-+$|^\/+|\/+$/g, '')
    .slice(0, 120)
}
