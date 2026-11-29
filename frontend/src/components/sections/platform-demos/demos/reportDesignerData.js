export const DIMENSIONS = [
  { key: 'branch', label: 'Branch' },
  { key: 'category', label: 'Category' },
  { key: 'costCenter', label: 'Cost Center' },
  { key: 'quarter', label: 'Period' },
]

export const FORMULA_PRESETS = {
  none: { key: 'none', label: 'None', shortLabel: '', type: 'none' },
  net_contrib: {
    key: 'net_contrib',
    label: 'Net Contribution (Rev - Cost - 8% OpEx)',
    shortLabel: 'Net Contrib.',
    type: 'currency',
  },
  attainment: {
    key: 'attainment',
    label: 'Budget Attainment %',
    shortLabel: 'Attain %',
    type: 'percent',
  },
  rev_per_unit: {
    key: 'rev_per_unit',
    label: 'Avg Value / Unit',
    shortLabel: 'Val / Unit',
    type: 'currency',
  },
}

export const REPORT_PRESETS = {
  pnl: {
    id: 'pnl',
    title: 'Branch P&L Analysis',
    valueLabel: 'Revenue',
    costLabel: 'Cost',
    defaultGroups: ['branch'],
    defaultPivotRow: 'branch',
    defaultPivotCol: 'category',
    rows: [
      { id: 'r1', item: 'Enterprise Core Licenses', branch: 'Dhaka HQ', category: 'Software', costCenter: 'Commercial', quarter: 'Q3 2026', revenue: 64000, cost: 16200, budget: 58000, units: 32 },
      { id: 'r2', item: 'Rack Server Bundles', branch: 'Dhaka HQ', category: 'Hardware', costCenter: 'Manufacturing', quarter: 'Q3 2026', revenue: 48000, cost: 31200, budget: 45000, units: 24 },
      { id: 'r3', item: 'Implementation & Training', branch: 'Dhaka HQ', category: 'Services', costCenter: 'Commercial', quarter: 'Q4 2026', revenue: 39500, cost: 18400, budget: 36000, units: 18 },
      { id: 'r4', item: 'Plant Automation Sensors', branch: 'Dhaka HQ', category: 'Hardware', costCenter: 'Manufacturing', quarter: 'Q4 2026', revenue: 52000, cost: 34800, budget: 55000, units: 65 },
      { id: 'r5', item: 'WMS Cloud Subscriptions', branch: 'Chittagong', category: 'Software', costCenter: 'Logistics', quarter: 'Q3 2026', revenue: 38000, cost: 9800, budget: 35000, units: 28 },
      { id: 'r6', item: 'Barcode Gateways', branch: 'Chittagong', category: 'Hardware', costCenter: 'Logistics', quarter: 'Q3 2026', revenue: 29400, cost: 19600, budget: 32000, units: 42 },
      { id: 'r7', item: 'Port Customs Integration', branch: 'Chittagong', category: 'Services', costCenter: 'Commercial', quarter: 'Q4 2026', revenue: 31200, cost: 14100, budget: 28000, units: 12 },
      { id: 'r8', item: 'POS Terminal Kits', branch: 'Chittagong', category: 'Hardware', costCenter: 'Commercial', quarter: 'Q4 2026', revenue: 34600, cost: 22900, budget: 31000, units: 54 },
      { id: 'r9', item: 'Analytics Add-On Packs', branch: 'Sylhet', category: 'Software', costCenter: 'Commercial', quarter: 'Q3 2026', revenue: 22500, cost: 5900, budget: 20000, units: 19 },
      { id: 'r10', item: 'Tea Estate ERP Rollout', branch: 'Sylhet', category: 'Services', costCenter: 'Manufacturing', quarter: 'Q4 2026', revenue: 27800, cost: 12400, budget: 29500, units: 14 },
      { id: 'r11', item: 'Thermal Print Terminals', branch: 'Sylhet', category: 'Hardware', costCenter: 'Logistics', quarter: 'Q4 2026', revenue: 18400, cost: 12100, budget: 17000, units: 36 },
      { id: 'r12', item: 'Managed SLA Retainer', branch: 'Sylhet', category: 'Services', costCenter: 'Logistics', quarter: 'Q3 2026', revenue: 16200, cost: 6800, budget: 15500, units: 11 },
    ],
  },
  inventory: {
    id: 'inventory',
    title: 'Inventory Valuation & Aging',
    valueLabel: 'Stock Value',
    costLabel: 'Landed Cost',
    defaultGroups: ['branch'],
    defaultPivotRow: 'category',
    defaultPivotCol: 'quarter',
    rows: [
      { id: 'i1', item: 'Cold-Rolled Steel Coil', branch: 'Dhaka HQ', category: 'Raw Steel', costCenter: 'Main WH', quarter: '0-30d', revenue: 72000, cost: 64500, budget: 75000, units: 180 },
      { id: 'i2', item: 'Hydraulic Control Valves', branch: 'Dhaka HQ', category: 'Hydraulics', costCenter: 'Main WH', quarter: '31-90d', revenue: 34200, cost: 29800, budget: 32000, units: 95 },
      { id: 'i3', item: 'PLC Sensor Modules', branch: 'Dhaka HQ', category: 'Electronics', costCenter: 'Bonded WH', quarter: '0-30d', revenue: 46800, cost: 40100, budget: 44000, units: 210 },
      { id: 'i4', item: 'Legacy Relay Boards', branch: 'Dhaka HQ', category: 'Electronics', costCenter: 'Main WH', quarter: '90d+', revenue: 14500, cost: 13200, budget: 10000, units: 64 },
      { id: 'i5', item: 'Marine Brass Fittings', branch: 'Chittagong', category: 'Hydraulics', costCenter: 'Bonded WH', quarter: '0-30d', revenue: 41000, cost: 35600, budget: 40000, units: 320 },
      { id: 'i6', item: 'Galvanized Pipe Stock', branch: 'Chittagong', category: 'Raw Steel', costCenter: 'Bonded WH', quarter: '31-90d', revenue: 53000, cost: 47200, budget: 50000, units: 410 },
      { id: 'i7', item: 'Slow-Moving Couplers', branch: 'Chittagong', category: 'Hydraulics', costCenter: 'Main WH', quarter: '90d+', revenue: 18900, cost: 17100, budget: 12000, units: 112 },
      { id: 'i8', item: 'Servo Drive Controllers', branch: 'Sylhet', category: 'Electronics', costCenter: 'Main WH', quarter: '0-30d', revenue: 28600, cost: 24300, budget: 30000, units: 48 },
      { id: 'i9', item: 'Structural Angle Bars', branch: 'Sylhet', category: 'Raw Steel', costCenter: 'Main WH', quarter: '31-90d', revenue: 24400, cost: 21600, budget: 25000, units: 155 },
      { id: 'i10', item: 'Obsolete Valve Seals', branch: 'Sylhet', category: 'Hydraulics', costCenter: 'Main WH', quarter: '90d+', revenue: 8200, cost: 7400, budget: 5000, units: 230 },
    ],
  },
  sales: {
    id: 'sales',
    title: 'Sales Margin by Territory',
    valueLabel: 'Bookings',
    costLabel: 'COGS',
    defaultGroups: ['branch'],
    defaultPivotRow: 'branch',
    defaultPivotCol: 'costCenter',
    rows: [
      { id: 's1', item: 'RMG Suite Rollout', branch: 'Central Zone', category: 'Enterprise', costCenter: 'Direct Sales', quarter: 'Q3 2026', revenue: 82000, cost: 34000, budget: 75000, units: 14 },
      { id: 's2', item: 'Pharma Compliance Pack', branch: 'Central Zone', category: 'Enterprise', costCenter: 'Direct Sales', quarter: 'Q4 2026', revenue: 68500, cost: 29200, budget: 64000, units: 11 },
      { id: 's3', item: 'Wholesale Dealer Bundles', branch: 'Central Zone', category: 'Mid-Market', costCenter: 'Channel Partners', quarter: 'Q4 2026', revenue: 44000, cost: 24800, budget: 48000, units: 26 },
      { id: 's4', item: 'Chain Retail POS Licenses', branch: 'North Zone', category: 'Retail', costCenter: 'Channel Partners', quarter: 'Q3 2026', revenue: 36200, cost: 18400, budget: 33000, units: 45 },
      { id: 's5', item: 'Agro Processing ERP', branch: 'North Zone', category: 'Mid-Market', costCenter: 'Direct Sales', quarter: 'Q4 2026', revenue: 49800, cost: 23100, budget: 46000, units: 19 },
      { id: 's6', item: 'Distributor Van App', branch: 'North Zone', category: 'Retail', costCenter: 'Channel Partners', quarter: 'Q4 2026', revenue: 28900, cost: 14200, budget: 31000, units: 38 },
      { id: 's7', item: 'EU Logistics Connector', branch: 'Export', category: 'Enterprise', costCenter: 'Direct Sales', quarter: 'Q3 2026', revenue: 74000, cost: 28600, budget: 70000, units: 9 },
      { id: 's8', item: 'GCC Retail Multi-Currency', branch: 'Export', category: 'Mid-Market', costCenter: 'Channel Partners', quarter: 'Q3 2026', revenue: 51200, cost: 24900, budget: 49000, units: 16 },
      { id: 's9', item: 'Cross-Border Finance API', branch: 'Export', category: 'Enterprise', costCenter: 'Direct Sales', quarter: 'Q4 2026', revenue: 88400, cost: 31800, budget: 80000, units: 12 },
      { id: 's10', item: 'Partner Reseller Starter', branch: 'Export', category: 'Retail', costCenter: 'Channel Partners', quarter: 'Q4 2026', revenue: 24600, cost: 13800, budget: 27000, units: 29 },
    ],
  },
}

