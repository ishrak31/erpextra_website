<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { Bell, Check, Clock, Lock, Play, Plus, RotateCcw } from 'lucide-vue-next'

defineProps({
  demoId: { type: String, required: true },
})

/* ── 1. ToDo & Task Management ── */
const todoFilter = ref('all')
const newTodoTitle = ref('')
const todos = ref([
  { id: 1, title: 'Confirm credit limit for Apex Steel', assignee: 'S. Karim', priority: 'High', done: true },
  { id: 2, title: 'Verify serial batch on Lot #B402', assignee: 'M. Hasan', priority: 'High', done: false },
  { id: 3, title: 'Send proforma invoice PDF', assignee: 'N. Islam', priority: 'Normal', done: false },
  { id: 4, title: 'Schedule carrier pickup slot', assignee: 'R. Das', priority: 'Low', done: true },
])

const filteredTodos = computed(() => {
  if (todoFilter.value === 'open') return todos.value.filter((t) => !t.done)
  if (todoFilter.value === 'done') return todos.value.filter((t) => t.done)
  return todos.value
})

const todoDoneCount = computed(() => todos.value.filter((t) => t.done).length)

function cyclePriority(task) {
  const order = ['High', 'Normal', 'Low']
  task.priority = order[(order.indexOf(task.priority) + 1) % order.length]
}

function addTodo() {
  const text = newTodoTitle.value.trim()
  if (!text) return
  todos.value.unshift({
    id: Date.now(),
    title: text,
    assignee: 'You',
    priority: 'Normal',
    done: false,
  })
  newTodoTitle.value = ''
}

/* ── 2. Smart Notifications ── */
const TRIGGERS = {
  lowStock: {
    label: 'Low Stock',
    subject: 'Reorder Alert: SKU-402 Steel Flange',
    body: 'Warehouse Dhaka-HQ reached 14 units (threshold: 25). Auto-drafted Material Request MR-2026-119.',
  },
  overdue: {
    label: 'Invoice Overdue',
    subject: 'Payment Reminder: INV-2026-0398 ($8,250)',
    body: 'Customer Apex Steel invoice is 7 days past due. Account Manager S. Karim notified.',
  },
  highPo: {
    label: 'PO > $10k',
    subject: 'Sign-Off Needed: PO-2026-089 ($18,400)',
    body: 'Purchase Order exceeds $10,000 threshold. Routed to CFO approval queue.',
  },
}
const activeTrigger = ref('lowStock')
const channels = ref({ inApp: true, email: true, sms: false })
const firedAlert = ref({
  ...TRIGGERS.lowStock,
  channels: ['In-App', 'Email'],
  time: 'Just now',
})
const channelError = ref('')

function fireNotification() {
  const active = []
  if (channels.value.inApp) active.push('In-App')
  if (channels.value.email) active.push('Email')
  if (channels.value.sms) active.push('SMS')
  if (!active.length) {
    channelError.value = 'Select at least one delivery channel.'
    return
  }
  channelError.value = ''
  const tpl = TRIGGERS[activeTrigger.value]
  firedAlert.value = {
    subject: tpl.subject,
    body: tpl.body,
    channels: active,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  }
}

/* ── 3. Multi-Level Approvals ── */
const approvalStep = ref(1)
const approvalReturned = ref(false)
const stepTimestamps = ref(['10:14:08', '', ''])

const APPROVAL_STAGES = [
  { role: 'Dept Head', approver: 'A. Rahman', limit: 'Tier 1 (< $5k)' },
  { role: 'Finance Lead', approver: 'N. Chowdhury', limit: 'Tier 2 (< $15k)' },
  { role: 'CFO Sign-Off', approver: 'K. Zaman', limit: 'Tier 3 (>= $15k)' },
]

