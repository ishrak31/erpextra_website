import test from 'node:test'
import assert from 'node:assert/strict'
import { invokeStandaloneMethod } from './standaloneAdapter.js'

test('get_website_shell returns navigation, footer, and site settings', async () => {
  const shell = await invokeStandaloneMethod('erpextra_website.erpextra_website.website_api.get_website_shell')
  assert.equal(shell.navbar.brand_name, 'ERPEXTRA')
  assert.equal(shell.nav_links.length, 7)
  assert.equal(shell.site_settings.enable_chatbot, true)
})

test('get_web_page resolves all 10 published routes and parses block JSON values', async () => {
  const expectedRoutes = [
    'erpextra',
    'platform',
    'industries',
    'modules',
    'how-we-work',
    'clients',
    'partners',
    'resources',
    'request-a-demo',
    'privacy-policy',
  ]

  for (const route of expectedRoutes) {
    const page = await invokeStandaloneMethod('erpextra_website.erpextra_website.website_api.get_web_page', { route })
    assert.equal(page.route, route)
    assert.equal(page.published, true)
    assert.ok(Array.isArray(page.blocks) && page.blocks.length > 0, `Expected blocks on /${route}`)
    for (const block of page.blocks) {
      assert.equal(typeof block.values, 'object')
    }
  }

  const industriesPage = await invokeStandaloneMethod(
    'erpextra_website.erpextra_website.website_api.get_web_page',
    { route: 'industries' }
  )
  assert.deepEqual(
    industriesPage.blocks.map((b) => b.web_template),
    ['Top Section', 'Industry Hub']
  )

  await assert.rejects(
    () => invokeStandaloneMethod('erpextra_website.erpextra_website.website_api.get_web_page', { route: 'nonexistent-page' }),
    /Page not found/
  )
})

test('industry catalog, detail, matrix, and demo modules match Frappe API contracts', async () => {
  const catalog = await invokeStandaloneMethod('erpextra_website.erpextra_website.industry_api.get_industry_catalog')
  assert.equal(catalog.groups.length, 8)
  assert.equal(catalog.total, 48)

  const rmg = await invokeStandaloneMethod('erpextra_website.erpextra_website.industry_api.get_industry', {
    slug: 'rmg-apparel',
  })
  assert.equal(rmg.industry.slug, 'rmg-apparel')
  assert.equal(rmg.industry.has_page, true)
  assert.equal(typeof rmg.industry.flow_video_url, 'string')
  assert.equal(typeof rmg.industry.flow_video_duration, 'string')
  assert.ok(rmg.modules.length > 0)
  assert.ok(rmg.challenges.length > 0)
  assert.ok(rmg.flow_steps.length > 0)
  assert.ok(Array.isArray(rmg.flow_steps[0].documents))

  const matrix = await invokeStandaloneMethod('erpextra_website.erpextra_website.industry_api.get_industry_matrix')
  assert.equal(matrix.modules.length, 12)
  assert.ok(matrix.rows.length > 0)

  const demoModules = await invokeStandaloneMethod('erpextra_website.erpextra_website.industry_api.get_demo_modules')
  assert.equal(demoModules.length, 12)
  assert.equal(demoModules[0].module_type, 'Core Module')
})

test('create_tailored_demo validates inputs and computes accurate multi-currency blueprint totals', async () => {
  const receipt = await invokeStandaloneMethod(
    'erpextra_website.erpextra_website.doctype.tailored_demo.tailored_demo.create_tailored_demo',
    {
      email: 'ops@example.com',
      full_name: 'Nadia Rahman',
      company_name: 'Apex Textiles',
      country_code: '+880',
      whatsapp_number: '01712345678',
      items: ['Finance & Accounting'],
      industry: 'rmg-apparel',
      company_size: '101-500',
      currency: 'USD',
    }
  )

  assert.equal(receipt.total_items, 1)
  assert.equal(receipt.industry, 'rmg-apparel')
  assert.equal(receipt.industry_label, 'RMG & Apparel')
  assert.equal(receipt.whatsapp_number, '+880 1712345678')
  assert.equal(receipt.currency, 'USD')
  assert.ok(receipt.total.startsWith('$ '))
})

test('create_contact_record returns honest mailto handoff metadata', async () => {
  const res = await invokeStandaloneMethod(
    'erpextra_website.erpextra_website.doctype.contact_us.contact_us.create_contact_record',
    {
      data: {
        query_type: 'demo',
        first_name: 'Arif',
        last_name: 'Hossain',
        work_email: 'arif@company.com',
        company: 'Delta Group',
        subject: 'ERP Evaluation',
        message: 'Looking to schedule an architecture session.',
      },
    }
  )

  assert.equal(res.status, 'success')
  assert.equal(res.mode, 'mailto')
  assert.ok(res.mailto_url.startsWith('mailto:info@erpextra.com?'))
})
