<script setup>
import { computed, ref } from 'vue'
import { Paperclip, Plus, Send, X } from 'lucide-vue-next'

defineProps({
  demoId: { type: String, required: true },
})

/* ── 1. Internal Chat & Messaging ── */
const activeChannel = ref('SO-2026-0142')
const chatInput = ref('')
const channels = ref({
  'SO-2026-0142': [
    { sender: 'S. Karim', role: 'Sales', text: 'Customer requested partial delivery by Thursday.', time: '10:12' },
    { sender: 'M. Hasan', role: 'Warehouse', text: '120 units packed in Bay 4. Ready on dock.', time: '10:18' },
  ],
  'PO-2026-089': [
    { sender: 'A. Rahman', role: 'IT Ops', text: 'Updated rack server warranty to 24 months.', time: '09:42' },
    { sender: 'N. Chowdhury', role: 'Finance', text: 'Budget approved under CapEx Q4.', time: '09:50' },
  ],
})

function sendChat(preset = '') {
  const text = (preset || chatInput.value).trim()
  if (!text) return
  channels.value[activeChannel.value].push({
    sender: 'You',
    role: 'Team',
    text,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  })
  if (!preset) chatInput.value = ''
}

/* ── 2. Document Attachments ── */
const attachments = ref([
  { id: 1, name: 'Signed_Contract.pdf', size: '1.4 MB', visibility: 'Shared' },
  { id: 2, name: 'Delivery_Proof.png', size: '680 KB', visibility: 'Internal' },
])
const SAMPLE_FILES = [
  { name: 'QC_Report.pdf', size: '840 KB', visibility: 'Internal' },
  { name: 'Site_Photo.jpg', size: '1.1 MB', visibility: 'Shared' },
]
const attachDragName = ref('')
const attachDropOver = ref(false)

function addSampleFile(tpl) {
  if (!tpl || attachments.value.some((f) => f.name === tpl.name)) return
  attachments.value.push({ id: Date.now(), ...tpl })
}

function onFileChipDragStart(e, name) {
  attachDragName.value = name
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'copy'
    e.dataTransfer.setData('text/plain', name)
  }
}

