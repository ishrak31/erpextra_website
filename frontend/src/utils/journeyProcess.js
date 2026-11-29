import { parseBulletLines } from '../components/sections/sectionHelpers.js'

export const JOURNEY_TRACKS = [
  {
    id: 'ready',
    code: 'PATH 01',
    label: 'Ready Modules',
    shortLabel: 'Ready Modules',
    tagline: 'Configuration-led deployment on ERPExtra’s standard module library',
    summary:
      'Best for standard finance, HR, inventory, procurement, and sales operations that map cleanly to ERPExtra’s pre-built modules.',
    pillars: [
      { label: 'Scope Contract', value: 'GAP Analysis & Config Register' },
      { label: 'Build Approach', value: 'Parameter, role & print configuration' },
      { label: 'Go-Live Path', value: 'Verified balance cutover & 30-day hypercare' },
    ],
  },
  {
    id: 'custom',
    code: 'PATH 02',
    label: 'Custom Modules',
    shortLabel: 'Custom Modules',
    tagline: 'BRD-governed engineering for proprietary workflows & integrations',
    summary:
      'Built for specialized business rules, bespoke DocTypes, custom UI screens, and external API integrations owned by your organization.',
    pillars: [
      { label: 'Scope Contract', value: 'Signed Business Requirements Document (BRD)' },
      { label: 'Build Approach', value: '2-week agile sprints, custom UI & APIs' },
      { label: 'Go-Live Path', value: 'Legacy parallel run & engineer hypercare' },
    ],
  },
]