function approveNext() {
  if (approvalReturned.value) {
    approvalReturned.value = false
    approvalStep.value = 0
  }
  if (approvalStep.value >= APPROVAL_STAGES.length) return
  const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  stepTimestamps.value[approvalStep.value] = stamp
  approvalStep.value += 1
}

function returnToDraft() {
  approvalStep.value = 0
  approvalReturned.value = true
  stepTimestamps.value = ['', '', '']
}

/* ── 4. Scheduled & Recurring Tasks ── */
const jobs = ref([
  { id: 'close', name: 'Month-End Closing Check', cadence: 'Daily 02:00', enabled: true, lastMs: 142 },
  { id: 'sync', name: 'Multi-WH Stock Sync', cadence: 'Hourly', enabled: true, lastMs: 88 },
  { id: 'digest', name: 'Executive KPI Digest', cadence: 'Weekly Mon', enabled: false, lastMs: 215 },
])
const jobLogs = ref([
  { job: 'Multi-WH Stock Sync', status: 'SUCCESS', ms: 88, time: '11:00:02' },
])

function runJobNow(job) {
  const ms = 64 + Math.floor(Math.random() * 140)
  job.lastMs = ms
  jobLogs.value.unshift({
    job: job.name,
    status: 'SUCCESS',
    ms,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  })
  if (jobLogs.value.length > 3) jobLogs.value.pop()
}

/* ── 5. State Machine Document Control ── */
const docState = ref('Draft')
const docQty = ref(120)
const docHistory = ref('Created in Draft — editable')

const STATE_ORDER = ['Draft', 'QC Pending', 'Approved', 'Dispatched']

const STATE_ACTIONS = computed(() => {
  if (docState.value === 'Draft') {
    return [{ label: 'Submit for QC', next: 'QC Pending', role: 'Store Clerk', tone: 'primary' }]
  }
  if (docState.value === 'QC Pending') {
    return [
      { label: 'Approve QC', next: 'Approved', role: 'QA Lead', tone: 'primary' },
      { label: 'Reject to Draft', next: 'Draft', role: 'QA Lead', tone: 'ghost' },
    ]
  }
  if (docState.value === 'Approved') {
    return [{ label: 'Mark Dispatched', next: 'Dispatched', role: 'Logistics', tone: 'primary' }]
  }
  return [{ label: 'Reopen Draft', next: 'Draft', role: 'Admin', tone: 'ghost' }]
})

function transitionDoc(act) {
  docState.value = act.next
  docHistory.value = `Transitioned to ${act.next} by ${act.role}`
}

/* ── 6. Automated Actions ── */
const autoRules = ref([
  { key: 'dn', label: 'Create Delivery Note', target: 'Inventory', enabled: true, status: 'idle' },
  { key: 'task', label: 'Assign Warehouse Pick Task', target: 'ToDo', enabled: true, status: 'idle' },
  { key: 'hook', label: 'Send Carrier Webhook', target: 'REST API', enabled: true, status: 'idle' },
])
const simRunning = ref(false)
const simMessage = ref('')
let simTimers = []

function clearSimTimers() {
  simTimers.forEach((t) => clearTimeout(t))
  simTimers = []
}

function runAutomationSim() {
  clearSimTimers()
  simRunning.value = true
  simMessage.value = ''
  const enabledRules = autoRules.value.filter((r) => r.enabled)

  autoRules.value.forEach((r) => {
    r.status = r.enabled ? 'queued' : 'skipped'
  })

  if (!enabledRules.length) {
    simRunning.value = false
    simMessage.value = 'Enable at least one action to simulate.'
    return
  }

  enabledRules.forEach((rule, idx) => {
    const startTimer = setTimeout(() => {
      rule.status = 'running'
    }, idx * 240)
    const doneTimer = setTimeout(() => {
      rule.status = 'done'
      if (idx === enabledRules.length - 1) {
        simRunning.value = false
        simMessage.value = `${enabledRules.length} automated actions completed on submit.`
      }
    }, idx * 240 + 180)
    simTimers.push(startTimer, doneTimer)
  })
}

