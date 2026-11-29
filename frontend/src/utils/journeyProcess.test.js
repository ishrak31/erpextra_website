import test from 'node:test'
import assert from 'node:assert/strict'
import {
  JOURNEY_TRACKS,
  normalizeTrackId,
  normalizeJourneySteps,
  resolveStepForTrack,
  parseStructuredMainPoints,
} from './journeyProcess.js'

test('normalizeTrackId resolves ready and custom aliases safely', () => {
  assert.equal(normalizeTrackId('ready'), 'ready')
  assert.equal(normalizeTrackId('Ready Modules'), 'ready')
  assert.equal(normalizeTrackId('path-01'), 'ready')
  assert.equal(normalizeTrackId('custom'), 'custom')
  assert.equal(normalizeTrackId('Custom Modules'), 'custom')
  assert.equal(normalizeTrackId('path-02'), 'custom')
  assert.equal(normalizeTrackId('unknown-value'), 'ready')
  assert.equal(normalizeTrackId(''), 'ready')
})

test('JOURNEY_TRACKS exposes Ready Modules and Custom Modules metadata', () => {
  assert.equal(JOURNEY_TRACKS.length, 2)
  assert.deepEqual(
    JOURNEY_TRACKS.map((t) => t.id),
    ['ready', 'custom']
  )
  for (const track of JOURNEY_TRACKS) {
    assert.ok(track.label)
    assert.ok(track.summary)
    assert.equal(track.pillars.length, 3)
  }
})

test('parseStructuredMainPoints handles multi-line Ready Modules and Custom Modules headings without orphaned bullets', () => {
  const legacySeedText = [
    'Ready Modules:',
    'Process mapping to standard features, gap identification, configuration list',
    'Custom Modules:',
    'Full BRD with data models, user stories, screen flows, and acceptance criteria',
    'Signed sign-off from your team before we proceed',
    'Revised project plan and timeline based on findings',
  ].join('\n')

  const parsed = parseStructuredMainPoints(legacySeedText)
  assert.deepEqual(parsed.ready, [
    'Process mapping to standard features, gap identification, configuration list',
  ])
  assert.deepEqual(parsed.custom, [
    'Full BRD with data models, user stories, screen flows, and acceptance criteria',
    'Signed sign-off from your team before we proceed',
    'Revised project plan and timeline based on findings',
  ])
})

test('normalizeJourneySteps differentiates Steps 02-07 and keeps Steps 01 & 08 shared even for legacy CMS rows', () => {
  const legacyCmsSteps = [
    {
      serial_number: 1,
      process_tags: 'All Projects',
      process_title: 'Discovery & Business Understanding',
      process_desc: 'We start by listening.',
      process_main_points: 'Stakeholder interviews with key department heads\nCurrent system and process documentation review',
    },
    {
      serial_number: 2,
      process_tags: 'Ready Modules, Custom Modules',
      process_title: 'GAP Analysis / Business Requirements Document',
      process_desc: 'This phase defines what will be built and how.',
      process_main_points:
        'Ready Modules:\nProcess mapping to standard features\nCustom Modules:\nFull BRD with data models',
    },
    {
      serial_number: 3,
      process_tags: 'All Projects',
      process_title: 'Design & Prototype',
      process_desc: 'Before development, your team reviews UI/UX.',
      process_main_points: 'Wireframes and UI mockups',
    },
    {
      serial_number: 4,
      process_tags: 'All Projects',
      process_title: 'Development & Configuration',
      process_desc: 'Structured sprints.',
      process_main_points: 'Agile 2-week sprints',
    },
    {
      serial_number: 5,
      process_tags: 'All Projects',
      process_title: 'Testing & User Acceptance Testing (UAT)',
      process_desc: 'Rigorous internal QA.',
      process_main_points: 'Comprehensive test case execution',
    },
    {
      serial_number: 6,
      process_tags: 'All Projects',
      process_title: 'Training & Change Management',
      process_desc: 'Role-based training.',
      process_main_points: 'Role-based training sessions',
    },
    {
      serial_number: 7,
      process_tags: 'All Projects',
      process_title: 'Go Live',
      process_desc: 'Launch day is carefully planned.',
      process_main_points: 'Go-live readiness checklist sign-off',
    },
    {
      serial_number: 8,
      process_tags: 'Ongoing',
      process_title: 'Post-Go-Live Support & Evolution',
      process_desc: 'Long-term partner.',
      process_main_points: 'Tiered support plans',
    },
  ]

  const steps = normalizeJourneySteps(legacyCmsSteps)
  assert.equal(steps.length, 8)

  assert.equal(steps[0].scope, 'shared')
  assert.equal(steps[7].scope, 'shared')

  for (let i = 1; i <= 6; i += 1) {
    assert.equal(steps[i].scope, 'track', `Step ${i + 1} should be track-differentiated`)
    const readyView = resolveStepForTrack(steps[i], 'ready')
    const customView = resolveStepForTrack(steps[i], 'custom')

    assert.notEqual(readyView.title, customView.title, `Step ${i + 1} titles should differ by track`)
    assert.notEqual(readyView.desc, customView.desc, `Step ${i + 1} descriptions should differ by track`)
    assert.ok(readyView.points.length >= 3, `Step ${i + 1} ready points should be populated`)
    assert.ok(customView.points.length >= 3, `Step ${i + 1} custom points should be populated`)
    assert.ok(readyView.gate, `Step ${i + 1} ready exit gate should be populated`)
    assert.ok(customView.gate, `Step ${i + 1} custom exit gate should be populated`)
  }
})

test('normalizeJourneySteps respects explicit CMS overrides on ready_* and custom_* fields', () => {
  const customEdited = normalizeJourneySteps([
    {
      serial_number: 2,
      step_scope: 'track',
      process_title: 'Scoping Phase',
      ready_tag: 'Custom Ready Tag',
      ready_title: 'Custom Ready Title',
      ready_desc: 'Custom Ready Description',
      ready_points: '- Ready item A\n- Ready item B',
      ready_gate: 'Ready Gate Signed',
      custom_tag: 'Custom BRD Tag',
      custom_title: 'Custom BRD Title',
      custom_desc: 'Custom BRD Description',
      custom_points: '- Custom item X\n- Custom item Y',
      custom_gate: 'Custom Gate Signed',
    },
  ])

  assert.equal(customEdited.length, 1)
  const ready = resolveStepForTrack(customEdited[0], 'ready')
  const custom = resolveStepForTrack(customEdited[0], 'custom')

  assert.equal(ready.title, 'Custom Ready Title')
  assert.equal(ready.phaseTag, 'Custom Ready Tag')
  assert.deepEqual(ready.points, ['Ready item A', 'Ready item B'])
  assert.equal(ready.gate, 'Ready Gate Signed')

  assert.equal(custom.title, 'Custom BRD Title')
  assert.equal(custom.phaseTag, 'Custom BRD Tag')
  assert.deepEqual(custom.points, ['Custom item X', 'Custom item Y'])
  assert.equal(custom.gate, 'Custom Gate Signed')
})
