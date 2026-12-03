const BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || '/'

export const DEFAULT_WALKTHROUGH_VIDEO_URL = `${BASE_URL.replace(/\/?$/, '/')}videos/demo-walkthrough.mp4`
export const DEFAULT_WALKTHROUGH_POSTER_URL = `${BASE_URL.replace(/\/?$/, '/')}videos/demo-walkthrough-poster.webp`

/**
 * Domain-accurate editorial showcase copy keyed by module title.
 *
 * CMS fields (`card_overview`, `business_purpose`, `documentation_intro`,
 * `feature_details`, `video_url`, `video_poster`, `video_duration`) override or
 * extend these defaults cleanly when provided.
 */
export const MODULE_SHOWCASE_OVERRIDES = {
  'Finance & Accounting': {
    overview:
      'Every sales invoice, supplier bill, payroll run, and stock movement posts directly into a unified chart of accounts with real-time subledger reconciliation. Finance teams close periods faster because customer receivables, vendor payables, tax ledgers, and multi-currency revaluations share a single source of truth without manual spreadsheet consolidation.',
    businessPurpose:
      'Maintain audit-ready general ledger integrity across multiple companies, branches, and cost centers while giving CFOs live visibility into cash position, trial balance, profit and loss, and balance sheet performance.',
    workflowNarrative:
      'Automated bank feed matching clears routine settlements in minutes, while configurable voucher approval rules and fiscal period locks prevent unauthorized backdated entries before statements are finalized.',
    featureDetails: {
      GL: 'Multi-company, multi-currency general ledger with cost-center dimensions, automated journal templates, and strict fiscal period locking.',
      'AR/AP': 'Customer invoicing, dunning reminders, credit-limit checks, supplier bill matching, and aging schedules tied directly to payment entries.',
      'Bank Recon': 'Statement import and rule-based clearing that reconciles bank and mobile-money accounts against posted ledger vouchers.',
    },
    video: {
      title: 'Finance & Accounting — Operational Walkthrough',
      subtitle: 'Follow transactions from subledger voucher approval through automated bank reconciliation and live financial statements.',
    },
  },
  'HR & Payroll': {
    overview:
      'Manage the complete employee lifecycle from onboarding and shift rosters to leave accruals, biometric attendance sync, and statutory payroll execution. Salary structures, tax slabs, loans, and overtime rules calculate deterministically each pay cycle and post straight to departmental cost centers.',
    businessPurpose:
      'Eliminate manual payroll spreadsheets and compliance errors while giving every employee self-service access to payslips, leave requests, expense claims, and tax certificates.',
    workflowNarrative:
      'HR teams configure multi-grade compensation policies once, review exception-only attendance variances before cutoff, and generate bank disbursement files alongside balanced accounting entries in one run.',
    featureDetails: {
      Attendance: 'Biometric device sync, shift scheduling, late/early grace policies, and geo-verified check-ins rolled straight into payable days.',
      Leave: 'Accrual policies, carry-forward caps, holiday calendars, and line-manager approvals with live balance visibility.',
      Payroll: 'Configurable earnings, deductions, loan repayments, arrears, and batch salary slip processing with bank transfer exports.',
      ESS: 'Employee Self-Service workspace for leave applications, expense reimbursements, tax declarations, and downloadable payslips.',
      Compliance: 'Statutory tax withholding slabs, provident fund ledgers, and audit-ready regulatory schedules.',
    },
    video: {
      title: 'HR & Payroll — Operational Walkthrough',
      subtitle: 'See how attendance rosters, leave approvals, and statutory salary runs connect into one payroll workflow.',
    },
  },
  'Sales & CRM': {
    overview:
      'Guide commercial teams from initial lead capture and qualification through versioned quotations, confirmed sales orders, warehouse dispatch, and final collections. Customer pricing rules, promotional discounts, tax templates, and credit limits apply automatically at quotation and order entry.',
    businessPurpose:
      'Shorten quote-to-cash cycle times and keep account managers, warehouse dispatchers, and finance controllers aligned around live pipeline and fulfillment status.',
    workflowNarrative:
      'Representatives convert approved quotations into sales orders in a single click, reserve available stock immediately, and let customers track deliveries and invoices through a dedicated portal.',
    featureDetails: {
      CRM: 'Lead assignment, opportunity stages, activity timelines, and territory-scoped conversion analytics.',
      Quotation: 'Multi-currency quotes with tiered price lists, margin guardrails, print templates, and revision history.',
      Sales: 'Customer master governance, credit exposure checks, payment terms, and salesperson commission tracking.',
      Order: 'Confirmed sales orders linked directly to stock reservation, production planning, delivery notes, and billing.',
      Pipeline: 'Weighted revenue forecasting by stage, territory, product line, and account owner.',
    },
    video: {
      title: 'Sales & CRM — Operational Walkthrough',
      subtitle: 'Trace an opportunity from quotation approval to stock reservation, delivery, and customer invoicing.',
    },
  },
  'Purchase Management': {
    overview:
      'Standardize procurement from departmental material requisitions and supplier RFQs through comparative quotation scoring, approved purchase orders, goods receipts, and vendor billing. Automated three-way matching verifies ordered quantities and negotiated rates against warehouse receipts before payables are approved.',
    businessPurpose:
      'Control maverick spend, prevent duplicate or over-billed vendor invoices, and benchmark supplier lead times and quality across every purchasing category.',
    workflowNarrative:
      'Buyers consolidate approved requisitions from multiple branches into competitive RFQs, route high-value purchase orders through tiered sign-off chains, and track landed costs accurately into inventory valuation.',
    featureDetails: {
      'PR/PO': 'Departmental purchase requisitions converted cleanly into budget-checked purchase orders with tiered approvals.',
      RFQ: 'Multi-vendor requests for quotation with side-by-side supplier rate, lead-time, and terms comparison.',
      '3-Way Match': 'Automated verification across Purchase Order, Goods Receipt Note, and Supplier Invoice before payment release.',
      Vendor: 'Approved vendor catalogs, price agreements, tax withholding profiles, and on-time delivery scorecards.',
    },
    video: {
      title: 'Purchase Management — Operational Walkthrough',
      subtitle: 'Watch requisitions move through vendor RFQ comparison, PO sign-off, goods receipt, and three-way invoice matching.',
    },
  },
  'Inventory & Warehouse': {
    overview:
      'Track every SKU across warehouses, transit zones, and bin locations with real-time ledger precision. Batch numbers, expiry dates, serial tracking, and item variants remain traceable from supplier receipt through internal transfers, production consumption, and customer dispatch.',
    businessPurpose:
      'Prevent stockouts and dead-stock buildup while maintaining exact perpetual inventory valuation (FIFO or moving average) synchronized directly with the general ledger.',
    workflowNarrative:
      'Automated reorder thresholds trigger purchase or transfer requests before safety stock runs dry, while perpetual cycle counts reconcile physical shelves without halting warehouse operations.',
    featureDetails: {
      'Multi-WH': 'Hierarchical warehouse trees, bin-level putaway, inter-branch stock transfers, and in-transit tracking.',
      'Batch/Serial': 'End-to-end lot genealogy, shelf-life expiry enforcement (FEFO), and individual serial warranty lookup.',
      Valuation: 'Real-time FIFO and weighted-average costing with landed freight, customs, and handling apportionment.',
      Reorder: 'SKU-per-warehouse minimum stock rules that generate replenishment requests or purchase drafts automatically.',
    },
    video: {
      title: 'Inventory & Warehouse — Operational Walkthrough',
      subtitle: 'Explore multi-warehouse stock ledgers, batch/serial traceability, landed valuation, and automated replenishment.',
    },
  },
  'Budgeting & Cost Control': {
    overview:
      'Define annual, quarterly, or monthly budgets across accounts, cost centers, branches, and projects, then enforce spending discipline at the moment requisitions, purchase orders, and expense vouchers are submitted. Live commitment tracking accounts for both booked actuals and open purchase commitments.',
    businessPurpose:
      'Shift financial control from post-mortem month-end variance explanations to proactive, real-time spend governance across every operating unit.',
    workflowNarrative:
      'Configurable tolerance actions warn or block overspend automatically unless escalated for executive exception sign-off, keeping departmental leads accountable without slowing routine approvals.',
    featureDetails: {
      Budget: 'Fiscal and periodic budget distributions by GL account, project, branch, and seasonal allocation curve.',
      'Cost Center': 'Hierarchical profit and cost centers that capture direct expenses and shared overhead allocations.',
      Variance: 'Real-time committed plus actuals vs. budget reporting with transaction-level drill-down.',
    },
    video: {
      title: 'Budgeting & Cost Control — Operational Walkthrough',
      subtitle: 'See how live budget checks validate purchase commitments and surface cost-center variances immediately.',
    },
  },
  Manufacturing: {
    overview:
      'Orchestrate discrete and process production from multi-level Bills of Materials (BOMs) and workstation routings through material requirements planning (MRP), shop-floor work orders, backflushing, and finished-goods costing. Material availability, machine capacity, and subcontracted steps stay visible on one schedule.',
    businessPurpose:
      'Improve shop-floor throughput, reduce material scrap, and capture true unit manufacturing costs across raw materials, labor, and workstation overhead.',
    workflowNarrative:
      'Planners explode sales forecasts or confirmed orders into material transfer requests and work orders, while operators log job-card completions, scrap quantities, and in-process inspections directly from the floor.',
    featureDetails: {
      BOM: 'Multi-level, versioned Bills of Materials with alternative items, scrap percentages, and routing operations.',
      'Work Order': 'Shop-floor execution orders linking material issue, workstation job cards, and finished goods receipt.',
      Capacity: 'Workstation shift calendars, bottleneck load balancing, and realistic promise-date scheduling.',
      WIP: 'Live work-in-progress valuation, floor stock balances, and stage-by-stage completion telemetry.',
    },
    video: {
      title: 'Manufacturing — Operational Walkthrough',
      subtitle: 'Follow production planning from multi-level BOM explosion through shop-floor job cards and finished goods costing.',
    },
  },
  'Project Management': {
    overview:
      'Connect project delivery directly to procurement, timesheets, inventory consumption, and milestone billing. Project managers structure phases, dependencies, and resource assignments while finance tracks live project revenue, billable hours, direct purchases, and gross margin without reconciling separate tools.',
    businessPurpose:
      'Deliver client and capital projects on schedule and protect project margins by linking every hour logged and material purchased to its contract budget.',
    workflowNarrative:
      'Teams log time and field expenses against tasks, trigger customer invoices automatically when delivery milestones are signed off, and review live project P&L across active portfolios.',
    featureDetails: {
      Gantt: 'Interactive task hierarchies, dependencies, critical milestones, and assignee workload views.',
      'Time Log': 'Approval-ready timesheets capturing billable and non-billable hours for both payroll costing and client billing.',
      Billing: 'Fixed-price milestone invoicing, time-and-materials billing runs, and retention tracking.',
      Profitability: 'Real-time project margin statements combining billed revenue, labor cost, purchases, and stock issues.',
    },
    video: {
      title: 'Project Management — Operational Walkthrough',
      subtitle: 'See how task schedules, timesheets, procurement costs, and milestone invoices stay unified per project.',
    },
  },
  'Logistics & Delivery': {
    overview:
      'Coordinate outbound dispatch from packing slips and vehicle load planning through optimized delivery routes, driver manifests, proof-of-delivery capture, and reverse-logistics returns. Warehouse teams and fleet coordinators work from synchronized pick-pack-ship queues.',
    businessPurpose:
      'Cut fleet fuel and dispatch overhead, eliminate missed delivery windows, and maintain clean accountability across own-fleet vehicles and third-party couriers.',
    workflowNarrative:
      'Approved sales orders group automatically by delivery zone and vehicle capacity, generating sequentially ordered trip sheets and updating customer billing and stock ledgers upon confirmed drop-off.',
    featureDetails: {
      Routes: 'Territory and zone-based trip consolidation with multi-stop sequencing and vehicle capacity checks.',
      Delivery: 'Pick lists, packing slips, gate passes, and delivery notes linked straight to sales orders and stock.',
      Returns: 'Structured RMA intake,damaged-goods quarantine warehouses, and automated credit-note adjustments.',
      Tracking: 'Trip status milestones, driver assignment logs, and third-party carrier shipment references.',
    },
    video: {
      title: 'Logistics & Delivery — Operational Walkthrough',
      subtitle: 'Follow outbound orders through route consolidation, vehicle dispatch, proof of delivery, and return handling.',
    },
  },
  Maintenance: {
    overview:
      'Keep production machinery, utility plants, and service fleets running reliably with centralized asset registries, preventive maintenance calendars, breakdown tickets, technician dispatch, and spare-parts reservations. Meter readings and calendar intervals generate service schedules before failures occur.',
    businessPurpose:
      'Minimize unplanned equipment downtime, extend capital asset lifespan, and control maintenance spare-parts spend across plants and facilities.',
    workflowNarrative:
      'When a breakdown or preventive trigger fires, technicians receive mobile-ready checklists with pre-reserved spare parts from inventory, logging root causes and repair hours directly against the asset.',
    featureDetails: {
      'PM Schedule': 'Time-based and meter-based preventive maintenance plans with automated technician reminders.',
      'Work Order': 'Corrective and preventive repair orders tracking checklists, labor hours, and safety sign-offs.',
      Spares: 'Direct spare-parts reservation and consumption from warehouse stock rolled into asset maintenance cost.',
    },
    video: {
      title: 'Maintenance — Operational Walkthrough',
      subtitle: 'See preventive maintenance calendars, breakdown work orders, and spare-parts inventory work together.',
    },
  },
  'Fixed Asset Management': {
    overview:
      'Govern capital assets from procurement capitalization and barcode tagging through automated monthly depreciation postings, inter-branch custodian transfers, revaluations, insurance renewals, and eventual disposal or write-off.',
    businessPurpose:
      'Ensure accurate statutory and book depreciation schedules while maintaining physical custody accountability for every piece of equipment, vehicle, and facility asset.',
    workflowNarrative:
      'Capitalized supplier receipts create draft asset records automatically, compute multi-book depreciation entries on schedule, and record gain or loss cleanly when assets are sold or retired.',
    featureDetails: {
      Depreciation: 'Automated straight-line, double-declining, and written-down-value schedules across tax and accounting books.',
      Disposal: 'Sale, scrap, and write-off workflows that post accumulated depreciation clearance and net gain/loss entries.',
      Insurance: 'Policy coverage tracking, warranty expiration alerts, and physical location/custodian audit trails.',
    },
    video: {
      title: 'Fixed Asset Management — Operational Walkthrough',
      subtitle: 'Trace capital equipment from purchase capitalization through automated depreciation and custody tracking.',
    },
  },
  'Quality Control': {
    overview:
      'Embed structured quality gates directly into incoming goods receipts, in-process manufacturing stages, and pre-dispatch inspections. Parameterized templates validate measurements, tolerances, and visual checks before stock is released into sellable warehouses.',
    businessPurpose:
      'Catch supplier defects and production drift early, enforce ISO and regulatory traceability, and reduce customer returns and warranty claims.',
    workflowNarrative:
      'Failed readings quarantine affected batches automatically, open non-conformance reports (NCRs) with root-cause and corrective/preventive actions (CAPA), and feed vendor and line quality scorecards.',
    featureDetails: {
      Inspection: 'Configurable sampling plans and numeric/qualitative acceptance criteria at receipt, WIP, and dispatch.',
      NCR: 'Non-conformance logging, quarantined lot routing, root-cause investigation, and CAPA sign-off workflows.',
      'QC Dashboard': 'First-pass yield, defect pareto charts, and vendor rejection rate analytics.',
    },
    video: {
      title: 'Quality Control — Operational Walkthrough',
      subtitle: 'Watch incoming and in-process inspections enforce acceptance tolerances and trigger CAPA workflows.',
    },
  },
  'Role & Permission Management': {
    overview:
      'Enforce defense-in-depth access governance across every module, document type, workflow action, and sensitive field. Combine reusable role profiles with organizational scope rules (company, branch, warehouse, cost center, or territory) so users only view and act on records within their mandate.',
    businessPurpose:
      'Satisfy internal audit segregation-of-duties requirements and protect confidential payroll, margin, and financial records without creating administrative bottlenecks.',
    workflowNarrative:
      'Security administrators compose role templates aligned to the org chart, mask sensitive pricing or salary columns per role, restrict exports, and review immutable permission and login audit trails.',
    featureDetails: {
      RBAC: 'Granular read, write, create, submit, cancel, amend, print, and export rights per document type.',
      'Field Perms': 'Permission-level masking that hides or locks unit costs, margins, bank details, and compensation fields.',
      Audit: 'Complete security logs covering permission changes, document views, session IPs, and approval transitions.',
    },
    video: {
      title: 'Role & Permission Management — Operational Walkthrough',
      subtitle: 'Configure role matrices, branch-scoped visibility rules, and field-level masking with full auditability.',
    },
  },
  'Internal Communication': {
    overview:
      'Keep operational discussions, @mentions, review notes, follow-up tasks, and scheduled meetings anchored directly on the invoices, orders, projects, and tickets they belong to. Teams collaborate in context without losing decisions across disconnected chat apps or email threads.',
    businessPurpose:
      'Accelerate cross-department handoffs and preserve a permanent, searchable decision trail alongside every business transaction.',
    workflowNarrative:
      'Tagging a colleague on a purchase order or customer issue notifies them instantly with deep-link context, logs their reply on the document timeline, and tracks assigned action items to completion.',
    featureDetails: {
      Chat: 'Real-time direct and channel messaging alongside contextual comment threads on any ERP record.',
      ToDo: 'Assigned action items with priorities, due dates, and automatic back-links to the originating voucher.',
      Mentions: 'Instant in-app and email @mention notifications that bring reviewers straight to the exact record.',
      Events: 'Shared calendars, meeting invites, and milestone reminders linked to customers, projects, and teams.',
    },
    video: {
      title: 'Internal Communication — Operational Walkthrough',
      subtitle: 'See how record timelines, @mentions, tasks, and shared calendars keep teams aligned in context.',
    },
  },
  'Document Management': {
    overview:
      'Centralize commercial contracts, supplier certificates, signed delivery notes, compliance filings, and SOPs in an access-controlled repository linked natively to ERP transactions. Version history, structured folders, and digital signature workflows eliminate paper bottlenecks.',
    businessPurpose:
      'Replace scattered network drives and physical filing cabinets with instant audit retrieval and role-governed document security.',
    workflowNarrative:
      'Uploaded attachments inherit parent record permissions automatically, maintain clean version lineages when revised, and surface instantly through full-text metadata search during audits.',
    featureDetails: {
      Versioning: 'Automatic revision history, check-in notes, and rollback protection on updated policies and contracts.',
      eSign: 'Structured approval stamps and digital signature capture embedded into document sign-off workflows.',
      Sharing: 'Role-scoped internal folders and expiring external links with granular view and download controls.',
    },
    video: {
      title: 'Document Management — Operational Walkthrough',
      subtitle: 'Explore transaction-linked attachments, version control, digital sign-offs, and governed sharing.',
    },
  },
  'Reporting & Analytics': {
    overview:
      'Turn live transactional data into board-ready financial statements, pivot tables, operational aging grids, and role-specific KPI dashboards without exporting to external BI pipelines. Every metric drills straight down to the underlying ledger entries and source vouchers.',
    businessPurpose:
      'Equip executives and operational leads with trustworthy, real-time answers across finance, inventory, sales, and production from one governed data model.',
    workflowNarrative:
      'Analysts build custom grouped reports visually, pin live charts onto department workspaces, and schedule automated morning or month-end PDF/Excel digests to stakeholders.',
    featureDetails: {
      'Report Builder': 'No-code column selection, multi-level grouping, custom formulas, and saved team filter presets.',
      Charts: 'Interactive trend lines, bar comparisons, funnels, and variance visualizations tied to live queries.',
      KPI: 'Role-scoped scorecards with threshold indicators and one-click drill-down to source records.',
    },
    video: {
      title: 'Reporting & Analytics — Operational Walkthrough',
      subtitle: 'Build grouped operational reports, interactive KPI dashboards, and scheduled executive digests.',
    },
  },
  'Integration Hub': {
    overview:
      'Connect ERPExtra cleanly with banks, e-commerce storefronts, payment gateways, 3PL carriers, biometric hardware, and legacy enterprise systems through authenticated REST APIs, event-driven webhooks, and managed connectors.',
    businessPurpose:
      'Eliminate double data entry and brittle CSV batch scripts while maintaining strict payload validation, retry resilience, and API observability.',
    workflowNarrative:
      'Administrators issue scoped API credentials, subscribe outbound webhooks to document lifecycle events with HMAC signing, and monitor payload delivery logs and automatic retries from one console.',
    featureDetails: {
      'REST API': 'Token-authenticated, role-governed CRUD and RPC endpoints for every standard and custom document type.',
      Webhooks: 'Event-driven outbound JSON payloads on save, submit, or cancel with retry queues and signature verification.',
      Connectors: 'Pre-built integration patterns for storefronts, payment processors, SMS/email gateways, and biometric devices.',
    },
    video: {
      title: 'Integration Hub — Operational Walkthrough',
      subtitle: 'Inspect REST API endpoints, event-driven webhook pipelines, and external connector monitoring.',
    },
  },
  'System Administration': {
    overview:
      'Operate multi-company deployments with confidence from a unified administration console covering entity provisioning, custom domains, automated encrypted backups, background worker queues, error telemetry, and zero-downtime maintenance windows.',
    businessPurpose:
      'Give IT and platform operations teams complete visibility and control over reliability, data recovery, and multi-entity governance.',
    workflowNarrative:
      'Platform admins onboard new subsidiaries with shared or independent master data, verify scheduled off-site backup snapshots, and monitor background job latency and health metrics proactively.',
    featureDetails: {
      'Multi-Company': 'Centralized group structures with inter-company transactions, shared masters, and consolidated reporting.',
      Backup: 'Automated scheduled database and file snapshots with encrypted off-site retention and verified restore workflows.',
      Monitoring: 'Background queue telemetry, scheduler run logs, error diagnostics, and system health checks.',
    },
    video: {
      title: 'System Administration — Operational Walkthrough',
      subtitle: 'Review multi-company setup, scheduled backup policies, queue monitoring, and system diagnostics.',
    },
  },
  'POS & Retail Management': {
    overview:
      'Run high-throughput retail counters and multi-store chains with a fast barcode-ready Point of Sale interface that supports split tenders, promotional rules, loyalty points, shift cash reconciliations, and offline resilience synchronized directly with central inventory and accounting.',
    businessPurpose:
      'Keep store checkout queues moving even during connectivity drops while giving headquarters real-time visibility into store sales, margins, and stock replenishment.',
    workflowNarrative:
      'Cashiers scan items, apply member loyalty redemptions, and close shifts with guided denomination counts that post consolidated retail revenue and stock deductions automatically.',
    featureDetails: {
      POS: 'Keyboard and touch-optimized checkout terminal with barcode scanning, hold/resume bills, and offline sync.',
      'Loyalty Chain': 'Tiered customer point accrual, redemption rules, gift vouchers, and chain-wide member lookup.',
      Shops: 'Store-specific price lists, register profiles, shift opening/closing reconciliations, and branch replenishment.',
    },
    video: {
      title: 'POS & Retail Management — Operational Walkthrough',
      subtitle: 'See fast barcode checkout, split tenders, loyalty redemption, and shift closing sync with central ERP.',
    },
  },
  'Healthcare Management': {
    overview:
      'Coordinate clinical and hospital administration across patient registration, practitioner appointment scheduling, outpatient (OPD) consultations, inpatient (IPD) bed management, diagnostic laboratory orders, pharmacy dispensing, and consolidated insurance or cash billing.',
    businessPurpose:
      'Deliver safer, faster patient journeys while keeping clinical consumables, pharmacy batch expiries, and hospital revenue cycles tightly controlled.',
    workflowNarrative:
      'Clinicians record vitals, prescriptions, and lab requests on unified patient encounters, routing orders straight to laboratory benches and pharmacy counters with automatic billing capture.',
    featureDetails: {
      'OPD/IPD': 'Appointment slots, clinical encounter notes, ward/bed occupancy transfers, and discharge summaries.',
      Lab: 'Diagnostic sample collection, test result templates, reference ranges, and instant clinician availability.',
      Pharmacy: 'Prescription-linked dispensing with strict FEFO batch/expiry control and automated stock replenishment.',
    },
    video: {
      title: 'Healthcare Management — Operational Walkthrough',
      subtitle: 'Follow a patient journey from registration and consultation through lab diagnostics, pharmacy, and billing.',
    },
  },
  'Real Estate & Construction': {
    overview:
      'Manage property development and contracting lifecycles from project BOQs, subcontractor work orders, and site material issues through unit inventory, buyer reservations, milestone-linked installment schedules, and final handover documentation.',
    businessPurpose:
      'Protect project cash flow by aligning construction progress on site with subcontractor certifications and buyer installment collections.',
    workflowNarrative:
      'Site engineers certify measured work against BOQ lines to release subcontractor retention-adjusted bills, while sales teams manage unit bookings, payment plans, and automated installment reminders.',
    featureDetails: {
      Booking: 'Tower/plot unit availability matrices, buyer reservation agreements, and ownership transfer workflows.',
      Installment: 'Milestone and calendar-based payment schedules, demand letters, late-fee rules, and collection ledgers.',
      Subcontract: 'BOQ rate contracts, measurement books, running account (RA) bills, and retention money tracking.',
    },
    video: {
      title: 'Real Estate & Construction — Operational Walkthrough',
      subtitle: 'Connect project BOQs and subcontractor billing with unit bookings, installment plans, and handover.',
    },
  },
  'Hospitality (Hotel & Restaurant)': {
    overview:
      'Unify front-desk property management, room reservations, housekeeping status, banquet events, and restaurant/F&B point-of-sale onto a single guest folio and back-office accounting ledger.',
    businessPurpose:
      'Elevate guest service speed from check-in to checkout while controlling F&B recipe costs, minibar shrinkage, and daily night-audit revenue.',
    workflowNarrative:
      'Room charges, restaurant KOTs, spa bookings, and minibar consumption post straight to the active guest folio, while housekeeping updates room readiness in real time for front-desk arrivals.',
    featureDetails: {
      PMS: 'Room rack availability, group bookings, check-in/out workflows, rate plans, and consolidated guest folios.',
      'F&B': 'Table management, kitchen order tickets (KOT), recipe BOM food-costing, and room-charge posting.',
      POS: 'Fast bar, café, and banquet billing with split checks, service charges, and shift settlements.',
      Housekeeping: 'Live room status boards (dirty, inspected, ready), linen tracking, and maintenance ticket escalation.',
    },
    video: {
      title: 'Hospitality — Operational Walkthrough',
      subtitle: 'See reservations, housekeeping boards, restaurant KOTs, and guest folio settlements operate in sync.',
    },
  },
  'RMG & Textile': {
    overview:
      'Purpose-built for apparel and textile exporters managing buyer inquiries, style pre-costing, TNA critical-path calendars, fabric and trim consumption norms, cutting/sewing/finishing floor bundles, inline AQL inspections, and export LC commercial documentation.',
    businessPurpose:
      'Protect razor-thin garment margins by controlling fabric wastage, preventing shipment delays, and maintaining full buyer compliance traceability.',
    workflowNarrative:
      'Merchandisers lock style BOMs and consumption allowances against master LCs, issue fabric rolls by shade/lot to cutting tables, track hourly line output, and generate packing lists and export invoices.',
    featureDetails: {
      Style: 'Style master variants (size/color matrices), pre-costing vs. actual order costing, and buyer TNA milestones.',
      Cutting: 'Marker planning, fabric roll shade/shrinkage tracking, bundle ticketing, and sewing/finishing line WIP.',
      Shipment: 'Carton packing assortments, commercial invoices, export LC utilization, and forwarder handover.',
      Compliance: 'Buyer audit checklists, needle/chemical logs, social compliance records, and lot traceability.',
    },
    video: {
      title: 'RMG & Textile — Operational Walkthrough',
      subtitle: 'Trace an export order from style costing and fabric requisition through line WIP and shipment compliance.',
    },
  },
  'Distribution & Trading': {
    overview:
      'Power high-volume wholesale and FMCG distribution networks with multi-tier price lists, promotional schemes, territory and beat planning, van-sales stock accounting, strict customer credit enforcement, and secondary distributor sales visibility.',
    businessPurpose:
      'Maximize territory coverage and order fill rates while keeping receivables aging and distributor credit exposure firmly under policy limits.',
    workflowNarrative:
      'Field reps capture beat orders or settle van-load stock on the route, credit holds block risky dispatches automatically until cleared, and trade schemes apply free-goods or slab rebates accurately on invoices.',
    featureDetails: {
      'Van Sales': 'Mobile vehicle warehouse loading, on-spot invoicing, cash/digital collection, and end-of-day stock return reconciliation.',
      'Beat Plan': 'Territory mapping, recurring retailer visit routes, and field-rep order capture productivity metrics.',
      'Credit Limit': 'Automated credit-days and exposure checks across open orders, post-dated checks, and overdue invoices.',
    },
    video: {
      title: 'Distribution & Trading — Operational Walkthrough',
      subtitle: 'Explore territory beat plans, van-sales stock reconciliation, trade schemes, and credit-limit controls.',
    },
  },
}

