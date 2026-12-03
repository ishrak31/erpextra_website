function getStepTitle(step) {
  return String(step?.title || step?.step_title || '').trim()
}

function getStepCountWord(count) {
  return count === 1 ? 'stage' : 'stages'
}

export function buildWalkthroughNarrative({ summary = '', steps = [], industryTitle = '' } = {}) {
  const titles = steps.map(getStepTitle).filter(Boolean)
  if (!titles.length) return []

  const first = titles[0]
  const second = titles[Math.min(1, titles.length - 1)]
  const middle = titles[Math.floor(titles.length / 2)]
  const last = titles[titles.length - 1]
  const intro =
    String(summary || '').trim() ||
    `Across ${industryTitle || 'the operation'}, teams manage a connected workflow from initial demand through final delivery.`

  return [
    [
      { text: `${intro} The workflow begins with ` },
      { text: first, emphasis: true },
      { text: ' and moves into ' },
      { text: second, emphasis: true },
      { text: `, establishing a shared operating context across ${titles.length} connected ${getStepCountWord(titles.length)} before execution accelerates.` },
    ],
    [
      { text: 'As work advances, ' },
      { text: middle, emphasis: true },
      { text: ' carries that context forward, while connected records keep decisions, progress, and exceptions visible across teams. The cycle concludes with ' },
      { text: last, emphasis: true },
      { text: ', connecting delivery and accountability to a clear operational or financial outcome. This continuity helps leaders understand how frontline activity shapes the commitments made at the outset.' },
    ],
  ]
}