onBeforeUnmount(clearSimTimers)

function runTourAction(actionKey) {
  switch (actionKey) {
    case 'td-add-task': {
      const title = 'Verify customs clearance docs'
      if (!todos.value.some((t) => t.title === title)) {
        newTodoTitle.value = title
        addTodo()
      }
      break
    }
    case 'td-complete-b402': {
      const task = todos.value.find((t) => t.id === 2)
      if (task) task.done = true
      break
    }
    case 'td-filter-open':
      todoFilter.value = 'open'
      break
    case 'sn-select-highpo':
      activeTrigger.value = 'highPo'
      fireNotification()
      break
    case 'sn-enable-sms':
      channels.value.sms = true
      channelError.value = ''
      break
    case 'sn-fire':
      fireNotification()
      break
    case 'ma-approve-finance':
      while (approvalStep.value < 2) approveNext()
      break
    case 'ma-approve-cfo':
      while (approvalStep.value < 3) approveNext()
      break
    case 'st-enable-digest': {
      const digest = jobs.value.find((j) => j.id === 'digest')
      if (digest) digest.enabled = true
      break
    }
    case 'st-run-digest': {
      const digest = jobs.value.find((j) => j.id === 'digest')
      if (digest) runJobNow(digest)
      break
    }
    case 'sm-to-qc':
      if (docState.value === 'Draft') {
        transitionDoc({ label: 'Submit for QC', next: 'QC Pending', role: 'Store Clerk' })
      }
      break
    case 'sm-to-approved':
      if (docState.value !== 'Approved') {
        transitionDoc({ label: 'Approve QC', next: 'Approved', role: 'QA Lead' })
      }
      break
    case 'sm-to-dispatched':
      transitionDoc({ label: 'Mark Dispatched', next: 'Dispatched', role: 'Logistics' })
      break
    case 'aa-ensure-all':
      autoRules.value.forEach((r) => {
        r.enabled = true
        r.status = 'idle'
      })
      simMessage.value = ''
      break
    case 'aa-run-sim':
      runAutomationSim()
      break
    case 'finish':
    default:
      break
  }
}

defineExpose({ runTourAction })
</script>