export const CANONICAL_JOURNEY_STEPS = [
  {
    serial_number: 1,
    scope: 'shared',
    sharedKind: 'Shared Foundation',
    baseTitle: 'Discovery & Business Understanding',
    desc: 'We start by listening. Before recommending Ready or Custom modules, our consultants spend dedicated time understanding your processes, pain points, department structure, and operational goals.',
    points: [
      'Stakeholder interviews with key department heads',
      'Current system and process documentation review',
      'Pain point mapping and operational priority scoring',
      'Department-by-department Ready vs. Custom module fit assessment',
    ],
    gate: 'Establishes which workflows run on Ready Modules and where Custom Modules are required',
  },
  {
    serial_number: 2,
    scope: 'track',
    baseTitle: 'GAP Analysis / Business Requirements Document',
    ready: {
      phaseTag: 'Fit-Gap & Scope',
      title: 'GAP Analysis & Configuration Blueprint',
      desc: 'We map your daily operations against ERPExtra’s pre-built module library to confirm standard coverage, configuration parameters, and exact scope before setup begins.',
      points: [
        'Process mapping against standard ERPExtra module capabilities',
        'Identification of configuration rules, approval tiers, and field setup',
        'Documented gap register with agreed standard workflow alignment',
        'Confirmed rollout plan and stakeholder sign-off before configuration',
      ],
      gate: 'Signed GAP Analysis & Configuration Register',
    },
    custom: {
      phaseTag: 'BRD Specification',
      title: 'Business Requirements Document (BRD)',
      desc: 'For unique processes requiring purpose-built functionality, we author a complete Business Requirements Document capturing every data model, rule, and workflow before code begins.',
      points: [
        'Full BRD defining custom data models, DocTypes, and validation rules',
        'Detailed user stories, screen flows, and role permission rules',
        'Explicit acceptance criteria for every custom feature and integration',
        'Signed BRD contract and sprint schedule before engineering starts',
      ],
      gate: 'Signed Business Requirements Document (BRD) & Sprint Plan',
    },
  },
  {
    serial_number: 3,
    scope: 'track',
    baseTitle: 'Design & Prototype',
    ready: {
      phaseTag: 'Workflows & Prints',
      title: 'Workflow, Role & Print Format Alignment',
      desc: 'Your department leads review standard ERPExtra forms, multi-step approval chains, statutory print templates, and role dashboards so teams know exactly how daily work will run.',
      points: [
        'Approval chain and authorization threshold visualization',
        'Print format design for invoices, vouchers, and statutory reports',
        'Role-based workspace and KPI dashboard layout alignment',
        'Terminology, numbering series, and form field visibility review',
      ],
      gate: 'Approved approval flows, print formats & role dashboards',
    },
    custom: {
      phaseTag: 'UI/UX Prototyping',
      title: 'Custom Screen Wireframes & UI Prototype',
      desc: 'Before development sprints begin, your team reviews and signs off full UI wireframes, interactive screen prototypes, bespoke print certificates, and custom operational dashboards.',
      points: [
        'Wireframes and interactive UI mockups for all custom screens',
        'Workflow state-machine and multi-level approval visualization',
        'Bespoke print format design for specialized reports and certificates',
        'Custom operational dashboard specifications per user role',
      ],
      gate: 'Signed-off custom UI wireframes, screen flows & print specs',
    },
  },
  {
    serial_number: 4,
    scope: 'track',
    baseTitle: 'Development & Configuration',
    ready: {
      phaseTag: 'System Configuration',
      title: 'Module Configuration & Master Data Setup',
      desc: 'Our consultants configure your ERPExtra instance, accounting structures, tax templates, and approval matrices while preparing clean master data from legacy spreadsheets or systems.',
      points: [
        'Company rules, chart of accounts, tax templates, and workflow setup',
        'Role permissions, user access controls, and notification rules',
        'Master data setup across accounts, item masters, and employee records',
        'Structured historical data cleansing and migration preparation',
      ],
      gate: 'Configured staging instance loaded with verified master data',
    },
    custom: {
      phaseTag: '2-Week Build Sprints',
      title: 'Agile Sprint Engineering & Integrations',
      desc: 'Our engineers build custom modules, business logic, and integrations in structured 2-week sprints with regular live demos—so you always see progress with zero end-of-project surprises.',
      points: [
        'Agile 2-week development sprints with live stakeholder demo sessions',
        'Custom module build, server-side rules, and automated calculations',
        'Third-party API connectors, webhooks, and legacy data migration scripts',
        'Master data setup across chart of accounts, items, and employee records',
      ],
      gate: 'Feature-complete custom modules & integrations verified in staging',
    },
  },
  {
    serial_number: 5,
    scope: 'track',
    baseTitle: 'Testing & User Acceptance Testing (UAT)',
    ready: {
      phaseTag: 'Configuration UAT',
      title: 'Process Verification & Scenario UAT',
      desc: 'Internal QA verifies every configured workflow, followed by guided User Acceptance Testing with your department super-users executing real business transactions—never dummy data.',
      points: [
        'End-to-end QA verification across configured modules and ledgers',
        'Guided UAT sessions with department super-users using real scenarios',
        'Role permission boundary, approval routing, and report accuracy checks',
        'Configuration refinements and formal UAT sign-off for go-live',
      ],
      gate: 'Formal UAT sign-off on configured business scenarios',
    },
    custom: {
      phaseTag: 'QA & BRD Acceptance',
      title: 'Engineering QA, Regression & Custom UAT',
      desc: 'Rigorous internal QA validates every custom screen, calculation, and API against the signed BRD before your actual team executes formal scenario-based UAT.',
      points: [
        'Comprehensive QA test-case execution mapped to BRD acceptance criteria',
        'Integration stress checks, defect resolution, and regression testing',
        'Department super-user UAT across custom workflows and real data',
        'Formal UAT sign-off from process owners before go-live authorization',
      ],
      gate: 'All BRD acceptance criteria passed & formal UAT sign-off',
    },
  },
  {
    serial_number: 6,
    scope: 'track',
    baseTitle: 'Training & Change Management',
    ready: {
      phaseTag: 'Role Onboarding',
      title: 'Role-Based Training & Champion Certification',
      desc: 'Technology only succeeds when teams use it confidently. We train every user group using proven ERPExtra role guides, video tutorials, and super-user certification.',
      points: [
        'Role-based live training sessions for finance, operations, HR, and sales',
        'Standard training documentation and quick-reference cheat sheets',
        'Recorded video tutorials for self-paced learning and new-hire onboarding',
        'Super-user certification to empower internal department champions',
      ],
      gate: 'Department teams trained & internal super-users certified',
    },
    custom: {
      phaseTag: 'Custom SOP Enablement',
      title: 'Bespoke Workflow Training & Custom SOPs',
      desc: 'Because custom modules are built around your proprietary operations, we deliver tailored SOP manuals, custom screen recordings, and hands-on role workshops for every team.',
      points: [
        'Custom operational manuals and quick-reference SOPs for bespoke screens',
        'Role-based workshops covering custom workflows and exception handling',
        'Environment-specific video tutorials recorded on your custom build',
        'Super-user and admin certification for ongoing internal ownership',
      ],
      gate: 'Custom SOP documentation delivered & champions certified',
    },
  },
  {
    serial_number: 7,
    scope: 'track',
    baseTitle: 'Go Live',
    ready: {
      phaseTag: 'Production Cutover',
      title: 'Readiness Sign-Off & Production Cutover',
      desc: 'Launch day is methodically planned and supported—verifying final opening balances, completing readiness checks, and backing your team with 30 days of hypercare support.',
      points: [
        'Go-live readiness checklist verification and launch sign-off',
        'Final master data migration and opening ledger/stock balance reconciliation',
        'Supervised live transaction execution across active departments',
        '30-day post-launch hypercare with dedicated support consultants',
      ],
      gate: 'Live production operations & reconciled opening balances',
    },
    custom: {
      phaseTag: 'Parallel Run & Cutover',
      title: 'Parallel Run, Cutover & Engineer Hypercare',
      desc: 'Launch day is never a leap of faith. We run critical custom processes in parallel with legacy systems until confidence is proven, backed by dedicated engineer hypercare.',
      points: [
        'Go-live readiness checklist and custom integration cutover sign-off',
        'Final data migration and opening balance verification across modules',
        'Parallel run alongside legacy systems for mission-critical processes',
        '30-day hypercare with a dedicated support engineer (on-site or remote)',
      ],
      gate: 'Verified parallel-run parity & full production cutover',
    },
  },
  {
    serial_number: 8,
    scope: 'shared',
    sharedKind: 'Ongoing Partnership',
    baseTitle: 'Post-Go-Live Support & Evolution',
    desc: 'Our relationship does not end at go-live. Whether you run Ready Modules, Custom Modules, or both on one database, we remain your long-term technology partner as you grow.',
    points: [
      'Tiered SLA support plans (Standard, Premium, Enterprise)',
      'Regular platform updates, compliance patches, and feature releases',
      'Quarterly business review and workflow optimization sessions',
      'On-demand Ready or Custom module additions as your business expands',
    ],
    gate: 'Continuous optimization & multi-phase ERP expansion',
  },
]