export function computeRowMetrics(row, formulaKey = 'none') {
  const grossProfit = row.revenue - row.cost
  const marginPct = row.revenue > 0 ? Math.round((grossProfit / row.revenue) * 1000) / 10 : 0
  const variancePct =
    row.budget > 0 ? Math.round(((row.revenue - row.budget) / row.budget) * 1000) / 10 : 0

  let formulaVal = 0
  if (formulaKey === 'net_contrib') {
    formulaVal = Math.round(row.revenue - row.cost - row.revenue * 0.08)
  } else if (formulaKey === 'attainment') {
    formulaVal = row.budget > 0 ? Math.round((row.revenue / row.budget) * 1000) / 10 : 0
  } else if (formulaKey === 'rev_per_unit') {
    formulaVal = row.units > 0 ? Math.round(row.revenue / row.units) : 0
  }

  return {
    ...row,
    grossProfit,
    marginPct,
    variancePct,
    formulaVal,
  }
}

function aggregateMetrics(items, formulaKey) {
  const revenue = items.reduce((s, r) => s + r.revenue, 0)
  const cost = items.reduce((s, r) => s + r.cost, 0)
  const budget = items.reduce((s, r) => s + r.budget, 0)
  const units = items.reduce((s, r) => s + r.units, 0)
  const grossProfit = revenue - cost
  const marginPct = revenue > 0 ? Math.round((grossProfit / revenue) * 1000) / 10 : 0
  const variancePct = budget > 0 ? Math.round(((revenue - budget) / budget) * 1000) / 10 : 0

  let formulaVal = 0
  if (formulaKey === 'net_contrib') {
    formulaVal = Math.round(revenue - cost - revenue * 0.08)
  } else if (formulaKey === 'attainment') {
    formulaVal = budget > 0 ? Math.round((revenue / budget) * 1000) / 10 : 0
  } else if (formulaKey === 'rev_per_unit') {
    formulaVal = units > 0 ? Math.round(revenue / units) : 0
  }

  return { revenue, cost, budget, units, grossProfit, marginPct, variancePct, formulaVal }
}