<template>
  <div class="erp-dm-root">
    <!-- 1. ToDo & Task Management -->
    <div v-if="demoId === 'todo-tasks'" class="erp-dm-stack">
      <div class="erp-dm-toolbar" data-tour="td-toolbar">
        <div class="erp-dm-seg" role="group" aria-label="Task filter">
          <button
            v-for="f in ['all', 'open', 'done']"
            :key="f"
            type="button"
            class="erp-dm-seg-btn"
            :class="{ active: todoFilter === f }"
            :data-tour-action="f === 'open' ? 'td-filter-open' : undefined"
            @click="todoFilter = f"
          >
            {{ f === 'all' ? 'All' : f === 'open' ? 'Open' : 'Done' }}
          </button>
        </div>

        <span class="erp-dm-mono erp-dm-count">{{ todoDoneCount }} / {{ todos.length }} done</span>
      </div>

      <div class="erp-dm-progress-bar" aria-hidden="true">
        <span :style="{ width: `${todos.length ? (todoDoneCount / todos.length) * 100 : 0}%` }"></span>
      </div>

      <form class="erp-dm-add-form" data-tour="td-add" @submit.prevent="addTodo">
        <input
          v-model="newTodoTitle"
          type="text"
          placeholder="Add task linked to SO-2026-0142..."
          aria-label="New task description"
        />
        <button type="submit" class="erp-dm-btn-primary" data-tour-action="td-add-btn" :disabled="!newTodoTitle.trim()">
          <Plus :size="13" aria-hidden="true" />
          <span>Add</span>
        </button>
      </form>

      <ul class="erp-dm-list" data-tour="td-list">
        <li v-for="task in filteredTodos" :key="task.id" class="erp-dm-task-row" :class="{ done: task.done }">
          <button
            type="button"
            class="erp-dm-check"
            :class="{ checked: task.done }"
            :data-tour-action="task.id === 2 ? 'td-check-b402' : undefined"
            :aria-label="`Mark ${task.title} as ${task.done ? 'open' : 'done'}`"
            @click="task.done = !task.done"
          >
            <Check v-if="task.done" :size="11" />
          </button>
          <div class="erp-dm-task-copy">
            <strong>{{ task.title }}</strong>
            <small>{{ task.assignee }}</small>
          </div>
          <button
            type="button"
            class="erp-dm-prio"
            :class="`is-${task.priority.toLowerCase()}`"
            title="Click to cycle priority"
            @click="cyclePriority(task)"
          >
            {{ task.priority }}
          </button>
        </li>
      </ul>
    </div>

    <!-- 2. Smart Notifications -->
    <div v-else-if="demoId === 'smart-notifications'" class="erp-dm-stack">
      <div class="erp-dm-toolbar">
        <div class="erp-dm-seg" data-tour="sn-triggers" role="group" aria-label="Trigger event">
          <button
            v-for="(tpl, key) in TRIGGERS"
            :key="key"
            type="button"
            class="erp-dm-seg-btn"
            :class="{ active: activeTrigger === key }"
            :data-tour-action="key === 'highPo' ? 'sn-trigger-highPo' : undefined"
            @click="activeTrigger = key; fireNotification()"
          >
            {{ tpl.label }}
          </button>
        </div>
      </div>

      <div class="erp-dm-toolbar" data-tour="sn-channels">
        <div class="erp-dm-pills">
          <button
            v-for="(label, key) in { inApp: 'In-App', email: 'Email', sms: 'SMS' }"
            :key="key"
            type="button"
            class="erp-dm-chip"
            :class="{ active: channels[key] }"
            :data-tour-action="key === 'sms' ? 'sn-ch-sms' : undefined"
            @click="channels[key] = !channels[key]"
          >
            <Check v-if="channels[key]" :size="12" aria-hidden="true" />
            <span>{{ label }}</span>
          </button>
        </div>

        <button type="button" class="erp-dm-btn-primary" data-tour-action="sn-test-btn" @click="fireNotification">
          <Bell :size="12" aria-hidden="true" />
          <span>Test Trigger</span>
        </button>
      </div>

      <p v-if="channelError" class="erp-dm-error-msg" role="alert">{{ channelError }}</p>

      <div class="erp-dm-card" data-tour="sn-preview">
        <div class="erp-dm-alert-top">
          <span class="erp-dm-tag">DISPATCHED</span>
          <span class="erp-dm-mono erp-dm-sub">{{ firedAlert.time }}</span>
        </div>
        <strong class="erp-dm-alert-title">{{ firedAlert.subject }}</strong>
        <p class="erp-dm-alert-body">{{ firedAlert.body }}</p>
        <div class="erp-dm-pills">
          <span v-for="ch in firedAlert.channels" :key="ch" class="erp-dm-channel-badge">{{ ch }}</span>
        </div>
      </div>
    </div>

    <!-- 3. Multi-Level Approvals -->
    <div v-else-if="demoId === 'multi-approvals'" class="erp-dm-stack">
      <div class="erp-dm-card erp-dm-po-head">
        <div>
          <strong>PO-2026-089 · Server Hardware</strong>
          <small class="erp-dm-mono">$18,400.00 · IT Infrastructure</small>
        </div>
        <span
          class="erp-dm-status-pill"
          :class="{
            'is-done': approvalStep >= APPROVAL_STAGES.length,
            'is-warn': approvalReturned,
          }"
        >
          {{
            approvalStep >= APPROVAL_STAGES.length
              ? 'Fully Approved'
              : approvalReturned
                ? 'Returned to Draft'
                : 'SLA: 1h 40m left'
          }}
        </span>
      </div>

      <div class="erp-dm-chain" data-tour="ma-chain">
        <div
          v-for="(stage, idx) in APPROVAL_STAGES"
          :key="stage.role"
          class="erp-dm-chain-step"
          :class="{
            done: idx < approvalStep,
            current: !approvalReturned && idx === approvalStep,
          }"
        >
          <span class="erp-dm-step-num erp-dm-mono">0{{ idx + 1 }}</span>
          <div class="erp-dm-step-copy">
            <strong>{{ stage.role }} · {{ stage.approver }}</strong>
            <small>{{ stage.limit }}</small>
          </div>
          <span class="erp-dm-step-state erp-dm-mono">
            {{
              idx < approvalStep
                ? stepTimestamps[idx] || 'Approved'
                : !approvalReturned && idx === approvalStep
                  ? 'Pending'
                  : 'Waiting'
            }}
          </span>
        </div>
      </div>

      <div class="erp-dm-toolbar" data-tour="ma-actions">
        <button
          type="button"
          class="erp-dm-btn-primary"
          data-tour-action="ma-approve-btn"
          :disabled="approvalStep >= APPROVAL_STAGES.length && !approvalReturned"
          @click="approveNext"
        >
          <Check :size="13" aria-hidden="true" />
          <span>{{ approvalReturned ? 'Resubmit & Approve' : 'Approve Step' }}</span>
        </button>

        <button type="button" class="erp-dm-btn-sm" data-tour-action="ma-return-btn" @click="returnToDraft">
          <RotateCcw :size="12" aria-hidden="true" />
          <span>Return to Draft</span>
        </button>
      </div>
    </div>

    <!-- 4. Scheduled & Recurring Tasks -->
    <div v-else-if="demoId === 'scheduled-tasks'" class="erp-dm-stack">
      <div class="erp-dm-list" data-tour="st-jobs">
        <div v-for="job in jobs" :key="job.id" class="erp-dm-job-row">
          <button
            type="button"
            class="erp-dm-switch"
            :class="{ on: job.enabled }"
            :data-tour-action="job.id === 'digest' ? 'st-toggle-digest' : undefined"
            :aria-label="`Toggle ${job.name}`"
            :aria-pressed="job.enabled"
            @click="job.enabled = !job.enabled"
          >
            <i></i>
          </button>

          <div class="erp-dm-task-copy">
            <strong>{{ job.name }}</strong>
            <small class="erp-dm-mono">Last: {{ job.lastMs }} ms</small>
          </div>

          <select v-model="job.cadence" class="erp-dm-select" :aria-label="`${job.name} schedule`">
            <option>Hourly</option>
            <option>Daily 02:00</option>
            <option>Weekly Mon</option>
          </select>

          <button
            type="button"
            class="erp-dm-btn-sm"
            :data-tour-action="job.id === 'digest' ? 'st-run-digest' : (job.id === 'sync' ? 'st-run-sync' : undefined)"
            @click="runJobNow(job)"
          >
            <Play :size="11" aria-hidden="true" />
            <span>Run</span>
          </button>
        </div>
      </div>

      <div class="erp-dm-card" data-tour="st-logs">
        <span class="erp-dm-log-head">Recent Execution Logs</span>
        <div v-for="(log, idx) in jobLogs" :key="idx" class="erp-dm-log-row">
          <span class="erp-dm-tag">{{ log.status }}</span>
          <span class="erp-dm-log-name">{{ log.job }}</span>
          <span class="erp-dm-mono erp-dm-sub">{{ log.ms }}ms · {{ log.time }}</span>
        </div>
      </div>
    </div>

    <!-- 5. State Machine Document Control -->
    <div v-else-if="demoId === 'state-machine'" class="erp-dm-stack">
      <div class="erp-dm-states" data-tour="sm-states">
        <span
          v-for="s in STATE_ORDER"
          :key="s"
          class="erp-dm-state-node"
          :class="{
            active: docState === s,
            passed: STATE_ORDER.indexOf(s) < STATE_ORDER.indexOf(docState),
          }"
        >
          {{ s }}
        </span>
      </div>

      <div class="erp-dm-card" data-tour="sm-doc">
        <div class="erp-dm-po-head">
          <div>
            <strong>GRN-0419 · Goods Receipt</strong>
            <small>{{ docHistory }}</small>
          </div>
          <span class="erp-dm-status-pill">{{ docState }}</span>
        </div>

        <div class="erp-dm-qty-row">
          <label for="sm-qty">Received Qty (Units)</label>
          <div class="erp-dm-qty-box">
            <Lock v-if="docState !== 'Draft'" :size="12" aria-hidden="true" />
            <input
              id="sm-qty"
              v-model.number="docQty"
              type="number"
              min="1"
              :disabled="docState !== 'Draft'"
              class="erp-dm-mono"
            />
            <small v-if="docState !== 'Draft'">Locked past Draft</small>
          </div>
        </div>
      </div>

      <div class="erp-dm-pills" data-tour="sm-actions">
        <button
          v-for="act in STATE_ACTIONS"
          :key="act.label"
          type="button"
          :class="act.tone === 'primary' ? 'erp-dm-btn-primary' : 'erp-dm-btn-sm'"
          :data-tour-action="act.tone === 'primary' ? 'sm-primary-btn' : undefined"
          @click="transitionDoc(act)"
        >
          <span>{{ act.label }}</span>
          <small class="erp-dm-role-tag">{{ act.role }}</small>
        </button>
      </div>
    </div>

    <!-- 6. Automated Actions -->
    <div v-else class="erp-dm-stack">
      <div class="erp-dm-card erp-dm-po-head" data-tour="aa-header">
        <div>
          <strong>Trigger: Sales Order Submitted</strong>
          <small class="erp-dm-mono">SO-2026-0142 · $12,400</small>
        </div>
        <button
          type="button"
          class="erp-dm-btn-primary"
          data-tour-action="aa-sim-btn"
          :disabled="simRunning"
          @click="runAutomationSim"
        >
          <Play :size="12" aria-hidden="true" />
          <span>{{ simRunning ? 'Running...' : 'Simulate Submit' }}</span>
        </button>
      </div>

      <div class="erp-dm-list" data-tour="aa-rules">
        <div v-for="rule in autoRules" :key="rule.key" class="erp-dm-job-row">
          <button
            type="button"
            class="erp-dm-switch"
            :class="{ on: rule.enabled }"
            :data-tour-action="rule.key === 'hook' ? 'aa-toggle-hook' : undefined"
            :aria-label="`Enable ${rule.label}`"
            @click="rule.enabled = !rule.enabled; rule.status = 'idle'"
          >
            <i></i>
          </button>

          <div class="erp-dm-task-copy">
            <strong>{{ rule.label }}</strong>
            <small class="erp-dm-mono">Target: {{ rule.target }}</small>
          </div>

          <span class="erp-dm-auto-badge" :class="`is-${rule.status}`">
            <Clock v-if="rule.status === 'running'" :size="11" />
            <Check v-else-if="rule.status === 'done'" :size="11" />
            <span>{{ rule.status === 'idle' ? 'Ready' : rule.status.toUpperCase() }}</span>
          </span>
        </div>
      </div>

      <p v-if="simMessage" class="erp-dm-sim-msg">{{ simMessage }}</p>
    </div>
  </div>
