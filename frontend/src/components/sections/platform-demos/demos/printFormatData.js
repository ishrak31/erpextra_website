export const BRANCHES = ['Dhaka HQ', 'Chittagong Export Zone', 'EU Regional Office']

export const CURRENCIES = {
  USD: { code: 'USD', symbol: '$', fx: 1, label: 'USD ($)' },
  BDT: { code: 'BDT', symbol: '৳', fx: 120, label: 'BDT (৳)' },
  EUR: { code: 'EUR', symbol: '€', fx: 0.92, label: 'EUR (€)' },
}

export const CUSTOMER_GROUPS = [
  'Domestic Corporate',
  'International Export',
  'Wholesale Retail',
]

export const TRANSACTIONS = [
  {
    id: 'INV-2026-0412',
    docType: 'Sales Invoice',
    shortType: 'TAX INVOICE',
    date: '2026-11-22',
    dueLabel: 'Due Date',
    dueVal: '2026-12-07',
    partyLabel: 'Bill To',
    partyName: 'Apex Steel Ltd.',
    partyEmail: 'accounts@apexsteel.com',
    partyAddr: 'Plot 14, Industrial Zone · Dhaka',
    partyTaxId: 'BIN-9048120-02',
    branch: 'Dhaka HQ',
    currency: 'BDT',
    customerGroup: 'Domestic Corporate',
    isBatchInvoice: true,
    items: [
      { sku: 'ERP-LIC-01', desc: 'ERPEXTRA Enterprise License', qty: 2, unit: 'Seat', rateUsd: 1200, discPct: 5 },
      { sku: 'IMP-ONB-02', desc: 'Multi-Branch Onboarding', qty: 1, unit: 'Pkg', rateUsd: 650, discPct: 0 },
      { sku: 'TRN-FIN-03', desc: 'Finance & Compliance Training', qty: 1, unit: 'Batch', rateUsd: 350, discPct: 0 },
    ],
  },
  {
    id: 'INV-2026-0418',
    docType: 'Sales Invoice',
    shortType: 'COMMERCIAL INVOICE',
    date: '2026-11-22',
    dueLabel: 'Due Date',
    dueVal: '2026-12-12',
    partyLabel: 'Bill To',
    partyName: 'Nordic Industrial GmbH',
    partyEmail: 'ap@nordic-ind.eu',
    partyAddr: 'Hafenstrasse 44 · Hamburg, DE',
    partyTaxId: 'DE-VAT-2948102',
    branch: 'EU Regional Office',
    currency: 'EUR',
    customerGroup: 'International Export',
    isBatchInvoice: true,
    items: [
      { sku: 'MFG-MOD-01', desc: 'Manufacturing & MRP Suite', qty: 3, unit: 'Plant', rateUsd: 1450, discPct: 10 },
      { sku: 'API-HUB-04', desc: 'EDI & Carrier Integration Hub', qty: 1, unit: 'Node', rateUsd: 900, discPct: 0 },
      { sku: 'SLA-ENT-24', desc: '24/7 Enterprise Support SLA', qty: 1, unit: 'Year', rateUsd: 600, discPct: 0 },
    ],
  },
  {
    id: 'INV-2026-0421',
    docType: 'Sales Invoice',
    shortType: 'TAX INVOICE',
    date: '2026-11-22',
    dueLabel: 'Due Date',
    dueVal: '2026-12-01',
    partyLabel: 'Bill To',
    partyName: 'Metro Retail Chain',
    partyEmail: 'billing@metroretail.co',
    partyAddr: 'Agrabad Commercial Area · Chattagong',
    partyTaxId: 'BIN-5519034-08',
    branch: 'Chittagong Export Zone',
    currency: 'USD',
    customerGroup: 'Wholesale Retail',
    isBatchInvoice: true,
    items: [
      { sku: 'POS-TRM-05', desc: 'Multi-Store POS Terminal Pack', qty: 4, unit: 'Store', rateUsd: 520, discPct: 5 },
      { sku: 'WMS-SCN-02', desc: 'Barcode & Cycle Count Module', qty: 2, unit: 'WH', rateUsd: 480, discPct: 0 },
      { sku: 'LOY-CRM-01', desc: 'Retail Loyalty Engine', qty: 1, unit: 'Org', rateUsd: 400, discPct: 0 },
    ],
  },
  {
    id: 'QTN-2026-0304',
    docType: 'Quotation',
    shortType: 'QUOTATION',
    date: '2026-11-22',
    dueLabel: 'Valid Until',
    dueVal: '2026-12-22',
    partyLabel: 'Prepared For',
    partyName: 'Delta Logistics Group',
    partyEmail: 'procurement@deltalog.com',
    partyAddr: '88 Port Access Rd · Chattagong',
    partyTaxId: 'TIN-441098-88',
    branch: 'Dhaka HQ',
    currency: 'USD',
    customerGroup: 'Domestic Corporate',
    isBatchInvoice: false,
    items: [
      { sku: 'ERP-COR-01', desc: 'ERP Core Suite Annual', qty: 2, unit: 'Tier', rateUsd: 1200, discPct: 0 },
      { sku: 'WMS-ADD-02', desc: 'Multi-Warehouse Add-on', qty: 2, unit: 'WH', rateUsd: 550, discPct: 5 },
    ],
  },
  {
    id: 'PO-2026-0089',
    docType: 'Purchase Order',
    shortType: 'PURCHASE ORDER',
    date: '2026-11-22',
    dueLabel: 'Req. Delivery',
    dueVal: '2026-11-29',
    partyLabel: 'Vendor',
    partyName: 'Vertex Hardware Corp',
    partyEmail: 'orders@vertexhw.com',
    partyAddr: 'Tech Park Tower B · Dhaka',
    partyTaxId: 'TIN-778102-11',
    branch: 'Chittagong Export Zone',
    currency: 'USD',
    customerGroup: 'International Export',
    isBatchInvoice: false,
    items: [
      { sku: 'HW-SRV-09', desc: 'Server Hardware Rack Unit', qty: 2, unit: 'Unit', rateUsd: 1600, discPct: 0 },
      { sku: 'HW-SLA-03', desc: '3-Year Onsite Hardware SLA', qty: 1, unit: 'Plan', rateUsd: 650, discPct: 0 },
    ],
  },
  {
    id: 'SAL-2026-1108',
    docType: 'Employee Payslip',
    shortType: 'PAYSLIP',
    date: '2026-11-30',
    dueLabel: 'Pay Period',
    dueVal: 'Nov 01 – Nov 30',
    partyLabel: 'Employee',
    partyName: 'Tariq Hasan · Senior Engineer',
    partyEmail: 'tariq.hasan@erpextra.io',
    partyAddr: 'Emp ID: EMP-0148 · Engineering',
    partyTaxId: 'ETIN-6620194',
    branch: 'Dhaka HQ',
    currency: 'BDT',
    customerGroup: 'Domestic Corporate',
    isBatchInvoice: false,
    items: [
      { sku: 'PAY-BAS-01', desc: 'Base Monthly Salary', qty: 1, unit: 'Mo', rateUsd: 1800, discPct: 0 },
      { sku: 'PAY-ALW-02', desc: 'Housing & Overtime Allowance', qty: 2, unit: 'Block', rateUsd: 350, discPct: 0 },
    ],
  },
]