function sortRows(items, sortCol, sortDir) {
  const mul = sortDir === 'asc' ? 1 : -1
  return [...items].sort((a, b) => {
    const va = a[sortCol]
    const vb = b[sortCol]
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * mul
    return String(va || '').localeCompare(String(vb || '')) * mul
  })
}

export function buildGroupedTree(rawRows, groupFields, sortCol = 'revenue', sortDir = 'desc', formulaKey = 'none') {
  const enriched = rawRows.map((r) => computeRowMetrics(r, formulaKey))
  const grandTotal = aggregateMetrics(enriched, formulaKey)

  if (!groupFields.length) {
    return {
      levels: 0,
      groups: [],
      flatRows: sortRows(enriched, sortCol, sortDir),
      grandTotal,
    }
  }

  const f1 = groupFields[0]
  const f2 = groupFields[1] || ''
  const topMap = new Map()

  for (const row of enriched) {
    const k1 = row[f1] || 'Other'
    if (!topMap.has(k1)) topMap.set(k1, [])
    topMap.get(k1).push(row)
  }

  const groups = Array.from(topMap.entries()).map(([key1, list1]) => {
    const totals1 = aggregateMetrics(list1, formulaKey)
    if (!f2) {
      return {
        id: `g1-${key1}`,
        label: key1,
        field: f1,
        count: list1.length,
        totals: totals1,
        subgroups: [],
        rows: sortRows(list1, sortCol, sortDir),
      }
    }

    const subMap = new Map()
    for (const row of list1) {
      const k2 = row[f2] || 'Other'
      if (!subMap.has(k2)) subMap.set(k2, [])
      subMap.get(k2).push(row)
    }

    const subgroups = Array.from(subMap.entries()).map(([key2, list2]) => ({
      id: `g2-${key1}-${key2}`,
      label: key2,
      field: f2,
      count: list2.length,
      totals: aggregateMetrics(list2, formulaKey),
      rows: sortRows(list2, sortCol, sortDir),
    }))

    return {
      id: `g1-${key1}`,
      label: key1,
      field: f1,
      count: list1.length,
      totals: totals1,
      subgroups,
      rows: [],
    }
  })

  return {
    levels: f2 ? 2 : 1,
    groups,
    flatRows: [],
    grandTotal,
  }
}