function formatFileSize(bytes) {
  if (!bytes || bytes < 1024) return '1 KB'
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function onVaultDragLeave(e) {
  if (!e.currentTarget?.contains(e.relatedTarget)) {
    attachDropOver.value = false
  }
}

function onVaultDrop(e) {
  attachDropOver.value = false
  const droppedFiles = e.dataTransfer?.files
  if (droppedFiles && droppedFiles.length) {
    for (const file of droppedFiles) {
      addSampleFile({
        name: file.name,
        size: formatFileSize(file.size),
        visibility: 'Internal',
      })
    }
    attachDragName.value = ''
    return
  }
  const name = attachDragName.value || e.dataTransfer?.getData('text/plain')
  const tpl = SAMPLE_FILES.find((s) => s.name === name)
  if (tpl) addSampleFile(tpl)
  attachDragName.value = ''
}

/* ── 3. Comments & Mentions ── */
const commentInput = ref('')
const mentionBanner = ref('')
const comments = ref([
  { id: 1, author: 'N. Chowdhury', text: '@Warehouse please verify pallet count before invoicing.', time: '10:40' },
  { id: 2, author: 'M. Hasan', text: 'Verified 12 pallets intact. @Finance cleared for billing.', time: '10:52' },
])

function insertMention(tag) {
  if (!commentInput.value.includes(tag)) {
    commentInput.value = `${tag} ${commentInput.value}`.trimStart()
  }
}

function postComment() {
  const text = commentInput.value.trim()
  if (!text) return
  comments.value.unshift({
    id: Date.now(),
    author: 'You',
    text,
    time: 'Just now',
  })
  const matches = text.match(/@[A-Za-z0-9_]+/g)
  mentionBanner.value = matches?.length ? `Notified ${matches.join(', ')}` : 'Comment added to timeline'
  commentInput.value = ''
}

/* ── 4. Document Permission Sharing ── */
const collaborators = ref([
  { id: 1, name: 'Finance Lead', read: true, write: true, share: false, expiry: 'No Expiry' },
  { id: 2, name: 'Warehouse Sup.', read: true, write: false, share: false, expiry: '30d' },
])
const ADDABLE_COLLABS = ['External Auditor', 'Branch Manager']

function addCollaborator(name) {
  if (collaborators.value.some((c) => c.name === name)) return
  collaborators.value.push({
    id: Date.now(),
    name,
    read: true,
    write: false,
    share: false,
    expiry: name === 'External Auditor' ? '7d' : '30d',
  })
}

/* ── 5. Event & Calendar Tracking ── */
const selectedDay = ref(22)
const newEventTitle = ref('')
const calendarEvents = ref({
  18: [{ title: 'Supplier SLA Review', time: '14:00' }],
  22: [
    { title: 'Month-End Close Prep', time: '11:30' },
    { title: 'Plant PM Window', time: '16:00' },
  ],
  25: [{ title: 'Quarterly Tax Filing', time: '10:00' }],
  28: [{ title: 'Inventory Cycle Count', time: '09:00' }],
})

const DAYS = Array.from({ length: 14 }, (_, i) => 17 + i)
const dayEvents = computed(() => calendarEvents.value[selectedDay.value] || [])

function addCalendarEvent() {
  const title = newEventTitle.value.trim()
  if (!title) return
  if (!calendarEvents.value[selectedDay.value]) {
    calendarEvents.value[selectedDay.value] = []
  }
  calendarEvents.value[selectedDay.value].push({ title, time: '15:00' })
  newEventTitle.value = ''
}

function runTourAction(actionKey) {
  switch (actionKey) {
    case 'ic-switch-po':
      activeChannel.value = 'PO-2026-089'
      break
    case 'ic-send-approved':
      sendChat('Approved on my end')
      break
    case 'da-drop-qc':
      addSampleFile(SAMPLE_FILES[0])
      break
    case 'da-share-qc': {
      addSampleFile(SAMPLE_FILES[0])
      const qc = attachments.value.find((f) => f.name === 'QC_Report.pdf')
      if (qc) qc.visibility = 'Shared'
      break
    }
    case 'cm-insert-finance':
      insertMention('@Finance')
      break
    case 'cm-post-demo':
      commentInput.value = '@Finance approved urgent release for INV-412'
      postComment()
      break
    case 'ps-add-auditor':
      addCollaborator('External Auditor')
      break
    case 'ps-grant-wh-write': {
      const wh = collaborators.value.find((c) => c.name === 'Warehouse Sup.')
      if (wh) wh.write = true
      break
    }
    case 'ec-select-25':
      selectedDay.value = 25
      break
    case 'ec-pin-audit':
      selectedDay.value = 22
      if (!(calendarEvents.value[22] || []).some((ev) => ev.title === 'Audit Sign-Off Call')) {
        newEventTitle.value = 'Audit Sign-Off Call'
        addCalendarEvent()
      }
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
    <!-- 1. Internal Chat & Messaging -->
    <div v-if="demoId === 'internal-chat'" class="erp-dm-stack">
      <div class="erp-dm-seg" data-tour="ic-channels" role="group" aria-label="Linked record channels">
        <button
          v-for="ch in ['SO-2026-0142', 'PO-2026-089']"
          :key="ch"
          type="button"
          class="erp-dm-seg-btn"
          :class="{ active: activeChannel === ch }"
          :data-tour-action="`ic-ch-${ch}`"
          @click="activeChannel = ch"
        >
          #{{ ch }}
        </button>
      </div>

      <div class="erp-dm-chat-feed" data-tour="ic-feed">
        <div v-for="(msg, i) in channels[activeChannel]" :key="i" class="erp-dm-chat-msg">
          <div class="erp-dm-chat-meta">
            <strong>{{ msg.sender }}</strong>
            <span class="erp-dm-tag">{{ msg.role }}</span>
            <span class="erp-dm-mono erp-dm-sub">{{ msg.time }}</span>
          </div>
          <p>{{ msg.text }}</p>
        </div>
      </div>

      <div class="erp-dm-pills" data-tour="ic-quick">
        <button
          type="button"
          class="erp-dm-chip"
          data-tour-action="ic-reply-approved"
          @click="sendChat('Approved on my end')"
        >
          + Approved on my end
        </button>
        <button type="button" class="erp-dm-chip" @click="sendChat('Checking stock now')">
          + Checking stock now
        </button>
      </div>

      <form class="erp-dm-add-form" @submit.prevent="sendChat()">
        <input v-model="chatInput" type="text" placeholder="Message team in context..." aria-label="Chat message" />
        <button type="submit" class="erp-dm-btn-primary" :disabled="!chatInput.trim()" aria-label="Send message">
          <Send :size="13" />
        </button>
      </form>
    </div>

    <!-- 2. Document Attachments -->
    <div v-else-if="demoId === 'doc-attachments'" class="erp-dm-stack">
      <div class="erp-dm-toolbar" data-tour="da-toolbar">
        <span class="erp-dm-sub erp-dm-mono">INV-2026-0412 · {{ attachments.length }} files</span>
        <div class="erp-dm-pills">
          <button
            v-for="sample in SAMPLE_FILES"
            :key="sample.name"
            type="button"
            class="erp-dm-btn-sm"
            draggable="true"
            :data-tour-action="sample.name === 'QC_Report.pdf' ? 'da-chip-qc' : undefined"
            :disabled="attachments.some((f) => f.name === sample.name)"
            @dragstart="onFileChipDragStart($event, sample.name)"
            @dragend="attachDragName = ''; attachDropOver = false"
            @click="addSampleFile(sample)"
          >
            <Plus :size="11" />
            <span>{{ sample.name }}</span>
          </button>
        </div>
      </div>

      <div
        class="erp-dm-vault"
        data-tour="da-vault"
        data-tour-drop="da-vault"
        :class="{ 'is-drop-over': attachDropOver }"
        @dragover.prevent="attachDropOver = true"
        @dragleave="attachDropOver = false"
        @drop.prevent="onVaultDrop"
      >
        <div v-if="attachments.length" class="erp-dm-list">
          <div v-for="file in attachments" :key="file.id" class="erp-dm-file-row">
            <Paperclip :size="14" class="erp-dm-accent-ico" aria-hidden="true" />
            <div class="erp-dm-task-copy">
              <strong>{{ file.name }}</strong>
              <small class="erp-dm-mono">{{ file.size }}</small>
            </div>
            <button
              type="button"
              class="erp-dm-chip"
              :class="{ active: file.visibility === 'Shared' }"
              :data-tour-action="file.name === 'QC_Report.pdf' ? 'da-vis-qc' : undefined"
              @click="file.visibility = file.visibility === 'Shared' ? 'Internal' : 'Shared'"
            >
              {{ file.visibility }}
            </button>
            <button
              type="button"
              class="erp-dm-icon-x"
              :aria-label="`Remove ${file.name}`"
              @click="attachments = attachments.filter((f) => f.id !== file.id)"
            >
              <X :size="13" />
            </button>
          </div>
        </div>
        <div v-else class="erp-dm-empty">All attachments removed. Drag a file here or click a sample above.</div>
      </div>
    </div>

    <!-- 3. Comments & Mentions -->
    <div v-else-if="demoId === 'comments-mentions'" class="erp-dm-stack">
      <div class="erp-dm-pills" data-tour="cm-mentions">
        <button
          v-for="tag in ['@Finance', '@Procurement', '@Sarah']"
          :key="tag"
          type="button"
          class="erp-dm-chip"
          :data-tour-action="tag === '@Finance' ? 'cm-tag-finance' : undefined"
          @click="insertMention(tag)"
        >
          {{ tag }}
        </button>
      </div>

      <form class="erp-dm-add-form" data-tour="cm-form" @submit.prevent="postComment">
        <input v-model="commentInput" type="text" placeholder="Write comment with @mention..." aria-label="Comment" />
        <button type="submit" class="erp-dm-btn-primary" data-tour-action="cm-post-btn" :disabled="!commentInput.trim()">
          Post
        </button>
      </form>

      <p v-if="mentionBanner" class="erp-dm-ok" role="status">{{ mentionBanner }}</p>

      <div class="erp-dm-list">
        <div v-for="c in comments" :key="c.id" class="erp-dm-chat-msg">
          <div class="erp-dm-chat-meta">
            <strong>{{ c.author }}</strong>
            <span class="erp-dm-mono erp-dm-sub">{{ c.time }}</span>
          </div>
          <p>{{ c.text }}</p>
        </div>
      </div>
    </div>

    <!-- 4. Document Permission Sharing -->
    <div v-else-if="demoId === 'permission-sharing'" class="erp-dm-stack">
      <div class="erp-dm-toolbar" data-tour="ps-toolbar">
        <span class="erp-dm-sub erp-dm-mono">Share Access · QTN-2026-304</span>
        <div class="erp-dm-pills">
          <button
            v-for="name in ADDABLE_COLLABS"
            :key="name"
            type="button"
            class="erp-dm-btn-sm"
            :data-tour-action="name === 'External Auditor' ? 'ps-add-auditor' : undefined"
            :disabled="collaborators.some((c) => c.name === name)"
            @click="addCollaborator(name)"
          >
            <Plus :size="11" />
            <span>{{ name }}</span>
          </button>
        </div>
      </div>

      <div class="erp-dm-list" data-tour="ps-list">
        <div v-for="collab in collaborators" :key="collab.id" class="erp-dm-share-row">
          <strong class="erp-dm-share-name">{{ collab.name }}</strong>
          <div class="erp-dm-pills">
            <button
              v-for="perm in ['read', 'write', 'share']"
              :key="perm"
              type="button"
              class="erp-dm-mini-chip"
              :class="{ active: collab[perm] }"
              :data-tour-action="collab.name === 'Warehouse Sup.' && perm === 'write' ? 'ps-wh-write' : undefined"
              @click="collab[perm] = !collab[perm]"
            >
              {{ perm[0].toUpperCase() + perm.slice(1) }}
            </button>
          </div>
          <select v-model="collab.expiry" class="erp-dm-select" :aria-label="`${collab.name} expiry`">
            <option>7d</option>
            <option>30d</option>
            <option>No Expiry</option>
          </select>
          <button
            type="button"
            class="erp-dm-icon-x"
            :aria-label="`Revoke ${collab.name}`"
            @click="collaborators = collaborators.filter((c) => c.id !== collab.id)"
          >
            <X :size="13" />
          </button>
        </div>
      </div>
    </div>

    <!-- 5. Event & Calendar Tracking -->
    <div v-else class="erp-dm-stack">
      <div class="erp-dm-cal-grid" data-tour="ec-grid" role="group" aria-label="November 2026 dates">
        <button
          v-for="day in DAYS"
          :key="day"
          type="button"
          class="erp-dm-cal-day"
          :class="{ active: selectedDay === day, hasEvent: (calendarEvents[day] || []).length > 0 }"
          :data-tour-action="day === 25 ? 'ec-day-25' : (day === 22 ? 'ec-day-22' : undefined)"
          @click="selectedDay = day"
        >
          <span class="erp-dm-mono">{{ day }}</span>
          <i v-if="(calendarEvents[day] || []).length" aria-hidden="true"></i>
        </button>
      </div>

      <div class="erp-dm-card">
        <span class="erp-dm-log-head">Nov {{ selectedDay }}, 2026 · Milestones</span>
        <div v-if="dayEvents.length" class="erp-dm-list">
          <div v-for="(ev, i) in dayEvents" :key="i" class="erp-dm-event-row">
            <span class="erp-dm-mono erp-dm-tag">{{ ev.time }}</span>
            <span>{{ ev.title }}</span>
          </div>
        </div>
        <p v-else class="erp-dm-sub">No milestones scheduled on this date.</p>
      </div>

      <form class="erp-dm-add-form" data-tour="ec-form" @submit.prevent="addCalendarEvent">
        <input
          v-model="newEventTitle"
          type="text"
          :placeholder="`Add reminder for Nov ${selectedDay}...`"
          aria-label="Milestone title"
        />
        <button
          type="submit"
          class="erp-dm-btn-primary"
          data-tour-action="ec-pin-btn"
          :disabled="!newEventTitle.trim()"
        >
          Pin Event
        </button>
      </form>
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
  gap: 5px;
}

.erp-dm-seg {
  display: inline-flex;
  align-self: flex-start;
  padding: 2px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
}

.erp-dm-seg-btn {
  padding: 4px 10px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--erp-text-soft);
  font-family: var(--erp-font-mono);
  font-size: 0.7rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-dm-seg-btn.active {
  background: var(--erp-accent);
  color: var(--erp-on-accent);
}

.erp-dm-chip,
.erp-dm-mini-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-pill);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-size: 0.69rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-dm-chip.active,
.erp-dm-mini-chip.active {
  border-color: var(--erp-tag-border);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-dm-mono {
  font-family: var(--erp-font-mono);
  font-variant-numeric: tabular-nums;
}

.erp-dm-sub {
  margin: 0;
  color: var(--erp-text-faint);
  font-size: 0.7rem;
}

.erp-dm-chat-feed,
.erp-dm-list {
  display: grid;
  gap: 6px;
}

.erp-dm-chat-msg {
  padding: 8px 10px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-dm-chat-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;
  font-size: 0.72rem;
}

.erp-dm-chat-meta strong {
  color: var(--erp-text);
}

.erp-dm-chat-msg p {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: 0.74rem;
  line-height: 1.45;
}

.erp-dm-tag {
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-size: 0.62rem;
  font-weight: 700;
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
  font-size: 0.74rem;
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
  gap: 4px;
  padding: 4px 9px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: 0.7rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-dm-btn-sm:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.erp-dm-file-row,
.erp-dm-share-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-dm-accent-ico {
  color: var(--erp-accent-2);
  flex: none;
}

.erp-dm-task-copy {
  flex: 1;
  min-width: 0;
}

.erp-dm-task-copy strong,
.erp-dm-task-copy small {
  display: block;
}

.erp-dm-task-copy strong {
  color: var(--erp-text);
  font-size: 0.75rem;
}

.erp-dm-task-copy small {
  color: var(--erp-text-faint);
  font-size: 0.67rem;
}

.erp-dm-share-name {
  flex: 1;
  min-width: min(110px, 100%);
  color: var(--erp-text);
  font-size: 0.74rem;
}

.erp-dm-select {
  padding: 3px 6px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: 0.68rem;
}

.erp-dm-icon-x {
  display: grid;
  place-items: center;
  padding: 2px;
  border: 0;
  background: transparent;
  color: var(--erp-text-faint);
  cursor: pointer;
}

.erp-dm-icon-x:hover {
  color: var(--erp-error);
}

.erp-dm-ok {
  margin: 0;
  color: var(--erp-success);
  font-size: 0.72rem;
  font-weight: 600;
}

.erp-dm-empty {
  padding: 18px 12px;
  border: 1px dashed var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  color: var(--erp-text-faint);
  text-align: center;
  font-size: 0.75rem;
}

.erp-dm-vault {
  border-radius: var(--erp-radius-md);
  transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;
}

.erp-dm-vault.is-drop-over {
  padding: 6px;
  border: 1.5px dashed var(--erp-accent-2);
  background: color-mix(in srgb, var(--erp-accent-2) 6%, var(--erp-surface));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--erp-accent-2) 14%, transparent);
}

.erp-dm-cal-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 5px;
}

.erp-dm-cal-day {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  height: 36px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-size: 0.73rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-dm-cal-day.hasEvent i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--erp-accent-2);
}

.erp-dm-cal-day.active {
  border-color: var(--erp-accent);
  background: var(--erp-accent);
  color: var(--erp-on-accent);
}

.erp-dm-cal-day.active i {
  background: var(--erp-on-accent);
}

.erp-dm-card {
  padding: 10px 12px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-dm-log-head {
  display: block;
  margin-bottom: 6px;
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.66rem;
  font-weight: 700;
  text-transform: uppercase;
}

.erp-dm-event-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.74rem;
  color: var(--erp-text);
}
</style>