const CANONICAL_BY_SERIAL = new Map(CANONICAL_JOURNEY_STEPS.map((s) => [s.serial_number, s]))

export function normalizeTrackId(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
  if (!cleaned) return 'ready'
  if (cleaned === 'custom' || cleaned.includes('custom') || cleaned === 'path-02' || cleaned === '2') {
    return 'custom'
  }
  if (cleaned === 'ready' || cleaned.includes('ready') || cleaned === 'path-01' || cleaned === '1') {
    return 'ready'
  }
  return 'ready'
}

export function parseStructuredMainPoints(rawText) {
  const lines = parseBulletLines(rawText)
  const ready = []
  const custom = []
  const shared = []
  let bucket = 'shared'

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) continue

    const readyPrefix = line.match(/^ready\s+modules\s*:\s*(.*)$/i)
    if (readyPrefix) {
      bucket = 'ready'
      if (readyPrefix[1]?.trim()) ready.push(readyPrefix[1].trim())
      continue
    }

    const customPrefix = line.match(/^custom\s+modules\s*:\s*(.*)$/i)
    if (customPrefix) {
      bucket = 'custom'
      if (customPrefix[1]?.trim()) custom.push(customPrefix[1].trim())
      continue
    }

    const sharedPrefix = line.match(/^(?:all\s+projects|shared|both\s+tracks)\s*:\s*(.*)$/i)
    if (sharedPrefix) {
      bucket = 'shared'
      if (sharedPrefix[1]?.trim()) shared.push(sharedPrefix[1].trim())
      continue
    }

    if (bucket === 'ready') ready.push(line)
    else if (bucket === 'custom') custom.push(line)
    else shared.push(line)
  }

  return { ready, custom, shared }
}