export const SAMPLE_EXTRA_ITEM = {
  sku: 'SRV-SLA-24',
  desc: '24/7 Priority Support Add-On',
  qty: 1,
  unit: 'Plan',
  rateUsd: 450,
  discPct: 0,
}

export const BLOCK_CATALOG = [
  { id: 'header', label: 'Brand Header & Logo', conditional: false },
  { id: 'party', label: 'Billing & Shipping', conditional: false },
  { id: 'items', label: 'Line Items Table', conditional: false },
  { id: 'tax_breakdown', label: 'Tax Breakdown', conditional: false },
  { id: 'bank_details', label: 'Bank Wire Details', conditional: true },
  { id: 'tax_disclaimer', label: 'Regional Tax Disclaimer', conditional: true },
  { id: 'terms', label: 'Payment Terms', conditional: true },
  { id: 'qr', label: 'Payment & Verify QR', conditional: false },
  { id: 'signatures', label: 'Authorized Signatures', conditional: false },
  { id: 'footer', label: 'Page Footer', conditional: false },
]

export const DEFAULT_CANVAS_BLOCKS = ['header', 'party', 'items', 'tax_breakdown']

export const DEFAULT_RULES = {
  bank_details: {
    mode: 'currency_not',
    value: 'BDT',
  },
  tax_disclaimer: {
    mode: 'group_is',
    value: 'International Export',
  },
  terms: {
    mode: 'always',
    value: '',
  },
}