export function buildPivotMatrix(rawRows, rowField, colField, metricKey = 'revenue') {
  const rowKeys = Array.from(new Set(rawRows.map((r) => r[rowField])))
  const colKeys = Array.from(new Set(rawRows.map((r) => r[colField])))

  const cells = {}
  const rowTotals = {}
  const colTotals = {}
  let maxCell = 0

  for (const rKey of rowKeys) {
    cells[rKey] = {}
    const rowItems = rawRows.filter((r) => r[rowField] === rKey)
    rowTotals[rKey] = aggregateMetricForList(rowItems, metricKey)

    for (const cKey of colKeys) {
      const match = rowItems.filter((r) => r[colField] === cKey)
      const val = match.length ? aggregateMetricForList(match, metricKey) : null
      cells[rKey][cKey] = val
      if (val !== null && val > maxCell) maxCell = val
    }
  }

  for (const cKey of colKeys) {
    const colItems = rawRows.filter((r) => r[colField] === cKey)
    colTotals[cKey] = aggregateMetricForList(colItems, metricKey)
  }

  const grandTotal = aggregateMetricForList(rawRows, metricKey)
  return { rowKeys, colKeys, cells, rowTotals, colTotals, grandTotal, maxCell }
}

function aggregateMetricForList(items, metricKey) {
  if (!items.length) return 0
  if (metricKey === 'units') return items.reduce((s, r) => s + r.units, 0)
  if (metricKey === 'marginPct') {
    const rev = items.reduce((s, r) => s + r.revenue, 0)
    const cost = items.reduce((s, r) => s + r.cost, 0)
    return rev > 0 ? Math.round(((rev - cost) / rev) * 1000) / 10 : 0
  }
  return items.reduce((s, r) => s + r.revenue, 0)
}