</template>

<style scoped>
.erp-dm-root,
.erp-dm-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.erp-dm-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.erp-dm-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.erp-dm-seg {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
}

.erp-dm-seg-btn {
  padding: 4px 9px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--erp-text-soft);
  font-size: 0.71rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-dm-seg-btn.active {
  background: var(--erp-accent);
  color: var(--erp-on-accent);
}

.erp-dm-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-pill);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-size: 0.71rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-dm-chip.active {
  border-color: var(--erp-tag-border);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-dm-mono {
  font-family: var(--erp-font-mono);
  font-variant-numeric: tabular-nums;
}

.erp-dm-count,
.erp-dm-sub {
  color: var(--erp-text-faint);
  font-size: 0.71rem;
}

.erp-dm-progress-bar {
  height: 4px;
  overflow: hidden;
  border-radius: var(--erp-radius-pill);
  background: var(--erp-border);
}

.erp-dm-progress-bar span {
  display: block;
  height: 100%;
  background: var(--erp-accent-2);
  transition: width 0.2s ease;
}

.erp-dm-add-form {
  display: flex;
  gap: 6px;
}

.erp-dm-add-form input {
  flex: 1;
  min-width: 0;
  padding: 6px 10px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: 0.75rem;
}

.erp-dm-btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 11px;
  border: 0;
  border-radius: var(--erp-radius-sm);
  background: var(--erp-accent);
  color: var(--erp-on-accent);
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-dm-btn-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.erp-dm-btn-sm {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: 0.71rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-dm-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.erp-dm-task-row,
.erp-dm-job-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-dm-task-row.done .erp-dm-task-copy strong {
  text-decoration: line-through;
  color: var(--erp-text-faint);
}

.erp-dm-check {
  display: grid;
  flex: none;
  width: 18px;
  height: 18px;
  place-items: center;
  padding: 0;
  border: 1px solid var(--erp-border-2);
  border-radius: 4px;
  background: var(--erp-bg-alt);
  color: transparent;
  cursor: pointer;
}

.erp-dm-check.checked {
  border-color: var(--erp-accent-2);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-dm-task-copy {
  min-width: 0;
  flex: 1;
}

.erp-dm-task-copy strong,
.erp-dm-task-copy small {
  display: block;
}

.erp-dm-task-copy strong {
  overflow: hidden;
  color: var(--erp-text);
  font-size: 0.76rem;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.erp-dm-task-copy small {
  color: var(--erp-text-faint);
  font-size: 0.68rem;
}

.erp-dm-prio {
  padding: 2px 7px;
  border: 0;
  border-radius: 4px;
  font-size: 0.66rem;
  font-weight: 700;
  cursor: pointer;
}

.erp-dm-prio.is-high {
  background: var(--erp-error-bg);
  color: var(--erp-error);
}

.erp-dm-prio.is-normal {
  background: var(--erp-warning-bg);
  color: var(--erp-warning);
}

.erp-dm-prio.is-low {
  background: var(--erp-surface-2);
  color: var(--erp-text-faint);
}

.erp-dm-card {
  padding: 10px 12px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-dm-alert-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

.erp-dm-tag {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-family: var(--erp-font-mono);
  font-size: 0.62rem;
  font-weight: 700;
}

.erp-dm-alert-title {
  display: block;
  margin-bottom: 4px;
  color: var(--erp-text);
  font-size: 0.8rem;
}

.erp-dm-alert-body {
  margin: 0 0 8px;
  color: var(--erp-text-soft);
  font-size: 0.74rem;
  line-height: 1.45;
}

.erp-dm-channel-badge {
  padding: 2px 7px;
  border: 1px solid var(--erp-border);
  border-radius: 4px;
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: 0.66rem;
  font-weight: 600;
}

.erp-dm-error-msg {
  margin: 0;
  color: var(--erp-error);
  font-size: 0.72rem;
  font-weight: 600;
}

.erp-dm-po-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.erp-dm-po-head strong,
.erp-dm-po-head small {
  display: block;
}

.erp-dm-po-head strong {
  color: var(--erp-text);
  font-size: 0.79rem;
}

.erp-dm-po-head small {
  color: var(--erp-text-faint);
  font-size: 0.69rem;
}

.erp-dm-status-pill {
  padding: 3px 8px;
  border-radius: var(--erp-radius-pill);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-family: var(--erp-font-mono);
  font-size: 0.66rem;
  font-weight: 700;
}

.erp-dm-status-pill.is-done {
  background: var(--erp-success-bg);
  color: var(--erp-success);
}

.erp-dm-status-pill.is-warn {
  background: var(--erp-warning-bg);
  color: var(--erp-warning);
}

.erp-dm-chain {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}

.erp-dm-chain-step {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-dm-chain-step.current {
  border-color: var(--erp-accent-2);
}

.erp-dm-chain-step.done {
  background: var(--erp-tag-bg);
  border-color: var(--erp-tag-border);
}

.erp-dm-step-num {
  color: var(--erp-accent-2);
  font-size: 0.7rem;
  font-weight: 700;
}

.erp-dm-step-copy {
  flex: 1;
  min-width: 0;
}

.erp-dm-step-copy strong,
.erp-dm-step-copy small {
  display: block;
}

.erp-dm-step-copy strong {
  color: var(--erp-text);
  font-size: 0.75rem;
}

.erp-dm-step-copy small {
  color: var(--erp-text-faint);
  font-size: 0.67rem;
}

.erp-dm-step-state {
  color: var(--erp-text-soft);
  font-size: 0.67rem;
}

/* Switch */
.erp-dm-switch {
  position: relative;
  flex: none;
  width: 30px;
  height: 17px;
  padding: 2px;
  border: 0;
  border-radius: var(--erp-radius-pill);
  background: var(--erp-border-2);
  cursor: pointer;
}

.erp-dm-switch i {
  display: block;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: #ffffff;
  transition: transform 0.16s ease;
}

.erp-dm-switch.on {
  background: var(--erp-accent-2);
}

.erp-dm-switch.on i {
  transform: translateX(13px);
}

.erp-dm-select {
  padding: 4px 6px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: 0.69rem;
}

.erp-dm-log-head {
  display: block;
  margin-bottom: 6px;
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
}

.erp-dm-log-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
  font-size: 0.71rem;
}

.erp-dm-log-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--erp-text-soft);
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* State machine */
.erp-dm-states {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 5px;
}

.erp-dm-state-node {
  padding: 6px 4px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text-faint);
  text-align: center;
  font-size: 0.68rem;
  font-weight: 600;
}

.erp-dm-state-node.passed {
  border-color: var(--erp-tag-border);
  color: var(--erp-accent-2);
}

.erp-dm-state-node.active {
  border-color: var(--erp-accent);
  background: var(--erp-accent);
  color: var(--erp-on-accent);
}

.erp-dm-qty-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--erp-border);
}

.erp-dm-qty-row label {
  color: var(--erp-text-soft);
  font-size: 0.73rem;
  font-weight: 600;
}

.erp-dm-qty-box {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--erp-text-faint);
}

.erp-dm-qty-box input {
  width: 72px;
  padding: 4px 8px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-size: 0.76rem;
}

.erp-dm-qty-box small {
  font-size: 0.66rem;
}

.erp-dm-role-tag {
  padding: 1px 5px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.18);
  font-size: 0.61rem;
}

.erp-dm-auto-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 4px;
  background: var(--erp-surface-2);
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.62rem;
  font-weight: 700;
}

.erp-dm-auto-badge.is-running {
  background: var(--erp-warning-bg);
  color: var(--erp-warning);
}

.erp-dm-auto-badge.is-done {
  background: var(--erp-success-bg);
  color: var(--erp-success);
}

.erp-dm-sim-msg {
  margin: 0;
  color: var(--erp-success);
  font-size: 0.73rem;
  font-weight: 600;
}

@media (max-width: 480px) {
  .erp-dm-states {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
