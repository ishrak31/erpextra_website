import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { buildWalkthroughNarrative } from './industryWalkthrough.js'

const industries = JSON.parse(
  await readFile(new URL('../../../erpextra_website/seed_data/erpextra_industry.json', import.meta.url), 'utf8')
)

test('builds a 70–110 word editorial narrative for every seeded industry workflow', () => {
  const withWorkflow = industries.filter((industry) => industry.flow_steps?.length)

  assert.equal(withWorkflow.length, 48)
  for (const industry of withWorkflow) {
    const paragraphs = buildWalkthroughNarrative({
      summary: industry.summary,
      industryTitle: industry.title,
      steps: industry.flow_steps.map((step) => ({ title: step.step_title })),
    })
    const wordCount = paragraphs
      .flat()
      .map((part) => part.text)
      .join('')
      .trim()
      .split(/\s+/).length

    assert.equal(paragraphs.length, 2, industry.slug)
    assert.ok(wordCount >= 70 && wordCount <= 110, `${industry.slug} has ${wordCount} words`)
    assert.ok(paragraphs.flat().some((part) => part.emphasis), `${industry.slug} has no highlighted milestones`)
  }
})
