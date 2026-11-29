import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildDefaultBlockValues,
  createEmptyTableRow,
  parseSelectOptions,
  safeJsonParse,
  slugifyRoute,
} from './blockSchema.js'

test('parseSelectOptions splits newline options and strips blanks', () => {
  assert.deepEqual(parseSelectOptions('\nCore\nRecommended\n  Optional \n'), [
    'Core',
    'Recommended',
    'Optional',
  ])
  assert.deepEqual(parseSelectOptions(''), [])
})

test('buildDefaultBlockValues populates root fields and table arrays from Web Template schema', () => {
  const tpl = {
    name: 'Client Message',
    root_fields: [
      { fieldname: 'title', fieldtype: 'Data', default: 'Trusted' },
      { fieldname: 'count', fieldtype: 'Int', default: '5' },
      { fieldname: 'featured', fieldtype: 'Check', default: '1' },
      { fieldname: 'tone', fieldtype: 'Select', options: 'forest\nteal' },
    ],
    tables: [
      {
        fieldname: 'card',
        label: 'Card',
        fields: [
          { fieldname: 'client_name', fieldtype: 'Data' },
          { fieldname: 'rating', fieldtype: 'Int' },
        ],
      },
    ],
  }

  const vals = buildDefaultBlockValues(tpl)
  assert.equal(vals.title, 'Trusted')
  assert.equal(vals.count, 5)
  assert.equal(vals.featured, 1)
  assert.equal(vals.tone, 'forest')
  assert.deepEqual(vals.card, [])

  const row = createEmptyTableRow(tpl.tables[0], 1)
  assert.equal(row.idx, 1)
  assert.ok(row.name.length > 0)
  assert.equal(row.client_name, '')
  assert.equal(row.rating, 0)
})

test('safeJsonParse accepts objects and rejects primitives, arrays, and syntax errors', () => {
  assert.deepEqual(safeJsonParse('{"title":"Hello"}'), { ok: true, value: { title: 'Hello' } })
  assert.equal(safeJsonParse('[1,2,3]').ok, false)
  assert.equal(safeJsonParse('{bad json').ok, false)
})

test('slugifyRoute produces lowercase URL-safe slugs without leading/trailing slashes', () => {
  assert.equal(slugifyRoute('Security & Compliance!'), 'security-compliance')
  assert.equal(slugifyRoute('///About/Our Team///'), 'about/our-team')
  assert.equal(slugifyRoute('   '), '')
})
