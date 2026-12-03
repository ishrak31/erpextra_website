import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import {
  DEFAULT_WALKTHROUGH_VIDEO_URL,
  MODULE_SHOWCASE_OVERRIDES,
  getModuleShowcaseData,
  tagList,
} from './moduleShowcaseContent.js'

const require = createRequire(import.meta.url)
const webPagesSeed = require('../../../../erpextra_website/seed_data/web_page.json')

test('all 24 seeded Module Suite cards resolve rich editorial paragraphs and default walkthrough video', () => {
  const modulesPage = webPagesSeed.find((page) => page.route === 'modules')
  assert.ok(modulesPage, 'modules page exists in seed data')

  const suiteBlocks = modulesPage.page_blocks.filter(
    (block) => block.web_template === 'Modules Cards Section'
  )
  assert.equal(suiteBlocks.length, 4)

  let totalCards = 0
  for (const block of suiteBlocks) {
    const values = JSON.parse(block.web_template_values)
    for (const [idx, card] of values.section_cards.entries()) {
      totalCards += 1
      assert.ok(
        MODULE_SHOWCASE_OVERRIDES[card.card_title],
        `Expected dedicated editorial copy for "${card.card_title}"`
      )

      const showcase = getModuleShowcaseData(card, idx, values.section_cards.length)
      assert.equal(showcase.title, card.card_title)
      assert.ok(showcase.paragraphs.length >= 3, `${card.card_title} should provide 3 narrative paragraphs`)

      for (const paragraph of showcase.paragraphs) {
        assert.ok(paragraph.length >= 80, `${card.card_title} paragraph should be substantive`)
        assert.ok(!/will appear here|will be added here|placeholder/i.test(paragraph))
      }

      for (const feature of showcase.features) {
        assert.ok(feature.description.length >= 40)
        assert.ok(!/will appear here|will be added here|placeholder/i.test(feature.description))
      }

      assert.equal(showcase.video.hasVideo, true)
      assert.equal(showcase.video.url, DEFAULT_WALKTHROUGH_VIDEO_URL)
      assert.equal(showcase.video.isDefaultWalkthrough, true)
    }
  }

  assert.equal(totalCards, 24)
})

test('CMS custom video URL and custom prose fields take precedence over defaults', () => {
  const customCard = {
    card_title: 'Custom Treasury Suite',
    card_desc: 'Cash pooling, FX hedging, and intercompany liquidity forecasting.',
    card_tags: 'Cash Pool, FX Hedge',
    card_overview: 'Custom overview from CMS.',
    business_purpose: 'Custom business purpose from CMS.',
    video_url: 'https://youtu.be/dQw4w9WgXcQ',
    video_duration: '04:15',
  }

  const showcase = getModuleShowcaseData(customCard, 0, 1)
  assert.equal(showcase.overview, 'Custom overview from CMS.')
  assert.equal(showcase.businessPurpose, 'Custom business purpose from CMS.')
  assert.equal(showcase.video.url, 'https://youtu.be/dQw4w9WgXcQ')
  assert.equal(showcase.video.isDefaultWalkthrough, false)
  assert.equal(showcase.video.duration, '04:15')
  assert.deepEqual(tagList('GL, AR/AP , , Bank Recon '), ['GL', 'AR/AP', 'Bank Recon'])
})