export const ACCENT_SWATCHES = [
  { name: 'Forest', hex: '#003d06', tint: 'rgba(0, 61, 6, 0.08)' },
  { name: 'Navy', hex: '#1e3a5f', tint: 'rgba(30, 58, 95, 0.08)' },
  { name: 'Slate', hex: '#1f2937', tint: 'rgba(31, 41, 55, 0.08)' },
  { name: 'Rust', hex: '#9a3412', tint: 'rgba(154, 52, 18, 0.08)' },
]

export const DYNAMIC_TOKEN_DEFS = [
  { key: 'doc.name', label: 'Doc #' },
  { key: 'doc.party_tax_id', label: 'Tax ID' },
  { key: 'doc.branch', label: 'Branch' },
  { key: 'doc.currency', label: 'Currency' },
]

export function formatMoney(usdAmount, currencyCode) {
  const curr = CURRENCIES[currencyCode] || CURRENCIES.USD
  const converted = usdAmount * curr.fx
  const abs = Math.abs(converted)
  const formatted =
    curr.code === 'BDT'
      ? Math.round(abs).toLocaleString()
      : abs.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return `${converted < 0 ? '-' : ''}${curr.symbol}${formatted}`
}

export function computeTaxProfile({ branch, customerGroup, docType, items }) {
  let grossUsd = 0
  let discountUsd = 0
  for (const item of items) {
    const lineGross = item.qty * item.rateUsd
    const lineDisc = lineGross * ((item.discPct || 0) / 100)
    grossUsd += lineGross
    discountUsd += lineDisc
  }
  const netUsd = Math.max(0, grossUsd - discountUsd)

  let taxLines = []
  if (docType === 'Employee Payslip') {
    taxLines = [
      { label: 'Income Tax Withholding (10%)', rate: -10, amountUsd: -(netUsd * 0.1) },
      { label: 'Provident Fund Deduction (5%)', rate: -5, amountUsd: -(netUsd * 0.05) },
    ]
  } else if (branch === 'EU Regional Office') {
    taxLines = [{ label: 'Reverse-Charge VAT (EU Art. 196)', rate: 0, amountUsd: 0 }]
  } else if (customerGroup === 'International Export') {
    taxLines = [{ label: 'Zero-Rated Export VAT (0%)', rate: 0, amountUsd: 0 }]
  } else if (customerGroup === 'Wholesale Retail') {
    taxLines = [{ label: 'Standard Wholesale VAT (7.5%)', rate: 7.5, amountUsd: netUsd * 0.075 }]
  } else {
    taxLines = [
      { label: 'Standard VAT (15%)', rate: 15, amountUsd: netUsd * 0.15 },
      { label: 'Advance Income Tax / AIT (2%)', rate: 2, amountUsd: netUsd * 0.02 },
    ]
  }

  const totalTaxUsd = taxLines.reduce((sum, l) => sum + l.amountUsd, 0)
  const grandTotalUsd = netUsd + totalTaxUsd

  return {
    grossUsd,
    discountUsd,
    netUsd,
    taxLines,
    totalTaxUsd,
    grandTotalUsd,
  }
}