// Canonical aliases so alternate module titles resolve the same rich editorial data
MODULE_SHOWCASE_OVERRIDES['Inventory Management'] = MODULE_SHOWCASE_OVERRIDES['Inventory & Warehouse']
MODULE_SHOWCASE_OVERRIDES['Supply Chain'] = MODULE_SHOWCASE_OVERRIDES['Logistics & Delivery']
MODULE_SHOWCASE_OVERRIDES['Asset Management'] = MODULE_SHOWCASE_OVERRIDES['Fixed Asset Management']
MODULE_SHOWCASE_OVERRIDES['POS & Retail'] = MODULE_SHOWCASE_OVERRIDES['POS & Retail Management']
MODULE_SHOWCASE_OVERRIDES['Healthcare'] = MODULE_SHOWCASE_OVERRIDES['Healthcare Management']
MODULE_SHOWCASE_OVERRIDES['Real Estate'] = MODULE_SHOWCASE_OVERRIDES['Real Estate & Construction']

export function tagList(tags) {
  if (!tags) return []
  return String(tags)
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
}

function buildFallbackOverview(title, shortIntro, tags) {
  const cleanIntro = String(shortIntro || '').trim().replace(/\.$/, '')
  const scopeClause = tags.length
    ? ` across ${tags.slice(0, 4).join(', ')}`
    : ' across connected operational workflows'
  if (cleanIntro) {
    return `${cleanIntro}. Every transaction in ${title} runs on ERPExtra’s shared data model${scopeClause}, ensuring downstream approvals, stock balances, and financial entries update automatically without duplicate entry.`
  }
  return `${title} unifies daily transactions, approvals, and reporting${scopeClause} on ERPExtra’s shared operational database so teams work from live, audit-ready records.`
}