export function formatFormulaValue(val, formulaDef) {
  if (!formulaDef || formulaDef.type === 'none') return ''
  if (formulaDef.type === 'percent') return `${val}%`
  return `$${Number(val || 0).toLocaleString()}`
}

function csvCell(val) {
  const s = String(val ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function downloadReportCsv({ title, rows, showCols, formulaDef, valueLabel, costLabel }) {
  if (typeof document === 'undefined') return
  const headers = ['Line Item', 'Branch', 'Category', 'Cost Center', 'Period', valueLabel]
  if (showCols.cost) headers.push(costLabel)
  if (showCols.budget) headers.push('Budget')
  if (showCols.margin) headers.push('Margin %')
  if (showCols.variance) headers.push('Variance %')
  if (formulaDef && formulaDef.key !== 'none') headers.push(formulaDef.shortLabel)

  const lines = [headers.map(csvCell).join(',')]
  for (const row of rows) {
    const m = computeRowMetrics(row, formulaDef?.key || 'none')
    const cols = [m.item, m.branch, m.category, m.costCenter, m.quarter, m.revenue]
    if (showCols.cost) cols.push(m.cost)
    if (showCols.budget) cols.push(m.budget)
    if (showCols.margin) cols.push(`${m.marginPct}%`)
    if (showCols.variance) cols.push(`${m.variancePct}%`)
    if (formulaDef && formulaDef.key !== 'none') cols.push(formatFormulaValue(m.formulaVal, formulaDef))
    lines.push(cols.map(csvCell).join(','))
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 500)
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function printReportViaIframe({
  title,
  subtitle,
  groupedTree,
  showCols,
  formulaDef,
  valueLabel,
  costLabel,
}) {
  if (typeof document === 'undefined') return

  const renderDataRow = (r, indent = false) => `
    <tr>
      <td class="${indent ? 'indent' : ''}">${escapeHtml(r.item)} <span class="muted">(${escapeHtml(r.quarter)})</span></td>
      <td class="num mono">$${r.revenue.toLocaleString()}</td>
      ${showCols.cost ? `<td class="num mono">$${r.cost.toLocaleString()}</td>` : ''}
      ${showCols.budget ? `<td class="num mono">$${r.budget.toLocaleString()}</td>` : ''}
      ${showCols.margin ? `<td class="num mono">${r.marginPct}%</td>` : ''}
      ${showCols.variance ? `<td class="num mono">${r.variancePct > 0 ? '+' : ''}${r.variancePct}%</td>` : ''}
      ${formulaDef && formulaDef.key !== 'none' ? `<td class="num mono">${escapeHtml(formatFormulaValue(r.formulaVal, formulaDef))}</td>` : ''}
    </tr>`

  const renderSubtotal = (label, tot, cls = 'sub') => `
    <tr class="${cls}">
      <td>${escapeHtml(label)}</td>
      <td class="num mono">$${tot.revenue.toLocaleString()}</td>
      ${showCols.cost ? `<td class="num mono">$${tot.cost.toLocaleString()}</td>` : ''}
      ${showCols.budget ? `<td class="num mono">$${tot.budget.toLocaleString()}</td>` : ''}
      ${showCols.margin ? `<td class="num mono">${tot.marginPct}%</td>` : ''}
      ${showCols.variance ? `<td class="num mono">${tot.variancePct > 0 ? '+' : ''}${tot.variancePct}%</td>` : ''}
      ${formulaDef && formulaDef.key !== 'none' ? `<td class="num mono">${escapeHtml(formatFormulaValue(tot.formulaVal, formulaDef))}</td>` : ''}
    </tr>`

  let bodyHtml = ''
  if (groupedTree.levels === 0) {
    bodyHtml = groupedTree.flatRows.map((r) => renderDataRow(r, false)).join('')
  } else {
    bodyHtml = groupedTree.groups
      .map((g1) => {
        let out = `<tr class="g1"><td colspan="8">${escapeHtml(g1.label)} (${g1.count})</td></tr>`
        if (groupedTree.levels === 2) {
          out += g1.subgroups
            .map((g2) => {
              let sub = `<tr class="g2"><td colspan="8">${escapeHtml(g2.label)} (${g2.count})</td></tr>`
              sub += g2.rows.map((r) => renderDataRow(r, true)).join('')
              if (showCols.subtotals) sub += renderSubtotal(`${g2.label} Subtotal`, g2.totals)
              return sub
            })
            .join('')
        } else {
          out += g1.rows.map((r) => renderDataRow(r, true)).join('')
        }
        if (showCols.subtotals) out += renderSubtotal(`${g1.label} Total`, g1.totals)
        return out
      })
      .join('')
  }

  const gt = groupedTree.grandTotal
  const html = `<!doctype html>
<html><head><meta charset="utf-8" /><title>${escapeHtml(title)}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  body { margin: 0; font-family: 'Plus Jakarta Sans', -apple-system, sans-serif; color: #111827; font-size: 11px; }
  h1 { margin: 0 0 4px; font-size: 16px; color: #003d06; }
  p { margin: 0 0 12px; color: #4b5563; font-size: 10px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: 6px 8px; border-bottom: 1px solid #e5e7eb; text-align: left; }
  th { background: #ecf7f0; color: #003d06; font-size: 9px; text-transform: uppercase; }
  .num { text-align: right; }
  .mono { font-family: 'JetBrains Mono', monospace; font-variant-numeric: tabular-nums; }
  .muted { color: #6b7280; font-size: 10px; }
  .indent { padding-left: 20px; }
  tr.g1 td { background: #f3f4f6; font-weight: 700; }
  tr.g2 td { background: #f9fafb; font-weight: 600; padding-left: 14px; }
  tr.sub td { background: #ecf7f0; color: #003d06; font-weight: 600; }
  tr.grand td { border-top: 2px solid #003d06; background: #f3f4f6; font-weight: 700; }
</style></head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(subtitle)} · Generated ${new Date().toLocaleDateString()}</p>
  <table>
    <thead>
      <tr>
        <th>Line Item / Group</th>
        <th class="num">${escapeHtml(valueLabel)}</th>
        ${showCols.cost ? `<th class="num">${escapeHtml(costLabel)}</th>` : ''}
        ${showCols.budget ? '<th class="num">Budget</th>' : ''}
        ${showCols.margin ? '<th class="num">Margin %</th>' : ''}
        ${showCols.variance ? '<th class="num">Variance %</th>' : ''}
        ${formulaDef && formulaDef.key !== 'none' ? `<th class="num">${escapeHtml(formulaDef.shortLabel)}</th>` : ''}
      </tr>
    </thead>
    <tbody>${bodyHtml}</tbody>
    <tfoot>${renderSubtotal('Grand Total', gt, 'grand')}</tfoot>
  </table>
</body></html>`

  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const cleanup = () => {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe)
  }

  const doc = iframe.contentWindow?.document
  if (!doc) {
    cleanup()
    return
  }
  doc.open()
  doc.write(html)
  doc.close()

  setTimeout(() => {
    try {
      iframe.contentWindow.onafterprint = cleanup
      iframe.contentWindow.focus()
      iframe.contentWindow.print()
    } finally {
      setTimeout(cleanup, 1500)
    }
  }, 60)
}