export function evaluateRule(rule, ctx) {
  if (!rule || rule.mode === 'always') {
    return {
      visible: true,
      shortRule: 'Always Visible',
      expression: 'Always Shown',
      reason: 'Rule set to Always Show',
      jinjaStart: '',
      jinjaEnd: '',
    }
  }

  const { branch, currency, customerGroup, grandTotalUsd } = ctx
  let visible = true
  let expression = ''
  let reason = ''
  let jinjaStart = ''

  if (rule.mode === 'currency_is') {
    visible = currency === rule.value
    expression = `Currency == ${rule.value}`
    reason = `Currency is ${currency}`
    jinjaStart = `{% if doc.currency == "${rule.value}" %}`
  } else if (rule.mode === 'currency_not') {
    visible = currency !== rule.value
    expression = `Currency != ${rule.value}`
    reason = `Currency is ${currency}`
    jinjaStart = `{% if doc.currency != "${rule.value}" %}`
  } else if (rule.mode === 'branch_is') {
    visible = branch === rule.value
    expression = `Branch == ${rule.value}`
    reason = `Branch is ${branch}`
    jinjaStart = `{% if doc.branch == "${rule.value}" %}`
  } else if (rule.mode === 'group_is') {
    visible = customerGroup === rule.value
    expression = `Group == ${rule.value}`
    reason = `Group is ${customerGroup}`
    jinjaStart = `{% if doc.customer_group == "${rule.value}" %}`
  } else if (rule.mode === 'total_gte') {
    const threshold = Number(rule.value) || 0
    visible = grandTotalUsd >= threshold
    expression = `Total >= $${threshold.toLocaleString()}`
    reason = `Base total is $${Math.round(grandTotalUsd).toLocaleString()}`
    jinjaStart = `{% if doc.base_grand_total >= ${threshold} %}`
  }

  return {
    visible,
    shortRule: expression,
    expression,
    reason,
    jinjaStart,
    jinjaEnd: jinjaStart ? '{% endif %}' : '',
  }
}

export function getRegionalBankDetails({ currency, branch }) {
  if (currency === 'EUR') {
    return {
      title: 'SEPA / IBAN Wire Transfer (EUR)',
      account: 'DE89 3704 0044 0532 0130 00',
      bank: `Commerzbank Frankfurt · BIC: COBADEFFXXX (${branch})`,
      reference: 'Quote Document # in SEPA remittance memo',
    }
  }
  if (currency === 'USD') {
    return {
      title: 'SWIFT International Wire (USD)',
      account: 'A/C: 0092-88412-USD · SWIFT: ERPXBDDH',
      bank: `Citibank NA Correspondent Clearing (${branch})`,
      reference: 'All intermediary wire fees borne by remitter',
    }
  }
  return {
    title: 'Domestic BEFTN / RTGS Clearing (BDT)',
    account: 'A/C: 112-409281-001 · Routing: 225261724',
    bank: `City Bank PLC · Gulshan Corporate Branch (${branch})`,
    reference: 'Instant settlement via NPSB / RTGS',
  }
}

export function getRegionalDisclaimer({ branch, customerGroup }) {
  if (branch === 'EU Regional Office') {
    return 'EU VAT Directive 2006/112/EC Art. 196: Reverse charge mechanism applies. Customer is liable to account for VAT in member state of establishment.'
  }
  if (customerGroup === 'International Export') {
    return 'Zero-Rated Export Supply under Section 24: Goods/Services cleared for international export outside domestic customs territory.'
  }
  if (customerGroup === 'Wholesale Retail') {
    return 'Wholesale Trade Notice: Input tax credit valid only with verified Mushak-6.3 / statutory tax invoice matching.'
  }
  return 'Domestic Corporate Statutory Notice: VAT & AIT withheld as applicable per local fiscal authority schedule.'
}

