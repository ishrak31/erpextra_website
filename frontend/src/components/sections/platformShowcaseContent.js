import { sanitizeCopy } from './sectionHelpers'

/**
 * Structured capability showcase metadata keyed by trimmed Platform Pillar item title.
 *
 * Supports live interactive demos by default (`demoId`, `demoPillar`, `demoBadge`,
 * `taskPrompt`) plus optional GIF/video overrides (`gif_url`, `video_url`, `video_poster`,
 * `video_duration`, `preferred_media`) from CMS fields.
 */
export const PLATFORM_SHOWCASE_DATA = {
  'Custom Print Formats': {
    demoId: 'print-formats',
    demoPillar: 'customization',
    demoBadge: 'INV-2026-0412',
    taskPrompt:
      'Drag blocks to reorder, switch A4 / Thermal / Multi-Page, change Branch or Currency to test conditional rules, or click Print / PDF, Email, and Batch.',
    tourSteps: [
      {
        target: 'pf-palette',
        actionSelector: 'add-bank',
        dropSelector: 'pf-sheet',
        dragChipLabel: 'Bank Wire Details',
        actionKey: 'add-bank',
        cursorLabel: 'Dragging Bank Wire -> Sheet',
        title: 'Drag & Drop Document Canvas',
        text: 'Drag any block (like Bank Wire, Disclaimers, QR, or Signatures) from the left palette straight onto the canvas.',
      },
      {
        target: 'pf-context',
        actionSelector: 'curr-usd',
        actionKey: 'curr-usd',
        cursorLabel: 'Switching Currency -> USD',
        title: 'Conditional Logic in Action',
        text: 'Switching Currency to USD automatically reveals SWIFT Bank Wire Details and converts all amounts.',
      },
      {
        target: 'pf-layout',
        actionSelector: 'layout-thermal',
        actionKey: 'layout-thermal',
        cursorLabel: 'Previewing Thermal 80mm',
        title: 'Switch Paper Layouts',
        text: 'Toggle A4, Thermal 80mm, or Multi-Page anytime to adapt the same template across printers.',
      },
      {
        target: 'pf-outputs',
        actionSelector: 'preview-mode',
        actionKey: 'preview-a4',
        cursorLabel: 'Print-Ready Output',
        title: 'Export PDF, Email & Batch',
        text: 'Preview strips builder guides. Click Print / PDF, Email, or Batch to generate standardized output.',
      },
    ],
    tags: ['Visual Builder', 'Conditional Logic', 'Dynamic Fields', 'Brand Templates'],
    businessValue:
      'Eliminate developer bottlenecks when updating invoices, quotations, purchase orders, and payslips while maintaining pixel-consistent company branding.',
    highlights: [
      {
        name: 'Drag-and-Drop Document Canvas',
        description:
          'Arrange headers, line-item tables, tax breakdowns, signatures, and QR codes visually across A4, thermal, and multi-page layouts.',
      },
      {
        name: 'Conditional Blocks & Dynamic Expressions',
        description:
          'Show or hide terms, bank details, and regional tax disclaimers automatically based on company branch, currency, or customer group.',
      },
      {
        name: 'Instant PDF & Print Ready Output',
        description:
          'Preview live transaction data inside templates and generate standardized PDFs for email dispatch or batch printing.',
      },
    ],
    video: {
      title: 'Custom Print Formats — Walkthrough',
      subtitle: 'See how teams design branded invoices and conditional document layouts without writing HTML.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Drag-and-Drop Report Designer': {
    demoId: 'report-designer',
    demoPillar: 'customization',
    demoBadge: 'Branch P&L',
    taskPrompt:
      'Drag dimensions into Group By, switch Grouped Table / Pivot Matrix / Table + Chart, add a Formula column, or export CSV & PDF.',
    tourSteps: [
      {
        target: 'rd-dimensions',
        actionSelector: 'dim-category',
        dropSelector: 'rd-groupby',
        dragChipLabel: 'Category',
        actionKey: 'nest-category',
        cursorLabel: 'Dragging Category -> Group By',
        title: 'Drag & Drop Grouping',
        text: 'Drag Category from Dimensions onto the Group By shelf to build collapsible 2-level nested subtotals.',
      },
      {
        target: 'rd-columns',
        actionSelector: 'formula-select',
        actionKey: 'enable-formula',
        cursorLabel: 'Adding Net Contribution',
        title: 'Live Columns & Formulas',
        text: 'Toggle Budget & Var % or select a Custom Formula to calculate metrics across every subtotal.',
      },
      {
        target: 'rd-views',
        actionSelector: 'view-pivot',
        actionKey: 'view-pivot',
        cursorLabel: 'Switching to Pivot Matrix',
        title: 'Cross-Tab Pivot Matrix',
        text: 'Switch to Pivot Matrix for heat-tinted cross-tabulation with row and column rollups.',
      },
      {
        target: 'rd-exports',
        actionSelector: 'view-chart',
        actionKey: 'view-chart',
        cursorLabel: 'Opening Chart & Exports',
        title: 'Charts, CSV, PDF & Share',
        text: 'Compare Actual vs Budget visually, then download Excel/CSV, Print PDF, or share a live link.',
      },
    ],
    tags: ['Pivot Tables', 'Custom Grouping', 'Embedded Charts', 'Excel & PDF Export'],
    businessValue:
      'Empower finance and operations managers to answer ad-hoc questions in minutes without waiting on custom SQL scripts or engineering sprints.',
    highlights: [
      {
        name: 'Multi-Level Grouping & Subtotals',
        description:
          'Slice ledger, inventory, and sales datasets by branch, cost center, territory, or period with automatic rollups and variance columns.',
      },
      {
        name: 'Interactive Pivot & Formula Columns',
        description:
          'Cross-tabulate metrics dynamically and add calculated margin, aging, or fulfillment KPIs right inside the report grid.',
      },
      {
        name: 'One-Click Export & Scheduled Sharing',
        description:
          'Export formatted Excel workbooks and PDFs, or share live permission-aware report links across leadership teams.',
      },
    ],
    video: {
      title: 'Drag-and-Drop Report Designer — Walkthrough',
      subtitle: 'Build grouped financial summaries, pivot views, and export-ready operational reports visually.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Custom Dashboards': {
    demoId: 'custom-dashboards',
    demoPillar: 'customization',
    demoBadge: 'Workspace KPI',
    taskPrompt: 'Drag KPI chips onto the grid, click any card to drill down, or switch Role Presets.',
    tourSteps: [
      {
        target: 'cd-toolbar',
        actionSelector: 'cd-widget-pipeline',
        dropSelector: 'cd-grid',
        dragChipLabel: 'Pipeline KPI',
        actionKey: 'cd-add-pipeline',
        cursorLabel: 'Dragging Pipeline -> Grid',
        title: 'Drag & Drop KPI Grid',
        text: 'Drag any KPI widget chip onto the dashboard canvas to pin real-time metrics.',
      },
      {
        target: 'cd-grid',
        actionSelector: 'cd-card-pipeline',
        actionKey: 'cd-drill-pipeline',
        cursorLabel: 'Drilling into Q4 Forecast',
        title: 'Transaction Drill-Down',
        text: 'Click any KPI card to inspect the underlying quotations, orders, or ledger vouchers.',
      },
      {
        target: 'cd-toolbar',
        actionSelector: 'cd-role-sales',
        actionKey: 'cd-role-sales',
        cursorLabel: 'Switching Role -> Sales',
        title: 'Role-Scoped Presets',
        text: 'Switch between CFO, Sales, and Warehouse workspaces tuned to daily decisions.',
      },
    ],
    tags: ['Role KPIs', 'Live Refresh', 'Interactive Charts', 'Drill-Down Widgets'],
    businessValue:
      'Give every executive, department head, and floor supervisor a real-time command center tuned specifically to their daily decisions.',
    highlights: [
      {
        name: 'Composable Widget Grid',
        description:
          'Combine KPI number cards, trend charts, funnel views, and live operational lists on personal or shared team workspaces.',
      },
      {
        name: 'Transaction-Level Drill-Down',
        description:
          'Click any chart segment or metric tile to inspect the underlying vouchers, orders, or stock movements immediately.',
      },
      {
        name: 'Role-Scoped Workspace Defaults',
        description:
          'Publish curated default dashboards per role while letting individual users pin their own operational shortcuts.',
      },
    ],
    video: {
      title: 'Custom Dashboards — Walkthrough',
      subtitle: 'Explore role-tailored KPI workspaces with live transaction refresh and instant drill-down.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Granular Authorization': {
    demoId: 'granular-auth',
    demoPillar: 'customization',
    demoBadge: 'RBAC Matrix',
    taskPrompt: 'Switch roles or toggle Read / Write / Export checkboxes to test field masking live.',
    tourSteps: [
      {
        target: 'ga-roles',
        actionSelector: 'ga-role-sales',
        actionKey: 'ga-role-sales',
        cursorLabel: 'Switching Role -> Sales Rep',
        title: 'Role-Based Field Masking',
        text: 'Selecting Sales Rep automatically hides Unit Cost and locks GL Account to read-only.',
      },
      {
        target: 'ga-matrix',
        actionSelector: 'ga-discount-export',
        actionKey: 'ga-enable-discount-export',
        cursorLabel: 'Granting Discount Export',
        title: 'Granular Matrix Permissions',
        text: 'Toggle Read, Write, and Export independently at each field boundary.',
      },
      {
        target: 'ga-roles',
        actionSelector: 'ga-export-btn',
        actionKey: 'ga-export',
        cursorLabel: 'Running Scoped Export',
        title: 'Permission-Safe Exports',
        text: 'Export CSV only outputs columns the active role is explicitly allowed to export.',
      },
    ],
    tags: ['Field-Level ACL', 'RBAC Matrix', 'Org Hierarchy', 'Export Controls'],
    businessValue:
      'Enforce strict segregation of duties and protect sensitive financial, HR, and margin data without slowing down cross-department workflows.',
    highlights: [
      {
        name: 'Module, Document & Field Permissions',
        description:
          'Define read, write, create, submit, cancel, print, and export rights down to individual form fields and workflow states.',
      },
      {
        name: 'Scope & User Permission Rules',
        description:
          'Restrict records automatically by company, branch, warehouse, territory, or department so teams only see what they own.',
      },
      {
        name: 'Org-Chart Role Composition',
        description:
          'Clone, layer, and audit custom role profiles that match real-world approval hierarchies and regulatory compliance needs.',
      },
    ],
    video: {
      title: 'Granular Authorization — Walkthrough',
      subtitle: 'Configure role matrices, field-level visibility, and branch-scoped access controls.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Form Builder & Custom Fields': {
    demoId: 'form-builder',
    demoPillar: 'customization',
    demoBadge: 'Purchase Receipt',
    taskPrompt: 'Drag field chips onto the form canvas, toggle Required (*), or type values live.',
    tourSteps: [
      {
        target: 'fb-palette',
        actionSelector: 'fb-chip-cert',
        dropSelector: 'fb-canvas',
        dragChipLabel: 'Vendor Cert (Link)',
        actionKey: 'fb-drop-cert',
        cursorLabel: 'Dragging Vendor Cert -> Form',
        title: 'Drag & Drop Field Injection',
        text: 'Drag custom Link, Date, Text, or Batch fields onto the live form without touching code.',
      },
      {
        target: 'fb-canvas',
        actionSelector: 'fb-req-cert',
        actionKey: 'fb-toggle-req-cert',
        cursorLabel: 'Toggling Required (*)',
        title: 'Dynamic Mandatory Rules',
        text: 'Toggle Req (*) per field to enforce capture rules cleanly across transactions.',
      },
      {
        target: 'fb-palette',
        actionSelector: 'fb-chip-batch',
        actionKey: 'fb-add-batch',
        cursorLabel: 'Adding Batch Code',
        title: 'Upgrade-Safe Schema',
        text: 'Add operational attributes like Batch Code that persist safely across platform updates.',
      },
    ],
    tags: ['No-Code Schema', 'Custom DocTypes', 'Child Tables', 'Upgrade Safe'],
    businessValue:
      'Capture industry-specific attributes and bespoke business entities cleanly without forking core source code or risking future upgrades.',
    highlights: [
      {
        name: 'Rich Field Types & Layout Sections',
        description:
          'Insert text, currency, date, linked records, child tables, and attachment slots with multi-column tabs and collapsible sections.',
      },
      {
        name: 'Dynamic Display & Mandatory Rules',
        description:
          'Conditionally show, lock, or require fields based on document type, transaction value, or user role in real time.',
      },
      {
        name: 'Custom Document Types',
        description:
          'Model entirely new operational registers—from inspection logs to compliance checklists—complete with list views and permissions.',
      },
    ],
    video: {
      title: 'Form Builder & Custom Fields — Walkthrough',
      subtitle: 'Extend standard forms and launch custom document types with zero core code changes.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Saved & Shared Filters': {
    demoId: 'saved-filters',
    demoPillar: 'customization',
    demoBadge: 'AR List View',
    taskPrompt: 'Toggle conditions to filter rows, then save and recall your own team filter preset.',
    tourSteps: [
      {
        target: 'sf-conditions',
        actionSelector: 'sf-cond-gt5k',
        actionKey: 'sf-toggle-gt5k',
        cursorLabel: 'Filtering Amount > $5k',
        title: 'Layer Multi-Condition Rules',
        text: 'Stack Amount > $5k onto Status: Overdue to isolate high-value collections immediately.',
      },
      {
        target: 'sf-conditions',
        actionSelector: 'sf-cond-hq',
        actionKey: 'sf-toggle-hq',
        cursorLabel: 'Scoping Branch -> HQ',
        title: 'Narrow by Branch & Entity',
        text: 'Combine branch and threshold conditions without writing a single line of SQL.',
      },
      {
        target: 'sf-save',
        actionSelector: 'sf-save-btn',
        actionKey: 'sf-save-preset',
        cursorLabel: 'Saving Team Preset',
        title: 'Save & Recall Presets',
        text: 'Save filtered queues like "HQ Priority" so your whole team opens identical daily views.',
      },
    ],
    tags: ['Multi-Condition', 'Team Presets', 'Instant Recall', 'Consistent Views'],
    businessValue:
      'Turn complex operational queries into one-click team presets so everyone works from the exact same priority queues and exception lists.',
    highlights: [
      {
        name: 'Structured Multi-Condition Rules',
        description:
          'Combine status, date range, linked entity, and numeric threshold filters across any list view without writing queries.',
      },
      {
        name: 'Personal & Team-Wide Filter Presets',
        description:
          'Save named views such as Overdue Approvals or Low-Stock SKUs and publish them globally or to selected roles.',
      },
      {
        name: 'Repeatable Operational Standups',
        description:
          'Switch between saved queues in one click during daily dispatch, collections, and month-end closing reviews.',
      },
    ],
    video: {
      title: 'Saved & Shared Filters — Walkthrough',
      subtitle: 'Create reusable list filters and standardize daily operational queues across teams.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'ToDo & Task Management': {
    demoId: 'todo-tasks',
    demoPillar: 'workflow',
    demoBadge: 'SO-2026-0142',
    taskPrompt: 'Complete tasks, cycle priority badges, or add a new task linked to this order.',
    tourSteps: [
      {
        target: 'td-add',
        actionSelector: 'td-add-btn',
        actionKey: 'td-add-task',
        cursorLabel: 'Adding Record Task',
        title: 'Attach Contextual Tasks',
        text: 'Add follow-ups linked directly to Sales Order SO-2026-0142 with zero context switching.',
      },
      {
        target: 'td-list',
        actionSelector: 'td-check-b402',
        actionKey: 'td-complete-b402',
        cursorLabel: 'Completing Lot Check',
        title: 'Track Live Progress',
        text: 'Check off completed items and watch the order readiness progress bar update automatically.',
      },
      {
        target: 'td-toolbar',
        actionSelector: 'td-filter-open',
        actionKey: 'td-filter-open',
        cursorLabel: 'Filtering Open Queue',
        title: 'Focus Pending Handoffs',
        text: 'Switch to Open view to isolate only the remaining deliverables blocking dispatch.',
      },
    ],
    tags: ['Task Assignment', 'Record Linked', 'Priority Queues', 'Manager Visibility'],
    businessValue:
      'Keep action items directly attached to the transactions they impact so follow-ups never get lost in spreadsheets or external chat threads.',
    highlights: [
      {
        name: 'Contextual Record Assignment',
        description:
          'Assign tasks directly from invoices, purchase orders, leads, or projects with automatic back-links to the source record.',
      },
      {
        name: 'Due Dates, Priorities & Status Tracking',
        description:
          'Organize personal queues and team workloads by urgency, deadline, and assignee to keep handoffs predictable.',
      },
      {
        name: 'Cross-Team Workload Visibility',
        description:
          'Managers monitor open, overdue, and completed action items across departments from a single operational view.',
      },
    ],
    video: {
      title: 'ToDo & Task Management — Walkthrough',
      subtitle: 'Coordinate assignments, priorities, and deadlines directly inside live business records.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Smart Notifications': {
    demoId: 'smart-notifications',
    demoPillar: 'workflow',
    demoBadge: 'Alert Engine',
    taskPrompt: 'Pick an event trigger, choose channels, and hit Test Trigger to preview the alert.',
    tourSteps: [
      {
        target: 'sn-triggers',
        actionSelector: 'sn-trigger-highPo',
        actionKey: 'sn-select-highpo',
        cursorLabel: 'Testing PO > $10k Trigger',
        title: 'Threshold & Event Triggers',
        text: 'Select PO > $10k to route high-value purchase orders straight to executive reviewers.',
      },
      {
        target: 'sn-channels',
        actionSelector: 'sn-ch-sms',
        actionKey: 'sn-enable-sms',
        cursorLabel: 'Enabling SMS Channel',
        title: 'Multi-Channel Fan-Out',
        text: 'Combine In-App bells, formatted Email, and urgent SMS alerts per rule.',
      },
      {
        target: 'sn-channels',
        actionSelector: 'sn-test-btn',
        actionKey: 'sn-fire',
        cursorLabel: 'Dispatching Live Alert',
        title: 'Preview Dynamic Payload',
        text: 'Fire Test Trigger to verify merged voucher IDs, amounts, and delivery badges live.',
      },
    ],
    tags: ['Event Triggers', 'Email & SMS', 'In-App Alerts', 'Dynamic Templates'],
    businessValue:
      'Surface critical exceptions, approaching deadlines, and milestone transitions to the right people the moment they happen.',
    highlights: [
      {
        name: 'Rule-Based Event & Threshold Triggers',
        description:
          'Fire alerts on record creation, field value changes, budget thresholds, low stock levels, or days before/after due dates.',
      },
      {
        name: 'Multi-Channel Delivery',
        description:
          'Deliver consistent notifications via in-app bell alerts, formatted emails, and SMS gateways simultaneously.',
      },
      {
        name: 'Context-Rich Message Templates',
        description:
          'Merge live document numbers, customer names, amounts, and direct deep links into every notification automatically.',
      },
    ],
    video: {
      title: 'Smart Notifications — Walkthrough',
      subtitle: 'Automate event-driven email, SMS, and in-app alerts with dynamic transaction context.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Multi-Level Approvals': {
    demoId: 'multi-approvals',
    demoPillar: 'workflow',
    demoBadge: 'PO-2026-089',
    taskPrompt: 'Step PO-2026-089 through Dept Head, Finance, and CFO or return it to Draft.',
    tourSteps: [
      {
        target: 'ma-actions',
        actionSelector: 'ma-approve-btn',
        actionKey: 'ma-approve-finance',
        cursorLabel: 'Finance Lead Sign-Off',
        title: 'Tiered Approval Routing',
        text: 'Approve Finance Lead review to stamp the timestamp and escalate PO-2026-089 to Tier 3.',
      },
      {
        target: 'ma-actions',
        actionSelector: 'ma-approve-btn',
        actionKey: 'ma-approve-cfo',
        cursorLabel: 'CFO Final Sign-Off',
        title: 'Full Audit Trail Completion',
        text: 'Final CFO sign-off marks the $18,400 purchase order Fully Approved for procurement.',
      },
    ],
    tags: ['Approval Chains', 'SLA Escalation', 'Audit Trail', 'One-Click Sign-Off'],
    businessValue:
      'Enforce financial and operational sign-off policies automatically while keeping cycle times fast for managers on the move.',
    highlights: [
      {
        name: 'Sequential, Parallel & Amount Routing',
        description:
          'Route requisitions, purchase orders, discounts, and expense claims through tiered approvers based on value or department.',
      },
      {
        name: 'Automated SLA Breach Escalation',
        description:
          'Escalate stalled approvals to backup signers automatically when turnaround thresholds are exceeded.',
      },
      {
        name: 'Mobile & Email Approval Actions',
        description:
          'Let executives review key metrics and approve or reject requests directly from email or mobile without friction.',
      },
    ],
    video: {
      title: 'Multi-Level Approvals — Walkthrough',
      subtitle: 'Design conditional sign-off hierarchies with SLA escalation and full compliance history.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Scheduled & Recurring Tasks': {
    demoId: 'scheduled-tasks',
    demoPillar: 'workflow',
    demoBadge: 'Cron Scheduler',
    taskPrompt: 'Toggle jobs, adjust cadence, and click Run Now to watch live execution logs.',
    tourSteps: [
      {
        target: 'st-jobs',
        actionSelector: 'st-toggle-digest',
        actionKey: 'st-enable-digest',
        cursorLabel: 'Enabling KPI Digest Job',
        title: 'Enable Scheduled Jobs',
        text: 'Turn on Executive KPI Digest and configure hourly, daily, or weekly cron cadence.',
      },
      {
        target: 'st-jobs',
        actionSelector: 'st-run-digest',
        actionKey: 'st-run-digest',
        cursorLabel: 'Running Batch Worker',
        title: 'Inspect Live Run Telemetry',
        text: 'Trigger Run anytime to inspect execution duration and immutable status logs below.',
      },
    ],
    tags: ['Cron Scheduler', 'Batch Jobs', 'Run Logs', 'Failure Alerts'],
    businessValue:
      'Run period-end routines, reconciliations, and scheduled reporting reliably on autopilot with full operational observability.',
    highlights: [
      {
        name: 'Flexible Cron & Interval Scheduling',
        description:
          'Schedule recurring jobs hourly, daily, weekly, or on custom fiscal calendars without manual intervention.',
      },
      {
        name: 'Automated Closings & Digest Reports',
        description:
          'Trigger recurring invoice generation, inventory valuations, backup routines, and executive KPI email digests automatically.',
      },
      {
        name: 'Execution Telemetry & Alerting',
        description:
          'Inspect historical run durations, retry logs, and instant failure alerts from a centralized job monitor.',
      },
    ],
    video: {
      title: 'Scheduled & Recurring Tasks — Walkthrough',
      subtitle: 'Automate recurring reconciliations, batch updates, and scheduled report dispatches.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'State Machine Document Control': {
    demoId: 'state-machine',
    demoPillar: 'workflow',
    demoBadge: 'GRN-0419',
    taskPrompt: 'Move GRN-0419 across lifecycle states and see fields lock automatically past Draft.',
    tourSteps: [
      {
        target: 'sm-actions',
        actionSelector: 'sm-primary-btn',
        actionKey: 'sm-to-qc',
        cursorLabel: 'Submitting for QC',
        title: 'Advance Stage & Lock Fields',
        text: 'Submitting GRN-0419 transitions to QC Pending and locks Received Qty from edits.',
      },
      {
        target: 'sm-actions',
        actionSelector: 'sm-primary-btn',
        actionKey: 'sm-to-approved',
        cursorLabel: 'Approving QA Check',
        title: 'Role-Gated Transitions',
        text: 'Only the assigned QA Lead role can promote QC Pending inventory into Approved stock.',
      },
      {
        target: 'sm-actions',
        actionSelector: 'sm-primary-btn',
        actionKey: 'sm-to-dispatched',
        cursorLabel: 'Marking Dispatched',
        title: 'Compliant Lifecycle History',
        text: 'Complete the workflow cleanly to Dispatched with every role transition recorded.',
      },
    ],
    tags: ['Lifecycle States', 'Role Transitions', 'Guard Conditions', 'Auto Hooks'],
    businessValue:
      'Guarantee that every business document follows compliant operational stages and cannot skip mandatory verification steps.',
    highlights: [
      {
        name: 'Explicit Lifecycle State Modeling',
        description:
          'Define states such as Draft, QC Pending, Approved, Dispatched, and Closed for any standard or custom document.',
      },
      {
        name: 'Role & Condition Gated Transitions',
        description:
          'Control exactly which roles can trigger each state transition and lock sensitive fields once a state is reached.',
      },
      {
        name: 'Transition-Triggered Side Effects',
        description:
          'Dispatch notifications, stamp timestamps, or trigger downstream document creation automatically on every transition.',
      },
    ],
    video: {
      title: 'State Machine Document Control — Walkthrough',
      subtitle: 'Enforce strict document lifecycles, transition guards, and automated stage actions.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Automated Actions': {
    demoId: 'automated-actions',
    demoPillar: 'workflow',
    demoBadge: 'Rule Pipeline',
    taskPrompt: 'Enable actions below and click Simulate Submit to run the automated sequence.',
    tourSteps: [
      {
        target: 'aa-rules',
        actionSelector: 'aa-toggle-hook',
        actionKey: 'aa-ensure-all',
        cursorLabel: 'Arming Rule Pipeline',
        title: 'Configure Chained Actions',
        text: 'Combine cross-module Delivery Notes, warehouse ToDo tasks, and outbound webhooks.',
      },
      {
        target: 'aa-header',
        actionSelector: 'aa-sim-btn',
        actionKey: 'aa-run-sim',
        cursorLabel: 'Simulating Order Submit',
        title: 'Zero-Touch Execution',
        text: 'Hit Simulate Submit to watch downstream ERP records and REST hooks fire sequentially.',
      },
    ],
    tags: ['Zero-Touch Rules', 'Linked Docs', 'Field Updates', 'Webhook Calls'],
    businessValue:
      'Eliminate repetitive manual data entry between modules by automating record creation, assignments, and external syncs.',
    highlights: [
      {
        name: 'Condition-Driven Rule Engine',
        description:
          'Evaluate business conditions on save, submit, or schedule to trigger deterministic system actions reliably.',
      },
      {
        name: 'Cross-Module Record Generation',
        description:
          'Auto-create follow-up tasks, delivery notes, ledger adjustments, or onboarding checklists when orders are confirmed.',
      },
      {
        name: 'External API & Webhook Orchestration',
        description:
          'Push structured payloads to third-party logistics, payment, or storefront endpoints the instant a rule matches.',
      },
    ],
    video: {
      title: 'Automated Actions — Walkthrough',
      subtitle: 'Automate cross-module handoffs, field updates, and outbound API triggers.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Bulk Import / Export': {
    demoId: 'bulk-import',
    demoPillar: 'data',
    demoBadge: 'SKU_Import.csv',
    taskPrompt: 'Click Validate Sheet to catch row errors, Auto-Fix Row 3, then import cleanly.',
    tourSteps: [
      {
        target: 'bi-actions',
        actionSelector: 'bi-validate',
        actionKey: 'bi-validate',
        cursorLabel: 'Running Dry-Run Validation',
        title: 'Pre-Flight Sheet Check',
        text: 'Validate rows before committing to catch missing UOMs or unknown warehouse codes.',
      },
      {
        target: 'bi-actions',
        actionSelector: 'bi-autofix',
        actionKey: 'bi-autofix',
        cursorLabel: 'Repairing Row 3 Schema',
        title: 'Resolve Validation Errors',
        text: 'Clean up highlighted cells inline or with guided suggestions until 4/4 rows pass.',
      },
      {
        target: 'bi-actions',
        actionSelector: 'bi-commit',
        actionKey: 'bi-commit',
        cursorLabel: 'Committing Validated Batch',
        title: 'Safe Batch Commit',
        text: 'Import validated master records cleanly without leaving corrupted partial rows behind.',
      },
    ],
    tags: ['Excel & CSV', 'Pre-Import Check', 'Template Mapping', 'Filtered Export'],
    businessValue:
      'Accelerate onboarding migrations and mass catalog or price updates with strict pre-flight validation that protects data integrity.',
    highlights: [
      {
        name: 'Guided Spreadsheet Templates',
        description:
          'Download schema-accurate CSV and Excel templates with mandatory field indicators and reference IDs built in.',
      },
      {
        name: 'Dry-Run Validation & Error Highlighting',
        description:
          'Catch broken foreign keys, duplicate codes, and formatting mismatches before a single row enters production.',
      },
      {
        name: 'Custom Column & Filtered Exports',
        description:
          'Export partial or complete datasets with chosen columns, child table rows, and active view filters intact.',
      },
    ],
    video: {
      title: 'Bulk Import / Export — Walkthrough',
      subtitle: 'Migrate master data cleanly with dry-run validation and flexible spreadsheet exports.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Dynamic Data Filters': {
    demoId: 'dynamic-filters',
    demoPillar: 'data',
    demoBadge: 'Query Builder',
    taskPrompt: 'Pick a field, operator, and value to query inventory rows without writing SQL.',
    tourSteps: [
      {
        target: 'df-bar',
        actionSelector: 'df-field',
        actionKey: 'df-qty-lt50',
        cursorLabel: 'Querying Qty < 50',
        title: 'Numeric Threshold Query',
        text: 'Switch the field selector to Stock Qty to immediately find low-balance SKUs under 50 units.',
      },
      {
        target: 'df-bar',
        actionSelector: 'df-val',
        actionKey: 'df-status-low',
        cursorLabel: 'Matching Status: Low Stock',
        title: 'Operator & Text Filtering',
        text: 'Combine status and warehouse attributes with equals/contains operators — zero SQL required.',
      },
    ],
    tags: ['No-SQL Querying', 'Linked Fields', 'Formula Operators', 'Team Sharing'],
    businessValue:
      'Let analysts and operators slice operational tables across nested relationships in seconds without relying on technical query writers.',
    highlights: [
      {
        name: 'Rich Operator Library',
        description:
          'Filter by equals, contains, between, fiscal periods, empty checks, and multi-value lists on any field.',
      },
      {
        name: 'Cross-Document Linked Filtering',
        description:
          'Query transactions by parent customer tier, warehouse zone, item group, or cost center attributes seamlessly.',
      },
      {
        name: 'Instant Save & Reuse',
        description:
          'Pin frequent filter expressions to list headers or share them with colleagues for consistent reporting hygiene.',
      },
    ],
    video: {
      title: 'Dynamic Data Filters — Walkthrough',
      subtitle: 'Build expressive multi-condition queries across linked business records without SQL.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Embedded Chart Builder': {
    demoId: 'chart-builder',
    demoPillar: 'data',
    demoBadge: 'Chart Studio',
    taskPrompt: 'Switch Bar, Line, or Donut views, change metrics, and click points to inspect.',
    tourSteps: [
      {
        target: 'cb-controls',
        actionSelector: 'cb-type-line',
        actionKey: 'cb-line',
        cursorLabel: 'Switching to Line View',
        title: 'Multi-Chart Visualization',
        text: 'Flip any dataset between Bar, Line, and Donut charts inside the same live container.',
      },
      {
        target: 'cb-controls',
        actionSelector: 'cb-metric-margin',
        actionKey: 'cb-margin',
        cursorLabel: 'Plotting Margin %',
        title: 'Switch KPI Series',
        text: 'Inspect Revenue, Margin %, or Order Volume trends across monthly fiscal buckets.',
      },
      {
        target: 'cb-controls',
        actionSelector: 'cb-type-donut',
        actionKey: 'cb-donut',
        cursorLabel: 'Opening Donut Share',
        title: 'Interactive Point Readout',
        text: 'Select Donut mode and click any arc or legend pill to highlight period contribution.',
      },
    ],
    tags: ['Bar & Line', 'Funnel & Donut', 'Dashboard Ready', 'Email Embeds'],
    businessValue:
      'Transform raw ledger and operational rows into clear visual trends that surface bottlenecks and growth drivers at a glance.',
    highlights: [
      {
        name: 'Multi-Series Visualization Suite',
        description:
          'Plot revenue, cashflow, production output, and pipeline conversion using bar, line, pie, donut, funnel, or scatter charts.',
      },
      {
        name: 'Custom Time Buckets & Groupings',
        description:
          'Aggregate metrics by day, week, month, fiscal quarter, branch, or product line with customizable palettes and labels.',
      },
      {
        name: 'Dashboards & Scheduled Digests',
        description:
          'Embed interactive charts inside role workspaces or include live snapshots inside automated executive emails.',
      },
    ],
    video: {
      title: 'Embedded Chart Builder — Walkthrough',
      subtitle: 'Turn live report queries into interactive charts embedded across workspaces and digests.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Full Audit Trail': {
    demoId: 'audit-trail',
    demoPillar: 'data',
    demoBadge: 'Audit Log',
    taskPrompt: 'Filter by user and click any audit row to inspect exact Before → After field diffs.',
    tourSteps: [
      {
        target: 'at-actors',
        actionSelector: 'at-actor-karim',
        actionKey: 'at-filter-karim',
        cursorLabel: 'Filtering User: S. Karim',
        title: 'Filter by Authenticated Actor',
        text: 'Isolate changes made by a specific user to verify discount, rate, or ACL updates.',
      },
      {
        target: 'at-list',
        actionSelector: 'at-row-3',
        actionKey: 'at-show-jv',
        cursorLabel: 'Inspecting Voucher Diff',
        title: 'Inspect Immutable Diffs',
        text: 'Select any event to view exact Before -> After field values alongside session origin.',
      },
    ],
    tags: ['Immutable Logs', 'Field Diffs', 'User Attribution', 'Compliance Ready'],
    businessValue:
      'Maintain complete regulatory accountability and resolve operational discrepancies quickly with tamper-evident activity logs.',
    highlights: [
      {
        name: 'Field-Level Before & After Capture',
        description:
          'Record exact previous and updated values whenever master data, prices, permissions, or posted vouchers change.',
      },
      {
        name: 'Actor, Timestamp & Session Context',
        description:
          'Attribute every modification, approval, print, and export event to the authenticated user and timestamp.',
      },
      {
        name: 'Searchable & Exportable Evidence',
        description:
          'Filter audit history by document type, user, or date range and export auditor-ready compliance trails.',
      },
    ],
    video: {
      title: 'Full Audit Trail — Walkthrough',
      subtitle: 'Inspect immutable field-level change logs and user attribution across regulated workflows.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Document Versioning': {
    demoId: 'doc-versioning',
    demoPillar: 'data',
    demoBadge: 'QTN-2026-304',
    taskPrompt: 'Switch between v1.0, v1.1, and v1.2 to inspect changes or restore a snapshot.',
    tourSteps: [
      {
        target: 'dv-bar',
        actionSelector: 'dv-ver-v1.1',
        actionKey: 'dv-select-v11',
        cursorLabel: 'Inspecting Snapshot v1.1',
        title: 'Compare Amendment Diffs',
        text: 'Step back into v1.1 to see highlighted field changes made during customer negotiation.',
      },
      {
        target: 'dv-bar',
        actionSelector: 'dv-ver-v1.2',
        actionKey: 'dv-select-v12',
        cursorLabel: 'Reviewing v1.2 Approval',
        title: 'Track Approved Terms',
        text: 'Compare contract duration and payment term updates clearly across every revision.',
      },
      {
        target: 'dv-bar',
        actionSelector: 'dv-restore',
        actionKey: 'dv-restore',
        cursorLabel: 'Restoring Revision',
        title: 'Point-in-Time Restore',
        text: 'Promote any verified historical snapshot back into the active working draft anytime.',
      },
    ],
    tags: ['Amendment Snapshots', 'Side-by-Side Diff', 'Point-in-Time Restore', 'Contract History'],
    businessValue:
      'Eliminate file-naming chaos across contract revisions, BOM updates, and amended purchase orders with structured version history.',
    highlights: [
      {
        name: 'Automatic Amendment Snapshots',
        description:
          'Preserve a clean historical snapshot automatically every time a submitted or tracked record is amended.',
      },
      {
        name: 'Visual Side-by-Side Comparison',
        description:
          'Highlight line-item, quantity, pricing, and term changes between any two revisions immediately.',
      },
      {
        name: 'Controlled Historical Rollback',
        description:
          'Inspect or restore prior approved states safely with full traceability of why and when revisions occurred.',
      },
    ],
    video: {
      title: 'Document Versioning — Walkthrough',
      subtitle: 'Track document revisions, compare amendments side-by-side, and restore historical states.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Big Data Performance': {
    demoId: 'big-data',
    demoPillar: 'data',
    demoBadge: 'Scale Sim',
    taskPrompt: 'Choose row volume and toggle Indexed + Cached vs Unindexed Scan to simulate speed.',
    tourSteps: [
      {
        target: 'bd-bar',
        actionSelector: 'bd-size-5M',
        actionKey: 'bd-5m',
        cursorLabel: 'Scaling to 5M Rows',
        title: 'Test 5M-Row Scale',
        text: 'Set ledger volume to 5M rows — composite indexing keeps query latency at 34 ms.',
      },
      {
        target: 'bd-bar',
        actionSelector: 'bd-toggle-index',
        actionKey: 'bd-unindexed',
        cursorLabel: 'Disabling Indexes & Cache',
        title: 'Compare Full-Table Scan',
        text: 'Turning off indexing and caching simulates a 6,400 ms unindexed full-table scan.',
      },
      {
        target: 'bd-bar',
        actionSelector: 'bd-toggle-index',
        actionKey: 'bd-indexed',
        cursorLabel: 'Restoring Index + Redis Cache',
        title: 'Sub-Second Cached Execution',
        text: 'Re-enable Index Seek + Redis Cache to restore 99.4% cache hit throughput.',
      },
    ],
    tags: ['Indexed Queries', 'Background Workers', 'Smart Caching', 'High Concurrency'],
    businessValue:
      'Keep list views, financial closings, and POS syncs snappy even as transaction volumes grow into millions of ledger and stock rows.',
    highlights: [
      {
        name: 'Indexed Queries & Keyset Pagination',
        description:
          'Navigate multi-million-row journals, stock ledgers, and invoice logs smoothly without full-table slowdowns.',
      },
      {
        name: 'Asynchronous Background Queueing',
        description:
          'Offload heavy imports, period postings, and bulk PDF generation to dedicated worker queues so users stay unblocked.',
      },
      {
        name: 'Multi-Layer Caching Architecture',
        description:
          'Cache permissions, master catalogs, and metadata lookups in memory to deliver sub-second response under peak load.',
      },
    ],
    video: {
      title: 'Big Data Performance — Walkthrough',
      subtitle: 'See how indexing, worker queues, and smart caching sustain sub-second enterprise scale.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Internal Chat & Messaging': {
    demoId: 'internal-chat',
    demoPillar: 'collaboration',
    demoBadge: '#SO-2026-0142',
    taskPrompt: 'Switch linked record threads and send a quick reply or custom team message.',
    tourSteps: [
      {
        target: 'ic-channels',
        actionSelector: 'ic-ch-PO-2026-089',
        actionKey: 'ic-switch-po',
        cursorLabel: 'Opening #PO-2026-089 Thread',
        title: 'Switch Record Channels',
        text: 'Jump between transaction-linked threads so conversations always carry the source document ID.',
      },
      {
        target: 'ic-quick',
        actionSelector: 'ic-reply-approved',
        actionKey: 'ic-send-approved',
        cursorLabel: 'Posting Quick Reply',
        title: 'Real-Time Context Sign-Off',
        text: 'Post one-click confirmations or custom updates directly inside the active record thread.',
      },
    ],
    tags: ['Record-Linked Chat', 'Direct & Channels', 'Zero Context Switch', 'Searchable Threads'],
    businessValue:
      'Keep team decisions right alongside the ERP records they reference instead of losing operational context in disconnected messaging apps.',
    highlights: [
      {
        name: 'Contextual Record Conversations',
        description:
          'Start discussions linked directly to sales orders, support tickets, or procurement requests with one click.',
      },
      {
        name: 'Team Channels & Direct Messages',
        description:
          'Coordinate across finance, warehouse, and sales teams inside dedicated workspaces without leaving ERPEXTRA.',
      },
      {
        name: 'Persistent Searchable History',
        description:
          'Reference past approvals, pricing exceptions, and handover notes months later right next to the transaction.',
      },
    ],
    video: {
      title: 'Internal Chat & Messaging — Walkthrough',
      subtitle: 'Collaborate in real time with record-linked messaging inside your operational workspace.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Document Attachments': {
    demoId: 'doc-attachments',
    demoPillar: 'collaboration',
    demoBadge: 'File Vault',
    taskPrompt: 'Drag sample files (or drop desktop files) into the vault and toggle Internal vs Shared.',
    tourSteps: [
      {
        target: 'da-toolbar',
        actionSelector: 'da-chip-qc',
        dropSelector: 'da-vault',
        dragChipLabel: 'QC_Report.pdf (840 KB)',
        actionKey: 'da-drop-qc',
        cursorLabel: 'Dragging QC_Report.pdf -> Vault',
        title: 'Drag & Drop File Vault',
        text: 'Drag supplier specs or QC reports straight into the document vault bound to this invoice.',
      },
      {
        target: 'da-vault',
        actionSelector: 'da-vis-qc',
        actionKey: 'da-share-qc',
        cursorLabel: 'Setting Access -> Shared',
        title: 'Scoped File Visibility',
        text: 'Flip between Internal and Shared per file so sensitive internal scans stay private.',
      },
    ],
    tags: ['Paperless Archive', 'Drag & Drop', 'Record Linked', 'Searchable Store'],
    businessValue:
      'Replace scattered shared drives and paper binders with a centralized archive anchored directly to every financial and operational record.',
    highlights: [
      {
        name: 'Multi-Format File Uploads',
        description:
          'Attach supplier bills, signed delivery proofs, contracts, CAD specs, and site photos directly onto any document.',
      },
      {
        name: 'Permission-Inherited Access',
        description:
          'Sensitive attachments inherit the exact role and branch restrictions of the parent ERP record automatically.',
      },
      {
        name: 'Fast Preview & Centralized Indexing',
        description:
          'Preview PDFs and images inline and locate supporting evidence in seconds during audits or customer inquiries.',
      },
    ],
    video: {
      title: 'Document Attachments — Walkthrough',
      subtitle: 'Build a paperless archive with permission-controlled files linked directly to records.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Comments & Mentions': {
    demoId: 'comments-mentions',
    demoPillar: 'collaboration',
    demoBadge: 'Timeline',
    taskPrompt: 'Click an @mention chip or write a note and post it to trigger a team alert.',
    tourSteps: [
      {
        target: 'cm-mentions',
        actionSelector: 'cm-tag-finance',
        actionKey: 'cm-insert-finance',
        cursorLabel: 'Tagging @Finance',
        title: 'Insert @Mention Routing',
        text: 'Click quick mention chips like @Finance to loop decision-makers directly into exceptions.',
      },
      {
        target: 'cm-form',
        actionSelector: 'cm-post-btn',
        actionKey: 'cm-post-demo',
        cursorLabel: 'Posting Timeline Alert',
        title: 'Dispatch & Log in Timeline',
        text: 'Posting appends the note chronologically and dispatches an instant notification to @Finance.',
      },
    ],
    tags: ['Threaded Notes', '@Mentions', 'Instant Alerts', 'Document Timeline'],
    businessValue:
      'Loop specialists into exceptions and clarifications instantly while keeping an indelible collaboration timeline on every record.',
    highlights: [
      {
        name: 'Inline Threaded Comments',
        description:
          'Document exceptions, negotiation rationale, or quality observations directly within a record timeline.',
      },
      {
        name: 'Instant @Mention Routing',
        description:
          'Tag teammates or managers with @mentions to trigger immediate notifications and direct deep-link access.',
      },
      {
        name: 'Unified Activity & Audit Feed',
        description:
          'View human commentary alongside status changes, emails sent, and approvals in a single chronological feed.',
      },
    ],
    video: {
      title: 'Comments & Mentions — Walkthrough',
      subtitle: 'Loop colleagues into records with @mentions and preserve decision context in the timeline.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Document Permission Sharing': {
    demoId: 'permission-sharing',
    demoPillar: 'collaboration',
    demoBadge: 'Share Drawer',
    taskPrompt: 'Add a collaborator, toggle Read / Write / Share rights, and set an expiry window.',
    tourSteps: [
      {
        target: 'ps-toolbar',
        actionSelector: 'ps-add-auditor',
        actionKey: 'ps-add-auditor',
        cursorLabel: 'Adding External Auditor (7d)',
        title: 'Grant Record-Level Shares',
        text: 'Add scoped collaborators like External Auditor with an automatic 7-day expiry window.',
      },
      {
        target: 'ps-list',
        actionSelector: 'ps-wh-write',
        actionKey: 'ps-grant-wh-write',
        cursorLabel: 'Enabling Warehouse Write',
        title: 'Fine-Tune Read / Write / Share',
        text: 'Toggle Read, Write, or re-Share rights per collaborator without widening module ACLs.',
      },
    ],
    tags: ['Granular Sharing', 'View or Edit', 'Time-Limited', 'External Safe'],
    businessValue:
      'Collaborate smoothly across departments and external auditors on specific records without over-exposing broader module permissions.',
    highlights: [
      {
        name: 'Record-Level Share Grants',
        description:
          'Share individual quotations, projects, or reports with specific users or user groups in seconds.',
      },
      {
        name: 'Scoped Read, Write & Share Rights',
        description:
          'Specify whether recipients can read only, edit fields, submit changes, or re-share with colleagues.',
      },
      {
        name: 'Controlled External & Expiring Access',
        description:
          'Grant time-bounded access for temporary project reviews or external audits and revoke anytime.',
      },
    ],
    video: {
      title: 'Document Permission Sharing — Walkthrough',
      subtitle: 'Share individual ERP records securely with granular rights and controlled access windows.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
  'Event & Calendar Tracking': {
    demoId: 'event-calendar',
    demoPillar: 'collaboration',
    demoBadge: 'Nov 2026',
    taskPrompt: 'Select highlighted dates to inspect milestones or pin a new reminder event.',
    tourSteps: [
      {
        target: 'ec-grid',
        actionSelector: 'ec-day-25',
        actionKey: 'ec-select-25',
        cursorLabel: 'Checking Nov 25 Milestones',
        title: 'Inspect Scheduled Dates',
        text: 'Click dotted calendar dates like Nov 25 to preview Quarterly Tax Filing and linked milestones.',
      },
      {
        target: 'ec-form',
        actionSelector: 'ec-pin-btn',
        actionKey: 'ec-pin-audit',
        cursorLabel: 'Pinning Audit Call on Nov 22',
        title: 'Pin Record Reminders',
        text: 'Pin new team events to any date so project, maintenance, and finance deadlines stay synced.',
      },
    ],
    tags: ['Shared Calendars', 'Milestone Sync', 'External Sync', 'Automated Reminders'],
    businessValue:
      'Align client meetings, maintenance windows, and project milestones on one unified operational calendar connected to live records.',
    highlights: [
      {
        name: 'Team & Resource Scheduling',
        description:
          'Coordinate customer follow-ups, site inspections, and delivery milestones across shared team calendars.',
      },
      {
        name: 'Two-Way External Calendar Sync',
        description:
          'Keep schedules synchronized with external calendar tools so field and office teams stay aligned everywhere.',
      },
      {
        name: 'Deadline-Linked Reminders',
        description:
          'Trigger automated pre-event alerts tied directly to open tasks, leads, or maintenance schedules.',
      },
    ],
    video: {
      title: 'Event & Calendar Tracking — Walkthrough',
      subtitle: 'Manage milestones, shared team calendars, and automated reminders linked to ERP workflows.',
      duration: 'Demo Ready',
      url: '',
      poster: '',
    },
  },
}

function normalizeTags(rawTags, fallbackTags) {
  if (Array.isArray(rawTags) && rawTags.length) {
    return rawTags.map((t) => sanitizeCopy(t)).filter(Boolean)
  }
  if (typeof rawTags === 'string' && rawTags.trim()) {
    return rawTags
      .split(',')
      .map((t) => sanitizeCopy(t))
      .filter(Boolean)
  }
  return Array.from(new Set(fallbackTags.map((t) => sanitizeCopy(t)).filter(Boolean)))
}

function normalizeHighlights(rawHighlights, description, sectionTitle) {
  if (Array.isArray(rawHighlights) && rawHighlights.length) {
    return rawHighlights.map((item, idx) => ({
      number: String(idx + 1).padStart(2, '0'),
      name: sanitizeCopy(item?.name || item?.title || `Capability ${idx + 1}`),
      description: sanitizeCopy(item?.description || item?.desc || ''),
    }))
  }

  const sentences = sanitizeCopy(description)
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)

  const fallbackItems = [
    {
      name: 'Configurable Core Control',
      description:
        sentences[0] ||
        `Configure ${sectionTitle || 'platform'} rules cleanly to match your organization's operating model.`,
    },
    {
      name: 'Cross-Module Connectivity',
      description:
        sentences[1] ||
        'Works natively across finance, inventory, HR, sales, and operational workflows without fragile middleware.',
    },
    {
      name: 'Governance & Audit Readiness',
      description:
        sentences[2] ||
        'Built with role-aware permissions, traceability, and upgrade-safe extensibility as your business scales.',
    },
  ]

  return fallbackItems.map((item, idx) => ({
    number: String(idx + 1).padStart(2, '0'),
    ...item,
  }))
}

export function getPlatformShowcaseData(card, index, total, sectionTitle = '') {
  const title = sanitizeCopy(card?.Title || card?.title || `Capability ${index + 1}`)
  const description = sanitizeCopy(card?.desc || '')
  const entry = PLATFORM_SHOWCASE_DATA[title] || {}

  const tags = normalizeTags(
    card?.tags || entry.tags,
    [sectionTitle || 'Platform Pillar', 'Configurable', 'Enterprise Ready']
  )

  const businessValue = sanitizeCopy(
    card?.business_value ||
      entry.businessValue ||
      `Embedded into the core ${sectionTitle || 'ERPEXTRA platform'} layer so teams standardize processes without fragmented third-party add-ons.`
  )

  const highlights = normalizeHighlights(
    card?.highlights || entry.highlights,
    description,
    sectionTitle
  )

  const gifUrl = String(card?.gif_url || entry.gifUrl || '').trim()
  const videoUrl = String(card?.video_url || entry.video?.url || '').trim()
  const videoPoster = String(card?.video_poster || entry.video?.poster || '').trim()
  const videoDuration = sanitizeCopy(
    card?.video_duration || entry.video?.duration || 'Demo Ready'
  )
  const preferredMedia = card?.preferred_media || entry.preferredMedia || 'demo'

  const videoMeta = {
    url: videoUrl,
    poster: videoPoster,
    duration: videoDuration,
    title: entry.video?.title || `${title} — Walkthrough`,
    subtitle:
      entry.video?.subtitle ||
      'Interactive walkthrough slot ready for your recorded product demonstration or live guided session.',
    hasVideo: Boolean(videoUrl),
  }

  const taskPrompt =
    entry.taskPrompt || 'Interact with the controls above to test this capability live.'
  const tourSteps = Array.isArray(entry.tourSteps) && entry.tourSteps.length
    ? entry.tourSteps
    : [
        ...highlights.slice(0, 2).map((h) => ({ title: h.name, text: h.description })),
        { title: 'Try It Live', text: taskPrompt },
      ]

  return {
    indexNumber: String(index + 1).padStart(2, '0'),
    totalNumber: String(Math.max(total, 1)).padStart(2, '0'),
    title,
    description,
    tags,
    businessValue,
    highlights,
    demo: {
      id: card?.demo_id || entry.demoId || 'print-formats',
      pillar: entry.demoPillar || 'customization',
      badge: entry.demoBadge || sectionTitle || 'Interactive Sandbox',
      taskPrompt,
      tourSteps,
    },
    media: {
      gifUrl,
      videoUrl,
      poster: videoPoster,
      duration: videoDuration,
      title: videoMeta.title,
      subtitle: videoMeta.subtitle,
      hasGif: Boolean(gifUrl),
      hasVideo: Boolean(videoUrl),
      hasMedia: Boolean(gifUrl || videoUrl),
      preferred: preferredMedia,
    },
    video: videoMeta,
  }
}