function normalizeTitleFingerprint(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function hasExplicitTrackOverrides(step) {
  return Boolean(
    step?.ready_title ||
      step?.ready_desc ||
      step?.ready_points ||
      step?.custom_title ||
      step?.custom_desc ||
      step?.custom_points
  )
}

function matchesCanonicalStep(rawStep, canonical) {
  if (!canonical) return false
  const rawTitle = normalizeTitleFingerprint(rawStep?.process_title)
  const canonTitle = normalizeTitleFingerprint(canonical.baseTitle)
  if (!rawTitle) return true
  return rawTitle === canonTitle || canonTitle.includes(rawTitle) || rawTitle.includes(canonTitle)
}

export function normalizeJourneySteps(rawSteps) {
  const source = Array.isArray(rawSteps) && rawSteps.length ? rawSteps : CANONICAL_JOURNEY_STEPS

  return source.map((raw, idx) => {
    // Already a canonical object
    if (raw.scope === 'shared' && Array.isArray(raw.points) && !raw.process_title) {
      return {
        serial_number: raw.serial_number ?? idx + 1,
        scope: 'shared',
        sharedKind: raw.sharedKind || 'Shared Stage',
        baseTitle: raw.baseTitle,
        desc: raw.desc,
        points: raw.points,
        gate: raw.gate || '',
      }
    }
    if (raw.scope === 'track' && raw.ready && raw.custom && !raw.process_title) {
      return {
        serial_number: raw.serial_number ?? idx + 1,
        scope: 'track',
        baseTitle: raw.baseTitle,
        ready: raw.ready,
        custom: raw.custom,
      }
    }

    const serial = Number(raw.serial_number) || idx + 1
    const canonical = CANONICAL_BY_SERIAL.get(serial)
    const explicitScope = String(raw.step_scope || '').trim().toLowerCase()

    // Explicit CMS track overrides take highest priority
    if (hasExplicitTrackOverrides(raw) || explicitScope === 'track') {
      const parsedFallback = parseStructuredMainPoints(raw.process_main_points)
      const fallbackReady = canonical?.ready || {}
      const fallbackCustom = canonical?.custom || {}

      const readyPts = parseBulletLines(raw.ready_points)
      const customPts = parseBulletLines(raw.custom_points)

      return {
        serial_number: serial,
        scope: 'track',
        baseTitle: raw.process_title || canonical?.baseTitle || `Phase ${serial}`,
        ready: {
          phaseTag: raw.ready_tag || fallbackReady.phaseTag || 'Ready Modules',
          title: raw.ready_title || raw.process_title || fallbackReady.title || 'Ready Module Phase',
          desc: raw.ready_desc || raw.process_desc || fallbackReady.desc || '',
          points: readyPts.length
            ? readyPts
            : parsedFallback.ready.length
              ? parsedFallback.ready
              : fallbackReady.points || parsedFallback.shared,
          gate: raw.ready_gate || fallbackReady.gate || '',
        },
        custom: {
          phaseTag: raw.custom_tag || fallbackCustom.phaseTag || 'Custom Modules',
          title: raw.custom_title || raw.process_title || fallbackCustom.title || 'Custom Module Phase',
          desc: raw.custom_desc || raw.process_desc || fallbackCustom.desc || '',
          points: customPts.length
            ? customPts
            : parsedFallback.custom.length
              ? parsedFallback.custom
              : fallbackCustom.points || parsedFallback.shared,
          gate: raw.custom_gate || fallbackCustom.gate || '',
        },
      }
    }

    // Legacy 8-step CMS record matching ERPExtra's standard methodology
    if (canonical && matchesCanonicalStep(raw, canonical) && explicitScope !== 'shared') {
      if (canonical.scope === 'shared') {
        const rawPoints = parseBulletLines(raw.process_main_points)
        return {
          serial_number: serial,
          scope: 'shared',
          sharedKind: canonical.sharedKind,
          baseTitle: raw.process_title || canonical.baseTitle,
          desc: raw.process_desc || canonical.desc,
          points: rawPoints.length >= 3 ? rawPoints : canonical.points,
          gate: raw.shared_gate || canonical.gate,
        }
      }
      return {
        serial_number: serial,
        scope: 'track',
        baseTitle: raw.process_title || canonical.baseTitle,
        ready: canonical.ready,
        custom: canonical.custom,
      }
    }

    // Custom / non-standard CMS step: check if inline Ready/Custom headings exist
    const structured = parseStructuredMainPoints(raw.process_main_points)
    if (structured.ready.length || structured.custom.length) {
      return {
        serial_number: serial,
        scope: 'track',
        baseTitle: raw.process_title || `Step ${serial}`,
        ready: {
          phaseTag: 'Ready Modules',
          title: raw.process_title || `Step ${serial}`,
          desc: raw.process_desc || '',
          points: [...structured.ready, ...structured.shared],
          gate: raw.ready_gate || '',
        },
        custom: {
          phaseTag: 'Custom Modules',
          title: raw.process_title || `Step ${serial}`,
          desc: raw.process_desc || '',
          points: [...structured.custom, ...structured.shared],
          gate: raw.custom_gate || '',
        },
      }
    }

    const tagText = String(raw.process_tags || '').toLowerCase()
    const sharedKind = tagText.includes('ongoing') ? 'Ongoing Partnership' : 'Shared Stage'
    return {
      serial_number: serial,
      scope: 'shared',
      sharedKind,
      baseTitle: raw.process_title || `Step ${serial}`,
      desc: raw.process_desc || '',
      points: structured.shared,
      gate: raw.shared_gate || '',
    }
  })
}

export function resolveStepForTrack(step, trackId) {
  const normalizedTrack = normalizeTrackId(trackId)
  if (!step || step.scope === 'shared') {
    return {
      serial_number: step?.serial_number ?? 1,
      scope: 'shared',
      badgePrimary: step?.sharedKind || 'Shared Stage',
      badgeSecondary: 'Ready & Custom Modules',
      title: step?.baseTitle || 'Process Step',
      baseTitle: step?.baseTitle || '',
      desc: step?.desc || '',
      pointsLabel: 'Applies to every implementation',
      points: Array.isArray(step?.points) ? step.points : [],
      gate: step?.gate || '',
    }
  }

  const branch = normalizedTrack === 'custom' ? step.custom : step.ready
  const trackLabel = normalizedTrack === 'custom' ? 'Custom Modules' : 'Ready Modules'

  return {
    serial_number: step.serial_number ?? 1,
    scope: 'track',
    trackId: normalizedTrack,
    phaseTag: branch?.phaseTag || '',
    badgePrimary: trackLabel,
    badgeSecondary: branch?.phaseTag || '',
    title: branch?.title || step.baseTitle || 'Process Step',
    baseTitle: step.baseTitle || '',
    desc: branch?.desc || '',
    pointsLabel: `Included under ${trackLabel}`,
    points: Array.isArray(branch?.points) ? branch.points : [],
    gate: branch?.gate || '',
  }
}