export function getRegionalTerms({ customerGroup, docType }) {
  if (docType === 'Employee Payslip') {
    return 'Confidential payroll advice. Tax & provident fund withholdings remitted directly to statutory authorities.'
  }
  if (customerGroup === 'International Export') {
    return '30% Advance TT upon order confirmation; 70% against scanned Bill of Lading / Delivery Acceptance.'
  }
  if (customerGroup === 'Wholesale Retail') {
    return 'Net 7 Days from invoice date. Rebate settlements reconciled on quarterly volume statement.'
  }
  return 'Net 15 Days via bank wire or QR pay. Late balances accrue 1.5% monthly service fee.'
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function renderBlockHtml(blockId, docData, opts) {
  const { brand, itemCols, sigCols, sigTitle, qrPos, activeTokens, ctx, taxProfile } = opts
  const { currCode } = ctx

  if (blockId === 'header') {
    return `
      <div class="b-header">
        <div class="brand-lockup">
          <div class="logo-box">${escapeHtml((brand.companyName || 'E')[0].toUpperCase())}</div>
          <div>
            <div class="comp-name">${escapeHtml(brand.companyName)}</div>
            <div class="comp-meta">${escapeHtml(brand.companyMeta)}</div>
          </div>
        </div>
        <div class="doc-meta">
          <span class="doc-tag">${escapeHtml(docData.shortType)}</span>
          <div class="doc-no">${escapeHtml(docData.id)}</div>
        </div>
      </div>`
  }

  if (blockId === 'party') {
    const tokenMap = {
      'doc.name': `Doc #: ${docData.id}`,
      'doc.party_tax_id': `Tax ID: ${docData.partyTaxId}`,
      'doc.branch': `Branch: ${ctx.branch}`,
      'doc.currency': `Currency: ${currCode}`,
    }
    const tokenHtml = activeTokens
      .filter((k) => tokenMap[k])
      .map((k) => `<span class="tok-pill">${escapeHtml(tokenMap[k])}</span>`)
      .join('')
    return `
      <div class="b-party">
        <div>
          <div class="micro">${escapeHtml(docData.partyLabel)}</div>
          <div class="party-name">${escapeHtml(docData.partyName)}</div>
          <div class="party-addr">${escapeHtml(docData.partyAddr)}</div>
        </div>
        <div class="party-right">
          <div class="micro">${escapeHtml(docData.dueLabel)}</div>
          <div class="party-name">${escapeHtml(docData.dueVal)}</div>
          ${tokenHtml ? `<div class="tok-row">${tokenHtml}</div>` : ''}
        </div>
      </div>`
  }

  if (blockId === 'items') {
    const rowsHtml = docData.items
      .map((item) => {
        const lineNet = item.qty * item.rateUsd * (1 - (item.discPct || 0) / 100)
        return `<tr>
          ${itemCols.sku ? `<td class="mono">${escapeHtml(item.sku)}</td>` : ''}
          <td>${escapeHtml(item.desc)}</td>
          <td class="center mono">${item.qty} ${escapeHtml(item.unit)}</td>
          <td class="num mono">${escapeHtml(formatMoney(item.rateUsd, currCode))}</td>
          ${itemCols.discount ? `<td class="num mono">${item.discPct || 0}%</td>` : ''}
          <td class="num mono strong">${escapeHtml(formatMoney(lineNet, currCode))}</td>
        </tr>`
      })
      .join('')

    return `
      <table class="items-tbl ${itemCols.zebra ? 'zebra' : ''}">
        <thead>
          <tr>
            ${itemCols.sku ? '<th>SKU</th>' : ''}
            <th>Description</th>
            <th class="center">Qty</th>
            <th class="num">Rate</th>
            ${itemCols.discount ? '<th class="num">Disc</th>' : ''}
            <th class="num">Amount</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>`
  }

  if (blockId === 'tax_breakdown') {
    const taxRows = taxProfile.taxLines
      .map(
        (t) => `<div class="tot-row"><span>${escapeHtml(t.label)}</span><span class="mono">${escapeHtml(formatMoney(t.amountUsd, currCode))}</span></div>`
      )
      .join('')
    return `
      <div class="b-totals">
        <div class="tot-row"><span>Gross Subtotal</span><span class="mono">${escapeHtml(formatMoney(taxProfile.grossUsd, currCode))}</span></div>
        ${taxProfile.discountUsd > 0 ? `<div class="tot-row"><span>Line Discounts</span><span class="mono">-${escapeHtml(formatMoney(taxProfile.discountUsd, currCode))}</span></div>` : ''}
        ${taxRows}
        <div class="tot-grand"><span>${docData.docType === 'Employee Payslip' ? 'Net Pay' : 'Grand Total'}</span><span class="mono">${escapeHtml(formatMoney(taxProfile.grandTotalUsd, currCode))}</span></div>
      </div>`
  }

  if (blockId === 'bank_details') {
    const bank = getRegionalBankDetails({ currency: currCode, branch: ctx.branch })
    return `
      <div class="b-callout">
        <strong>${escapeHtml(bank.title)}</strong>
        <div>${escapeHtml(bank.account)} · ${escapeHtml(bank.bank)}</div>
        <div class="muted">${escapeHtml(bank.reference)}</div>
      </div>`
  }

  if (blockId === 'tax_disclaimer') {
    return `
      <div class="b-callout b-warn">
        <strong>Statutory &amp; Tax Notice (${escapeHtml(ctx.customerGroup)})</strong>
        <div>${escapeHtml(getRegionalDisclaimer(ctx))}</div>
      </div>`
  }

  if (blockId === 'terms') {
    return `
      <div class="b-terms">
        <strong>Payment Terms:</strong> ${escapeHtml(getRegionalTerms({ customerGroup: ctx.customerGroup, docType: docData.docType }))}
      </div>`
  }

  if (blockId === 'qr') {
    return `
      <div class="b-qr ${qrPos === 'right' ? 'qr-right' : ''}">
        <div class="qr-box">QR</div>
        <div>
          <strong>Digital Verification &amp; Instant Pay</strong>
          <div class="mono muted">${escapeHtml(docData.id)} · ${escapeHtml(formatMoney(taxProfile.grandTotalUsd, currCode))}</div>
        </div>
      </div>`
  }

  if (blockId === 'signatures') {
    return `
      <div class="b-sign cols-${sigCols}">
        <div><div class="sign-line"></div><div class="muted">Prepared By · Operations Desk</div></div>
        ${sigCols === 2 ? `<div><div class="sign-line"></div><div class="muted">${escapeHtml(sigTitle)} · ${escapeHtml(brand.companyName)}</div></div>` : ''}
      </div>`
  }

  if (blockId === 'footer') {
    return `<div class="b-footer">${escapeHtml(brand.companyName)} · Generated from ERPEXTRA Print Studio · Standardized Output</div>`
  }

  return ''
}

export function printDocumentsViaIframe({
  docs,
  layout,
  brand,
  blocks,
  rules,
  itemCols,
  sigCols,
  sigTitle,
  qrPos,
  activeTokens,
}) {
  if (typeof document === 'undefined' || !docs.length) return

  const pageSize = layout === 'thermal' ? '80mm auto' : 'A4 portrait'
  const pageMargin = layout === 'thermal' ? '4mm' : '14mm'

  const pagesHtml = docs
    .map((entry) => {
      const ctx = {
        branch: entry.branch,
        currency: entry.currency,
        currCode: entry.currency,
        customerGroup: entry.customerGroup,
      }
      const taxProfile = computeTaxProfile({
        branch: entry.branch,
        customerGroup: entry.customerGroup,
        docType: entry.docType,
        items: entry.items,
      })

      const visibleBlocks = blocks.filter((id) => {
        if (!rules[id]) return true
        return evaluateRule(rules[id], {
          ...ctx,
          grandTotalUsd: taxProfile.grandTotalUsd,
        }).visible
      })

      const opts = { brand, itemCols, sigCols, sigTitle, qrPos, activeTokens, ctx, taxProfile }

      if (layout === 'multipage' && visibleBlocks.length > 3) {
        const splitIdx = Math.max(3, visibleBlocks.indexOf('items') + 1)
        const p1 = visibleBlocks.slice(0, splitIdx)
        const p2 = visibleBlocks.slice(splitIdx)
        const p1Html = p1.map((id) => renderBlockHtml(id, entry, opts)).join('')
        const p2Header = `<div class="running-hdr"><span>${escapeHtml(brand.companyName)}</span><span class="mono">${escapeHtml(entry.id)} · Page 2 of 2</span></div>`
        const p2Html = p2.map((id) => renderBlockHtml(id, entry, opts)).join('')
        return `
          <div class="doc-page">${p1Html}<div class="b-footer">Page 1 of 2 · Continued on next page</div></div>
          <div class="doc-page">${p2Header}${p2Html}</div>`
      }

      const bodyHtml = visibleBlocks.map((id) => renderBlockHtml(id, entry, opts)).join('')
      return `<div class="doc-page ${layout === 'thermal' ? 'thermal' : ''}">${bodyHtml}</div>`
    })
    .join('')

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>ERPEXTRA Print Output</title>
<style>
  @page { size: ${pageSize}; margin: ${pageMargin}; }
  body { margin: 0; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif; color: #111827; font-size: 12px; }
  .doc-page { page-break-after: always; border-top: 4px solid ${escapeHtml(brand.swatch.hex)}; padding-top: 12px; }
  .doc-page:last-child { page-break-after: auto; }
  .doc-page.thermal { max-width: 72mm; margin: 0 auto; font-size: 10px; }
  .mono { font-family: 'JetBrains Mono', ui-monospace, monospace; font-variant-numeric: tabular-nums; }
  .muted { color: #4b5563; font-size: 11px; }
  .strong { font-weight: 700; }
  .b-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #e5e7eb; padding-bottom: 10px; margin-bottom: 10px; }
  .brand-lockup { display: flex; gap: 10px; align-items: center; }
  .logo-box { width: 32px; height: 32px; border-radius: 5px; background: ${escapeHtml(brand.swatch.hex)}; color: #fff; display: grid; place-items: center; font-weight: 800; font-size: 15px; }
  .comp-name { font-weight: 700; font-size: 14px; }
  .comp-meta { font-size: 10px; color: #4b5563; }
  .doc-meta { text-align: right; }
  .doc-tag { display: inline-block; padding: 2px 7px; border-radius: 3px; background: ${escapeHtml(brand.swatch.tint)}; color: ${escapeHtml(brand.swatch.hex)}; font-size: 10px; font-weight: 700; }
  .doc-no { font-weight: 700; font-size: 13px; margin-top: 3px; }
  .b-party { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
  .party-right { text-align: right; }
  .micro { font-size: 9px; text-transform: uppercase; color: #6b7280; font-weight: 700; }
  .party-name { font-weight: 700; font-size: 12px; }
  .party-addr { font-size: 11px; color: #4b5563; }
  .tok-row { margin-top: 4px; display: flex; gap: 4px; justify-content: flex-end; flex-wrap: wrap; }
  .tok-pill { font-size: 9px; padding: 2px 5px; border: 1px solid #e5e7eb; border-radius: 3px; background: #f9fafb; }
  .items-tbl { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
  .items-tbl th, .items-tbl td { padding: 6px 8px; border-bottom: 1px solid #e5e7eb; text-align: left; }
  .items-tbl th { background: ${escapeHtml(brand.swatch.tint)}; color: ${escapeHtml(brand.swatch.hex)}; font-size: 10px; text-transform: uppercase; }
  .items-tbl.zebra tbody tr:nth-child(even) { background: #f9fafb; }
  .center { text-align: center !important; }
  .num { text-align: right !important; }
  .b-totals { width: 250px; margin-left: auto; margin-bottom: 12px; }
  .tot-row, .tot-grand { display: flex; justify-content: space-between; padding: 3px 0; }
  .tot-grand { border-top: 2px solid ${escapeHtml(brand.swatch.hex)}; color: ${escapeHtml(brand.swatch.hex)}; font-weight: 700; font-size: 13px; margin-top: 4px; padding-top: 5px; }
  .b-callout { padding: 8px 10px; border-left: 3px solid ${escapeHtml(brand.swatch.hex)}; background: #f9fafb; margin-bottom: 10px; font-size: 11px; }
  .b-callout.b-warn { border-left-color: #b45309; background: #fffbeb; }
  .b-terms { font-size: 11px; color: #374151; margin-bottom: 12px; }
  .b-qr { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
  .b-qr.qr-right { flex-direction: row-reverse; justify-content: flex-end; }
  .qr-box { width: 34px; height: 34px; border: 2px solid #111827; display: grid; place-items: center; font-weight: 800; font-size: 10px; }
  .b-sign { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; margin: 18px 0 12px; }
  .b-sign.cols-1 { grid-template-columns: 220px; }
  .sign-line { height: 1px; background: #9ca3af; margin-bottom: 4px; }
  .b-footer { border-top: 1px solid #e5e7eb; padding-top: 8px; color: #6b7280; font-size: 10px; text-align: center; }
  .running-hdr { display: flex; justify-content: space-between; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; margin-bottom: 12px; font-size: 11px; font-weight: 600; color: #4b5563; }
</style>
</head>
<body>${pagesHtml}</body>
</html>`

  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  iframe.setAttribute('aria-hidden', 'true')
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