function buildFallbackPurpose(title) {
  return `Standardize ${title.toLowerCase()} execution across branches and departments with role-based permissions, complete document audit trails, and real-time operational KPIs.`
}

export function getModuleShowcaseData(card, index, total) {
  const title = String(card?.card_title || `Module ${index + 1}`).trim()
  const override = MODULE_SHOWCASE_OVERRIDES[title] || {}
  const tags = tagList(card?.card_tags)
  const shortIntro = String(card?.card_desc || '').trim()

  const overview =
    String(card?.card_overview || override.overview || '').trim() ||
    buildFallbackOverview(title, shortIntro, tags)

  const businessPurpose =
    String(card?.business_purpose || override.businessPurpose || '').trim() ||
    buildFallbackPurpose(title)

  const workflowNarrative = String(
    card?.documentation_intro ||
      override.workflowNarrative ||
      override.documentationIntro ||
      ''
  ).trim()

  const features = tags.map((tag, tagIndex) => {
    const detail = String(
      card?.feature_details?.[tag] || override.featureDetails?.[tag] || ''
    ).trim()
    return {
      number: String(tagIndex + 1).padStart(2, '0'),
      name: tag,
      description:
        detail ||
        `Configurable ${tag} workflows, role-scoped permissions, and real-time reporting integrated natively within ${title}.`,
    }
  })

  const customVideoUrl = String(card?.video_url || override.video?.url || '').trim()
  const effectiveVideoUrl = customVideoUrl || DEFAULT_WALKTHROUGH_VIDEO_URL
  const customPoster = String(card?.video_poster || override.video?.poster || '').trim()
  const videoPoster =
    customPoster || (!customVideoUrl ? DEFAULT_WALKTHROUGH_POSTER_URL : '')
  const videoDuration = String(card?.video_duration || override.video?.duration || '').trim()

  const paragraphs = [overview, businessPurpose, workflowNarrative].filter(Boolean)

  return {
    indexNumber: String(index + 1).padStart(2, '0'),
    totalNumber: String(Math.max(total, 1)).padStart(2, '0'),
    title,
    shortIntro,
    tags,
    overview,
    businessPurpose,
    workflowNarrative,
    paragraphs,
    features,
    video: {
      url: effectiveVideoUrl,
      customUrl: customVideoUrl,
      isDefaultWalkthrough: !customVideoUrl,
      poster: videoPoster,
      duration: videoDuration,
      title: override.video?.title || `${title} — Operational Walkthrough`,
      subtitle:
        override.video?.subtitle ||
        `Explore how ${title} connects daily execution, approvals, and live reporting inside ERPExtra.`,
      hasVideo: Boolean(effectiveVideoUrl),
    },
  }
}
