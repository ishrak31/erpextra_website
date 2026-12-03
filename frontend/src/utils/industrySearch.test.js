import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  convertCurrencyAmount,
  findIndustries,
  formatCurrencyAmount,
  groupModulesByCategory,
  industryHref,
  matchedSynonym,
  normalizeTone,
  normalizeWhatsappInput,
  parseVideoSource,
} from './industrySearch.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const fixturesDir = path.resolve(__dirname, '../../../erpextra_website/seed_data')

const groups = JSON.parse(
  fs.readFileSync(path.join(fixturesDir, 'erpextra_industry_group.json'), 'utf8')
)
const industries = JSON.parse(
  fs.readFileSync(path.join(fixturesDir, 'erpextra_industry.json'), 'utf8')
)
const groupMap = Object.fromEntries(groups.map((g) => [g.slug, g]))

const flattened = industries.map((ind) => ({
  slug: ind.slug,
  title: ind.title,
  tagline: ind.tagline,
  has_page: ind.coverage !== 'Directory',
  synonyms: (ind.synonyms || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
  groupSlug: ind.industry_group,
  groupTitle: groupMap[ind.industry_group]?.title || '',
}))

test('findIndustries resolves everyday buyer synonyms accurately', () => {
  assert.equal(findIndustries(flattened, 'garments')[0]?.slug, 'rmg-apparel')
  assert.equal(findIndustries(flattened, 'chemist')[0]?.slug, 'pharmacy-chain')
  assert.equal(findIndustries(flattened, 'dsr')[0]?.slug, 'fmcg-distribution')
  assert.equal(findIndustries(flattened, 'flat booking')[0]?.slug, 'real-estate-developer')
  assert.equal(findIndustries(flattened, 'nonexistent-xyz-sector').length, 0)
})

test('industryHref links all 48 configured/flagship pages to /industries/:slug and directory drafts to demo request', () => {
  for (const ind of flattened) {
    assert.equal(industryHref(ind), `/industries/${ind.slug}`)
  }

  assert.equal(
    industryHref({ slug: 'future-draft-sector', has_page: false }),
    '/request-a-demo?industry=future-draft-sector'
  )
  assert.equal(industryHref(null), '/industries')
})

test('normalizeTone falls back to forest for unknown tones', () => {
  assert.equal(normalizeTone('teal'), 'teal')
  assert.equal(normalizeTone('unknown-color'), 'forest')
})

test('matchedSynonym surfaces synonym only when title itself did not match', () => {
  const rmg = flattened.find((i) => i.slug === 'rmg-apparel')
  const pharmacy = flattened.find((i) => i.slug === 'pharmacy-chain')

  assert.equal(matchedSynonym(rmg, 'garments'), 'garments')
  assert.equal(matchedSynonym(rmg, 'rmg'), '')
  assert.equal(matchedSynonym(pharmacy, 'chemist'), 'chemist')
  assert.equal(matchedSynonym(pharmacy, 'pharmacy'), '')
})

test('groupModulesByCategory groups modules into Core Modules, Add-Ons, and Industries', () => {
  const sample = [
    { name: 'Finance & Accounting', module_type: 'Core Module' },
    { name: 'Supply Chain', module_type: 'Operational' },
    { name: 'POS & Retail', module_type: 'Industry' },
  ]
  const grouped = groupModulesByCategory(sample)
  assert.deepEqual(
    grouped.map((g) => [g.label, g.modules.map((m) => m.name)]),
    [
      ['Core Modules', ['Finance & Accounting']],
      ['Add-Ons', ['Supply Chain']],
      ['Industries', ['POS & Retail']],
    ]
  )
})

test('parseVideoSource supports YouTube, Vimeo, direct video files, and rejects unsafe URLs', () => {
  const yt = parseVideoSource('https://youtu.be/gNvg21ZUn6c?list=PL123')
  assert.equal(yt.kind, 'youtube')
  assert.equal(yt.id, 'gNvg21ZUn6c')
  assert.match(yt.embedUrl, /youtube-nocookie\.com\/embed\/gNvg21ZUn6c/)

  const ytWatch = parseVideoSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5s')
  assert.equal(ytWatch.kind, 'youtube')
  assert.equal(ytWatch.id, 'dQw4w9WgXcQ')

  const vimeo = parseVideoSource('https://vimeo.com/123456789')
  assert.equal(vimeo.kind, 'vimeo')
  assert.equal(vimeo.id, '123456789')

  const mp4 = parseVideoSource('/files/stage-walkthrough.mp4')
  assert.equal(mp4.kind, 'file')
  assert.equal(mp4.src, '/files/stage-walkthrough.mp4')

  assert.equal(parseVideoSource('javascript:alert(1)').kind, 'none')
  assert.equal(parseVideoSource('').kind, 'none')
})

test('normalizeWhatsappInput validates country code + subscriber digits cleanly', () => {
  const bd = normalizeWhatsappInput('+880', '01712-345678')
  assert.equal(bd.ok, true)
  assert.equal(bd.formatted, '+880 1712345678')

  const dedup = normalizeWhatsappInput('+880', '+8801819000111')
  assert.equal(dedup.ok, true)
  assert.equal(dedup.formatted, '+880 1819000111')

  assert.equal(normalizeWhatsappInput('+880', '123').ok, false)
  assert.equal(normalizeWhatsappInput('+880', 'abc1234567').ok, false)
})

test('convertCurrencyAmount and formatCurrencyAmount convert multi-currency pricing cleanly', () => {
  const rates = { USD: 1, BDT: 120, EUR: 0.9 }
  assert.equal(convertCurrencyAmount(1000, 'USD', 'BDT', rates), 120000)
  assert.equal(convertCurrencyAmount(1000, 'USD', 'EUR', rates), 900)
  assert.equal(formatCurrencyAmount(120000.4, '৳', 'BDT'), '৳ 120,000')
  assert.equal(formatCurrencyAmount(900.5, '€', 'EUR'), '€ 900.5')
})
