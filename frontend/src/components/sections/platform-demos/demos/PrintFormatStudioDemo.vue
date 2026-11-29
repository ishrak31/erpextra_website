<script setup>
import { computed, ref, watch } from 'vue'
import {
  ArrowDown,
  ArrowUp,
  Check,
  Code2,
  Eye,
  FileCheck2,
  Files,
  GripVertical,
  Layers,
  Mail,
  PenTool,
  Plus,
  Printer,
  QrCode,
  Send,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-vue-next'
import {
  ACCENT_SWATCHES,
  BLOCK_CATALOG,
  BRANCHES,
  CURRENCIES,
  CUSTOMER_GROUPS,
  DEFAULT_CANVAS_BLOCKS,
  DEFAULT_RULES,
  DYNAMIC_TOKEN_DEFS,
  SAMPLE_EXTRA_ITEM,
  TRANSACTIONS,
  computeTaxProfile,
  evaluateRule,
  formatMoney,
  getRegionalBankDetails,
  getRegionalDisclaimer,
  getRegionalTerms,
  printDocumentsViaIframe,
} from './printFormatData'

/* ── Active Transaction & Context State ── */
const selectedTxId = ref(TRANSACTIONS[0].id)
const layoutMode = ref('a4') // 'a4' | 'thermal' | 'multipage'
const viewMode = ref('design') // 'design' | 'preview' | 'jinja'
const sidebarTab = ref('blocks') // 'blocks' | 'inspector' (used below 960px container)

const branch = ref(TRANSACTIONS[0].branch)
const currency = ref(TRANSACTIONS[0].currency)
const customerGroup = ref(TRANSACTIONS[0].customerGroup)
const editableItems = ref(TRANSACTIONS[0].items.map((it) => ({ ...it })))

/* ── Brand, Canvas Blocks, Selection & Rules ── */
const companyName = ref('ERPEXTRA Industries Ltd.')
const companyMeta = ref('VAT Reg · 31094822-01 · Dhaka')
const selectedSwatch = ref(ACCENT_SWATCHES[0])
const headerStyle = ref('accent') // 'accent' | 'banner' | 'minimal'

const canvasBlocks = ref([...DEFAULT_CANVAS_BLOCKS])
const selectedBlockId = ref('header')
const activeTokens = ref(['doc.name'])

const rules = ref(JSON.parse(JSON.stringify(DEFAULT_RULES)))

const itemCols = ref({ sku: false, discount: false, zebra: true })
const sigCols = ref(2)
const sigTitle = ref('Chief Financial Officer')
const qrPos = ref('left')

/* ── Output Overlays (Email & Batch) ── */
const activeModal = ref('') // '' | 'email' | 'batch'
const emailTo = ref(TRANSACTIONS[0].partyEmail)
const emailSubject = ref('')
const emailBody = ref('')
const emailSentToast = ref('')
const batchSelectedIds = ref(TRANSACTIONS.filter((t) => t.isBatchInvoice).map((t) => t.id))
const statusToast = ref('')

/* ── Drag & Drop State ── */
const dragPayload = ref(null)
const dropTarget = ref({ index: -1, position: 'before' })

const currentTx = computed(
  () => TRANSACTIONS.find((t) => t.id === selectedTxId.value) || TRANSACTIONS[0]
)

watch(
  selectedTxId,
  (id) => {
    const tx = TRANSACTIONS.find((t) => t.id === id) || TRANSACTIONS[0]
    branch.value = tx.branch
    currency.value = tx.currency
    customerGroup.value = tx.customerGroup
    editableItems.value = tx.items.map((it) => ({ ...it }))
    emailTo.value = tx.partyEmail
    emailSentToast.value = ''
  },
  { immediate: false }
)

const contextObj = computed(() => ({
  branch: branch.value,
  currency: currency.value,
  customerGroup: customerGroup.value,
}))

const taxProfile = computed(() =>
  computeTaxProfile({
    branch: branch.value,
    customerGroup: customerGroup.value,
    docType: currentTx.value.docType,
    items: editableItems.value,
  })
)

const evaluatedRules = computed(() => {
  const ctx = { ...contextObj.value, grandTotalUsd: taxProfile.value.grandTotalUsd }
  return {
    bank_details: evaluateRule(rules.value.bank_details, ctx),
    tax_disclaimer: evaluateRule(rules.value.tax_disclaimer, ctx),
    terms: evaluateRule(rules.value.terms, ctx),
  }
})

const bankCopy = computed(() => getRegionalBankDetails(contextObj.value))
const disclaimerCopy = computed(() => getRegionalDisclaimer(contextObj.value))
const termsCopy = computed(() =>
  getRegionalTerms({ customerGroup: customerGroup.value, docType: currentTx.value.docType })
)

const activeTokenPills = computed(() => {
  const map = {
    'doc.name': { label: 'Doc #', live: currentTx.value.id, jinja: '{{ doc.name }}' },
    'doc.party_tax_id': { label: 'Tax ID', live: currentTx.value.partyTaxId, jinja: '{{ doc.party_tax_id }}' },
    'doc.branch': { label: 'Branch', live: branch.value, jinja: '{{ doc.branch }}' },
    'doc.currency': { label: 'Currency', live: currency.value, jinja: '{{ doc.currency }}' },
  }
  return activeTokens.value
    .filter((k) => map[k])
    .map((k) => ({
      key: k,
      label: map[k].label,
      display: viewMode.value === 'jinja' ? map[k].jinja : map[k].live,
    }))
})

const visibleRenderBlocks = computed(() =>
  canvasBlocks.value.filter((id) => {
    if (viewMode.value === 'design') return true
    const ev = evaluatedRules.value[id]
    return ev ? ev.visible : true
  })
)

const pageSplitIndex = computed(() => {
  if (layoutMode.value !== 'multipage') return visibleRenderBlocks.value.length
  const itemsPos = visibleRenderBlocks.value.indexOf('items')
  if (itemsPos >= 0 && itemsPos < visibleRenderBlocks.value.length - 1) {
    return Math.max(3, itemsPos + 1)
  }
  return Math.ceil(visibleRenderBlocks.value.length / 2)
})

const pageOneBlocks = computed(() => visibleRenderBlocks.value.slice(0, pageSplitIndex.value))
const pageTwoBlocks = computed(() =>
  layoutMode.value === 'multipage' ? visibleRenderBlocks.value.slice(pageSplitIndex.value) : []
)

const batchPreviewItems = computed(() =>
  TRANSACTIONS.filter((t) => t.isBatchInvoice).map((t) => {
    const tp = computeTaxProfile({
      branch: t.branch,
      customerGroup: t.customerGroup,
      docType: t.docType,
      items: t.items,
    })
    const conds = []
    if (evaluateRule(rules.value.bank_details, { ...t, grandTotalUsd: tp.grandTotalUsd }).visible) {
      conds.push('Bank Wire')
    }
    if (evaluateRule(rules.value.tax_disclaimer, { ...t, grandTotalUsd: tp.grandTotalUsd }).visible) {
      conds.push('Tax Notice')
    }
    if (evaluateRule(rules.value.terms, { ...t, grandTotalUsd: tp.grandTotalUsd }).visible) {
      conds.push('Terms')
    }
    return {
      ...t,
      formattedTotal: formatMoney(tp.grandTotalUsd, t.currency),
      activeConds: conds,
    }
  })
)

/* ── Helpers for Jinja Strings (never embed literal double-close-braces in template) ── */
function jTxt(live, path) {
  return viewMode.value === 'jinja' ? `{{ ${path} }}` : live
}

function jMoney(usd, path) {
  return viewMode.value === 'jinja'
    ? `{{ format_currency(${path}, doc.currency) }}`
    : formatMoney(usd, currency.value)
}

function jRow(idx, field, live) {
  return viewMode.value === 'jinja' ? `{{ row_${idx + 1}.${field} }}` : live
}

function jCondWrap(blockId, inner) {
  const ev = evaluatedRules.value[blockId]
  if (!ev || !ev.jinjaStart) return inner
  return `${ev.jinjaStart} ${inner} ${ev.jinjaEnd}`
}

/* ── Actions ── */
function blockMeta(id) {
  return BLOCK_CATALOG.find((b) => b.id === id) || { id, label: id, conditional: false }
}

function isOnCanvas(id) {
  return canvasBlocks.value.includes(id)
}

function selectBlock(id) {
  selectedBlockId.value = id
  sidebarTab.value = 'inspector'
}

function toggleBlock(id) {
  const idx = canvasBlocks.value.indexOf(id)
  if (idx >= 0) {
    canvasBlocks.value.splice(idx, 1)
    if (selectedBlockId.value === id) {
      selectedBlockId.value = canvasBlocks.value[0] || ''
    }
  } else {
    canvasBlocks.value.push(id)
    selectedBlockId.value = id
  }
}

function moveBlock(id, delta) {
  const idx = canvasBlocks.value.indexOf(id)
  const next = idx + delta
  if (idx < 0 || next < 0 || next >= canvasBlocks.value.length) return
  const arr = [...canvasBlocks.value]
  const [moved] = arr.splice(idx, 1)
  arr.splice(next, 0, moved)
  canvasBlocks.value = arr
}

function removeBlockById(id) {
  canvasBlocks.value = canvasBlocks.value.filter((b) => b !== id)
  if (selectedBlockId.value === id) {
    selectedBlockId.value = canvasBlocks.value[0] || ''
  }
}

function resetCanvasLayout() {
  canvasBlocks.value = [...DEFAULT_CANVAS_BLOCKS]
  selectedBlockId.value = 'header'
}

function adjustQty(idx, delta) {
  const item = editableItems.value[idx]
  if (!item) return
  item.qty = Math.max(1, Math.min(30, item.qty + delta))
}

function addLineItem() {
  editableItems.value.push({
    ...SAMPLE_EXTRA_ITEM,
    sku: `SRV-${10 + editableItems.value.length}`,
  })
}

function removeLineItem(idx) {
  if (editableItems.value.length <= 1) return
  editableItems.value.splice(idx, 1)
}

function toggleToken(key) {
  const idx = activeTokens.value.indexOf(key)
  if (idx >= 0) activeTokens.value.splice(idx, 1)
  else activeTokens.value.push(key)
}

function ruleModeChanged(blockId) {
  const r = rules.value[blockId]
  if (r.mode === 'currency_is' || r.mode === 'currency_not') r.value = 'BDT'
  else if (r.mode === 'branch_is') r.value = BRANCHES[2]
  else if (r.mode === 'group_is') r.value = CUSTOMER_GROUPS[1]
  else if (r.mode === 'total_gte') r.value = '3000'
  else r.value = ''
}

/* ── Print / Email / Batch Actions ── */
function triggerSinglePrint() {
  printDocumentsViaIframe({
    docs: [
      {
        ...currentTx.value,
        branch: branch.value,
        currency: currency.value,
        customerGroup: customerGroup.value,
        items: editableItems.value,
      },
    ],
    layout: layoutMode.value,
    brand: {
      companyName: companyName.value,
      companyMeta: companyMeta.value,
      swatch: selectedSwatch.value,
    },
    blocks: canvasBlocks.value,
    rules: rules.value,
    itemCols: itemCols.value,
    sigCols: sigCols.value,
    sigTitle: sigTitle.value,
    qrPos: qrPos.value,
    activeTokens: activeTokens.value,
  })
  statusToast.value = `Prepared print/PDF dialog for ${currentTx.value.id} (${layoutMode.value.toUpperCase()})`
  setTimeout(() => {
    statusToast.value = ''
  }, 3500)
}

function openEmailModal() {
  emailTo.value = currentTx.value.partyEmail
  emailSubject.value = `${currentTx.value.docType} ${currentTx.value.id} from ${companyName.value}`
  emailBody.value = `Dear ${currentTx.value.partyName},\n\nPlease find attached standardized PDF ${currentTx.value.id} (${formatMoney(taxProfile.value.grandTotalUsd, currency.value)}) processed via ${branch.value}.\n\nBest regards,\n${companyName.value}`
  emailSentToast.value = ''
  activeModal.value = 'email'
}

function sendEmailDispatch() {
  if (!emailTo.value.trim()) return
  emailSentToast.value = `Dispatched ${currentTx.value.id}_${layoutMode.value.toUpperCase()}.pdf to ${emailTo.value}`
}

function toggleBatchId(id) {
  const idx = batchSelectedIds.value.indexOf(id)
  if (idx >= 0) batchSelectedIds.value.splice(idx, 1)
  else batchSelectedIds.value.push(id)
}

function triggerBatchPrint() {
  const docs = TRANSACTIONS.filter((t) => batchSelectedIds.value.includes(t.id))
  if (!docs.length) return
  printDocumentsViaIframe({
    docs,
    layout: layoutMode.value === 'thermal' ? 'thermal' : 'a4',
    brand: {
      companyName: companyName.value,
      companyMeta: companyMeta.value,
      swatch: selectedSwatch.value,
    },
    blocks: canvasBlocks.value,
    rules: rules.value,
    itemCols: itemCols.value,
    sigCols: sigCols.value,
    sigTitle: sigTitle.value,
    qrPos: qrPos.value,
    activeTokens: activeTokens.value,
  })
  activeModal.value = ''
  statusToast.value = `Batch print ready: ${docs.length} documents formatted with live per-record rules`
  setTimeout(() => {
    statusToast.value = ''
  }, 4000)
}

/* ── HTML5 Drag & Drop ── */
function onPaletteDragStart(e, blockId) {
  dragPayload.value = { source: 'palette', blockId }
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'copyMove'
    e.dataTransfer.setData('text/plain', blockId)
  }
}

function onCanvasDragStart(e, blockId) {
  dragPayload.value = { source: 'canvas', blockId }
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', blockId)
  }
}

function onBlockDragOver(e, globalIdx) {
  if (!dragPayload.value) return
  e.preventDefault()
  const rect = e.currentTarget.getBoundingClientRect()
  const position = e.clientY - rect.top > rect.height / 2 ? 'after' : 'before'
  dropTarget.value = { index: globalIdx, position }
}

function onBlockDrop(e, targetId) {
  e.preventDefault()
  e.stopPropagation()
  if (!dragPayload.value) return

  const { blockId } = dragPayload.value
  const arr = [...canvasBlocks.value]
  const targetIdx = arr.indexOf(targetId)
  if (targetIdx < 0) {
    onDragEnd()
    return
  }

  let insertAt = dropTarget.value.position === 'after' ? targetIdx + 1 : targetIdx
  const existingIdx = arr.indexOf(blockId)

  if (existingIdx >= 0) {
    arr.splice(existingIdx, 1)
    if (existingIdx < insertAt) insertAt -= 1
  }
  arr.splice(Math.max(0, insertAt), 0, blockId)
  canvasBlocks.value = arr
  selectedBlockId.value = blockId
  onDragEnd()
}

function onSheetDrop(e) {
  e.preventDefault()
  if (!dragPayload.value) return
  const { blockId } = dragPayload.value
  if (!isOnCanvas(blockId)) {
    canvasBlocks.value.push(blockId)
    selectedBlockId.value = blockId
  }
  onDragEnd()
}

function onDragEnd() {
  dragPayload.value = null
  dropTarget.value = { index: -1, position: 'before' }
}

function runTourAction(actionKey) {
  if (actionKey === 'add-bank') {
    sidebarTab.value = 'blocks'
    if (!canvasBlocks.value.includes('bank_details')) {
      canvasBlocks.value.push('bank_details')
    }
    selectedBlockId.value = 'bank_details'
  } else if (actionKey === 'curr-usd') {
    currency.value = 'USD'
  } else if (actionKey === 'layout-thermal') {
    layoutMode.value = 'thermal'
  } else if (actionKey === 'preview-a4') {
    layoutMode.value = 'a4'
    viewMode.value = 'preview'
  } else if (actionKey === 'finish') {
    viewMode.value = 'design'
  }
}

defineExpose({ runTourAction })
</script>

<template>
  <div class="erp-pfd-root">
    <!-- Row 1: Studio Command Toolbar -->
    <div class="erp-pfd-topbar">
      <div class="erp-pfd-top-left">
        <label class="erp-pfd-sr-only" for="pfd-tx-select">Sample transaction record</label>
        <select id="pfd-tx-select" v-model="selectedTxId" class="erp-pfd-tx-select">
          <option v-for="tx in TRANSACTIONS" :key="tx.id" :value="tx.id">
            {{ tx.id }} · {{ tx.docType }} ({{ tx.partyName }})
          </option>
        </select>

        <div data-tour="pf-layout" class="erp-pfd-seg" role="group" aria-label="Paper layout format">
          <button
            v-for="(lbl, key) in { a4: 'A4', thermal: 'Thermal 80mm', multipage: 'Multi-Page' }"
            :key="key"
            type="button"
            :data-tour-action="key === 'thermal' ? 'layout-thermal' : undefined"
            class="erp-pfd-seg-btn"
            :class="{ active: layoutMode === key }"
            @click="layoutMode = key"
          >
            {{ lbl }}
          </button>
        </div>
      </div>

      <div class="erp-pfd-top-right">
        <div class="erp-pfd-seg" role="group" aria-label="Canvas mode">
          <button
            type="button"
            class="erp-pfd-seg-btn"
            :class="{ active: viewMode === 'design' }"
            @click="viewMode = 'design'"
          >
            <PenTool :size="12" aria-hidden="true" />
            <span>Design</span>
          </button>
          <button
            type="button"
            data-tour-action="preview-mode"
            class="erp-pfd-seg-btn"
            :class="{ active: viewMode === 'preview' }"
            @click="viewMode = 'preview'"
          >
            <Eye :size="12" aria-hidden="true" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            class="erp-pfd-seg-btn"
            :class="{ active: viewMode === 'jinja' }"
            @click="viewMode = 'jinja'"
          >
            <Code2 :size="12" aria-hidden="true" />
            <span>Jinja</span>
          </button>
        </div>

        <div data-tour="pf-outputs" class="erp-pfd-output-btns">
          <button type="button" class="erp-pfd-btn-primary" @click="triggerSinglePrint">
            <Printer :size="12" aria-hidden="true" />
            <span>Print / PDF</span>
          </button>
          <button type="button" class="erp-pfd-btn-outline" @click="openEmailModal">
            <Mail :size="12" aria-hidden="true" />
            <span>Email</span>
          </button>
          <button type="button" class="erp-pfd-btn-outline" @click="activeModal = 'batch'">
            <Files :size="12" aria-hidden="true" />
            <span>Batch ({{ batchSelectedIds.length }})</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Row 2: Live Conditional Context Bar -->
    <div data-tour="pf-context" class="erp-pfd-context">
      <span class="erp-pfd-ctx-title">Live Context</span>

      <div class="erp-pfd-ctx-group">
        <label for="pfd-ctx-branch">Branch</label>
        <select id="pfd-ctx-branch" v-model="branch" class="erp-pfd-ctx-select">
          <option v-for="b in BRANCHES" :key="b" :value="b">{{ b }}</option>
        </select>
      </div>

      <div class="erp-pfd-ctx-group">
        <label for="pfd-ctx-curr">Currency</label>
        <div class="erp-pfd-mini-pills">
          <button
            v-for="c in Object.keys(CURRENCIES)"
            :key="c"
            type="button"
            :data-tour-action="c === 'USD' ? 'curr-usd' : undefined"
            class="erp-pfd-mini-pill"
            :class="{ active: currency === c }"
            @click="currency = c"
          >
            {{ c }}
          </button>
        </div>
      </div>

      <div class="erp-pfd-ctx-group">
        <label for="pfd-ctx-group">Customer Group</label>
        <select id="pfd-ctx-group" v-model="customerGroup" class="erp-pfd-ctx-select">
          <option v-for="g in CUSTOMER_GROUPS" :key="g" :value="g">{{ g }}</option>
        </select>
      </div>

      <span v-if="statusToast" class="erp-pfd-toast" role="status">
        <FileCheck2 :size="12" aria-hidden="true" />
        <span>{{ statusToast }}</span>
      </span>
    </div>

    <!-- Main Designer Workspace -->
    <div class="erp-pfd-workspace">
      <!-- Compact Sidebar Tabs (shown only below 960px container width) -->
      <div class="erp-pfd-mobile-tabs" role="tablist">
        <button
          type="button"
          class="erp-pfd-mtab"
          :class="{ active: sidebarTab === 'blocks' }"
          @click="sidebarTab = 'blocks'"
        >
          <Layers :size="13" aria-hidden="true" />
          <span>Blocks ({{ canvasBlocks.length }})</span>
        </button>
        <button
          type="button"
          class="erp-pfd-mtab"
          :class="{ active: sidebarTab === 'inspector' }"
          @click="sidebarTab = 'inspector'"
        >
          <SlidersHorizontal :size="13" aria-hidden="true" />
          <span>Inspector</span>
        </button>
      </div>

      <!-- Left Block Palette -->
      <aside data-tour="pf-palette" class="erp-pfd-palette-pane" :class="{ 'is-hidden-narrow': sidebarTab !== 'blocks' }">
        <div class="erp-pfd-pane-head">
          <strong>Document Blocks</strong>
          <button type="button" class="erp-pfd-link-btn" @click="resetCanvasLayout">Reset</button>
        </div>

        <div class="erp-pfd-palette-list">
          <button
            v-for="blk in BLOCK_CATALOG"
            :key="blk.id"
            type="button"
            :data-tour-action="blk.id === 'bank_details' ? 'add-bank' : undefined"
            draggable="true"
            class="erp-pfd-pal-item"
            :class="{ on: isOnCanvas(blk.id), selected: selectedBlockId === blk.id }"
            @dragstart="onPaletteDragStart($event, blk.id)"
            @dragend="onDragEnd"
            @click="isOnCanvas(blk.id) ? selectBlock(blk.id) : toggleBlock(blk.id)"
          >
            <GripVertical :size="12" class="erp-pfd-grip" aria-hidden="true" />
            <span class="erp-pfd-pal-label">{{ blk.label }}</span>
            <span v-if="blk.conditional" class="erp-pfd-cond-dot" title="Supports conditional visibility">IF</span>
            <span
              class="erp-pfd-pal-act"
              :title="isOnCanvas(blk.id) ? 'Remove from canvas' : 'Add to canvas'"
              @click.stop="toggleBlock(blk.id)"
            >
              <Check v-if="isOnCanvas(blk.id)" :size="12" />
              <Plus v-else :size="12" />
            </span>
          </button>
        </div>
      </aside>

      <!-- Center Document Canvas -->
      <div class="erp-pfd-canvas" @dragover.prevent @drop="onSheetDrop">
        <div v-if="!visibleRenderBlocks.length" class="erp-pfd-empty-sheet">
          <p>No blocks placed on the sheet. Drag blocks from the palette or restore the default layout.</p>
          <button type="button" class="erp-pfd-btn-primary" @click="resetCanvasLayout">Restore Layout</button>
        </div>

        <!-- Page 1 (or single A4 / Thermal sheet) -->
        <div
          v-else
          class="erp-pfd-sheet"
          data-tour-drop="pf-sheet"
          :class="[`is-${layoutMode}`, `hdr-${headerStyle}`]"
          :style="{
            '--pf-brand': selectedSwatch.hex,
            '--pf-brand-tint': selectedSwatch.tint,
          }"
        >
          <div
            v-for="blockId in pageOneBlocks"
            :key="`p1-${blockId}`"
            :draggable="viewMode === 'design'"
            class="erp-pfd-block"
            :class="{
              'is-design': viewMode === 'design',
              'is-selected': viewMode === 'design' && selectedBlockId === blockId,
              'is-muted-cond':
                viewMode === 'design' && evaluatedRules[blockId] && !evaluatedRules[blockId].visible,
              'is-drop-before':
                dropTarget.index === canvasBlocks.indexOf(blockId) && dropTarget.position === 'before',
              'is-drop-after':
                dropTarget.index === canvasBlocks.indexOf(blockId) && dropTarget.position === 'after',
            }"
            @click="viewMode === 'design' && selectBlock(blockId)"
            @dragstart="viewMode === 'design' && onCanvasDragStart($event, blockId)"
            @dragover="viewMode === 'design' && onBlockDragOver($event, canvasBlocks.indexOf(blockId))"
            @drop="viewMode === 'design' && onBlockDrop($event, blockId)"
            @dragend="onDragEnd"
          >
            <!-- Floating Block Toolbar (Design Mode Only) -->
            <div v-if="viewMode === 'design'" class="erp-pfd-bchrome">
              <span class="erp-pfd-btag">
                <GripVertical :size="10" aria-hidden="true" />
                <span>{{ blockMeta(blockId).label }}</span>
                <em v-if="evaluatedRules[blockId]" :class="{ off: !evaluatedRules[blockId].visible }">
                  {{ evaluatedRules[blockId].visible ? 'SHOWN' : 'HIDDEN ON PRINT' }}
                </em>
              </span>

              <div class="erp-pfd-bactions">
                <button
                  type="button"
                  :disabled="canvasBlocks.indexOf(blockId) === 0"
                  aria-label="Move block up"
                  @click.stop="moveBlock(blockId, -1)"
                >
                  <ArrowUp :size="10" />
                </button>
                <button
                  type="button"
                  :disabled="canvasBlocks.indexOf(blockId) === canvasBlocks.length - 1"
                  aria-label="Move block down"
                  @click.stop="moveBlock(blockId, 1)"
                >
                  <ArrowDown :size="10" />
                </button>
                <button type="button" aria-label="Remove block" @click.stop="removeBlockById(blockId)">
                  <Trash2 :size="10" />
                </button>
              </div>
            </div>

            <!-- 1. Brand Header -->
            <div v-if="blockId === 'header'" class="pfb-header" :class="`style-${headerStyle}`">
              <div class="pfb-brand">
                <span class="pfb-logo">{{ (companyName || 'E')[0].toUpperCase() }}</span>
                <div>
                  <strong>{{ jTxt(companyName, 'company.name') }}</strong>
                  <small>{{ jTxt(`${companyMeta} · ${branch}`, 'company.tax_id') }}</small>
                </div>
              </div>
              <div class="pfb-docmeta">
                <span>{{ currentTx.shortType }}</span>
                <strong class="pfb-mono">{{ jTxt(currentTx.id, 'doc.name') }}</strong>
              </div>
            </div>

            <!-- 2. Party & Dynamic Field Tokens -->
            <div v-else-if="blockId === 'party'" class="pfb-party">
              <div>
                <span class="pfb-micro">{{ currentTx.partyLabel }}</span>
                <strong>{{ jTxt(currentTx.partyName, 'doc.party_name') }}</strong>
                <small>{{ jTxt(currentTx.partyAddr, 'doc.party_address') }}</small>
              </div>
              <div class="pfb-party-r">
                <span class="pfb-micro">{{ currentTx.dueLabel }}</span>
                <strong class="pfb-mono">{{ jTxt(currentTx.dueVal, 'doc.due_date') }}</strong>
                <div v-if="activeTokenPills.length" class="pfb-tokens">
                  <span v-for="tok in activeTokenPills" :key="tok.key">
                    {{ tok.label }}: <b>{{ tok.display }}</b>
                  </span>
                </div>
              </div>
            </div>

            <!-- 3. Line Items Table -->
            <div v-else-if="blockId === 'items'" class="pfb-items">
              <table :class="{ zebra: itemCols.zebra }">
                <thead>
                  <tr>
                    <th v-if="itemCols.sku">SKU</th>
                    <th>Description</th>
                    <th class="center">Qty</th>
                    <th class="num">Rate</th>
                    <th v-if="itemCols.discount" class="num">Disc</th>
                    <th class="num">Amount</th>
                    <th v-if="viewMode === 'design'" class="center"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(item, iIdx) in editableItems" :key="`${item.sku}-${iIdx}`">
                    <td v-if="itemCols.sku" class="pfb-mono">{{ jRow(iIdx, 'item_code', item.sku) }}</td>
                    <td>{{ jRow(iIdx, 'description', item.desc) }}</td>
                    <td class="center">
                      <span v-if="viewMode !== 'design'" class="pfb-mono">
                        {{ jRow(iIdx, 'qty', `${item.qty} ${item.unit}`) }}
                      </span>
                      <div v-else class="pfb-qty" @click.stop>
                        <button type="button" aria-label="Decrease quantity" @click="adjustQty(iIdx, -1)">-</button>
                        <span class="pfb-mono">{{ item.qty }}</span>
                        <button type="button" aria-label="Increase quantity" @click="adjustQty(iIdx, 1)">+</button>
                      </div>
                    </td>
                    <td class="num pfb-mono">{{ jMoney(item.rateUsd, `row_${iIdx + 1}.rate`) }}</td>
                    <td v-if="itemCols.discount" class="num pfb-mono">{{ item.discPct }}%</td>
                    <td class="num pfb-mono pfb-bold">
                      {{ jMoney(item.qty * item.rateUsd * (1 - item.discPct / 100), `row_${iIdx + 1}.amount`) }}
                    </td>
                    <td v-if="viewMode === 'design'" class="center" @click.stop>
                      <button
                        type="button"
                        class="pfb-row-del"
                        :disabled="editableItems.length <= 1"
                        aria-label="Remove line item"
                        @click="removeLineItem(iIdx)"
                      >
                        <X :size="10" />
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
              <button v-if="viewMode === 'design'" type="button" class="pfb-add-row" @click.stop="addLineItem">
                <Plus :size="11" aria-hidden="true" />
                <span>Add Line Item</span>
              </button>
            </div>

            <!-- 4. Tax Breakdown -->
            <div v-else-if="blockId === 'tax_breakdown'" class="pfb-totals">
              <div class="pfb-tot-r">
                <span>Gross Subtotal</span>
                <strong class="pfb-mono">{{ jMoney(taxProfile.grossUsd, 'doc.total') }}</strong>
              </div>
              <div v-if="taxProfile.discountUsd > 0" class="pfb-tot-r">
                <span>Line Discounts</span>
                <strong class="pfb-mono">-{{ jMoney(taxProfile.discountUsd, 'doc.discount_amount') }}</strong>
              </div>
              <div v-for="tax in taxProfile.taxLines" :key="tax.label" class="pfb-tot-r">
                <span>{{ tax.label }}</span>
                <strong class="pfb-mono">{{ jMoney(tax.amountUsd, 'doc.total_taxes_and_charges') }}</strong>
              </div>
              <div class="pfb-tot-grand">
                <span>{{ currentTx.docType === 'Employee Payslip' ? 'Net Pay' : 'Grand Total' }}</span>
                <strong class="pfb-mono">{{ jMoney(taxProfile.grandTotalUsd, 'doc.grand_total') }}</strong>
              </div>
            </div>

            <!-- 5. Bank Wire Details (Conditional) -->
            <div v-else-if="blockId === 'bank_details'" class="pfb-callout">
              <template v-if="viewMode === 'jinja'">
                <code class="pfb-code">{{ jCondWrap('bank_details', `${bankCopy.title}: ${bankCopy.account}`) }}</code>
              </template>
              <template v-else>
                <strong>{{ bankCopy.title }}</strong>
                <small>{{ bankCopy.account }} · {{ bankCopy.bank }}</small>
                <small class="pfb-sub">{{ bankCopy.reference }}</small>
              </template>
            </div>

            <!-- 6. Regional Tax Disclaimer (Conditional) -->
            <div v-else-if="blockId === 'tax_disclaimer'" class="pfb-callout is-warn">
              <template v-if="viewMode === 'jinja'">
                <code class="pfb-code">{{ jCondWrap('tax_disclaimer', disclaimerCopy) }}</code>
              </template>
              <template v-else>
                <strong>Statutory &amp; Tax Notice ({{ customerGroup }})</strong>
                <small>{{ disclaimerCopy }}</small>
              </template>
            </div>

            <!-- 7. Payment Terms (Conditional) -->
            <div v-else-if="blockId === 'terms'" class="pfb-terms">
              <template v-if="viewMode === 'jinja'">
                <code class="pfb-code">{{ jCondWrap('terms', termsCopy) }}</code>
              </template>
              <template v-else>
                <strong>Payment Terms:</strong> {{ termsCopy }}
              </template>
            </div>

            <!-- 8. QR Code -->
            <div v-else-if="blockId === 'qr'" class="pfb-qr" :class="`pos-${qrPos}`">
              <div class="pfb-qr-box">
                <QrCode :size="26" />
              </div>
              <div>
                <strong>Digital Verification &amp; Instant Pay</strong>
                <small class="pfb-mono">{{ jTxt(`${currentTx.id} · ${formatMoney(taxProfile.grandTotalUsd, currency)}`, 'doc.qr_payload') }}</small>
              </div>
            </div>

            <!-- 9. Authorized Signatures -->
            <div v-else-if="blockId === 'signatures'" class="pfb-sign" :class="`cols-${sigCols}`">
              <div>
                <span class="pfb-sign-line"></span>
                <small>Prepared By · Operations Desk</small>
              </div>
              <div v-if="sigCols === 2">
                <span class="pfb-sign-line"></span>
                <small>{{ jTxt(sigTitle, 'doc.approved_by_title') }} · {{ companyName }}</small>
              </div>
            </div>

            <!-- 10. Page Footer -->
            <div v-else-if="blockId === 'footer'" class="pfb-footer">
              <span>{{ companyName }} · {{ branch }}</span>
              <span class="pfb-mono">{{ layoutMode === 'multipage' ? 'Page 1 of 2' : 'Standardized Output' }}</span>
            </div>
          </div>
        </div>

        <!-- Page 2 Sheet (Only in Multi-Page Mode) -->
        <template v-if="layoutMode === 'multipage' && pageTwoBlocks.length">
          <div class="erp-pfd-page-break">
            <span>Page Break · Automatic Running Header Applied</span>
          </div>

          <div
            class="erp-pfd-sheet is-multipage"
            :style="{
              '--pf-brand': selectedSwatch.hex,
              '--pf-brand-tint': selectedSwatch.tint,
            }"
          >
            <div class="pfb-running-hdr">
              <strong>{{ companyName }}</strong>
              <span class="pfb-mono">{{ currentTx.id }} · Page 2 of 2</span>
            </div>

            <div
              v-for="blockId in pageTwoBlocks"
              :key="`p2-${blockId}`"
              :draggable="viewMode === 'design'"
              class="erp-pfd-block"
              :class="{
                'is-design': viewMode === 'design',
                'is-selected': viewMode === 'design' && selectedBlockId === blockId,
                'is-muted-cond':
                  viewMode === 'design' && evaluatedRules[blockId] && !evaluatedRules[blockId].visible,
              }"
              @click="viewMode === 'design' && selectBlock(blockId)"
              @dragstart="viewMode === 'design' && onCanvasDragStart($event, blockId)"
              @dragover="viewMode === 'design' && onBlockDragOver($event, canvasBlocks.indexOf(blockId))"
              @drop="viewMode === 'design' && onBlockDrop($event, blockId)"
              @dragend="onDragEnd"
            >
              <div v-if="viewMode === 'design'" class="erp-pfd-bchrome">
                <span class="erp-pfd-btag">
                  <GripVertical :size="10" aria-hidden="true" />
                  <span>{{ blockMeta(blockId).label }}</span>
                  <em v-if="evaluatedRules[blockId]" :class="{ off: !evaluatedRules[blockId].visible }">
                    {{ evaluatedRules[blockId].visible ? 'SHOWN' : 'HIDDEN ON PRINT' }}
                  </em>
                </span>
                <div class="erp-pfd-bactions">
                  <button type="button" aria-label="Move block up" @click.stop="moveBlock(blockId, -1)">
                    <ArrowUp :size="10" />
                  </button>
                  <button
                    type="button"
                    :disabled="canvasBlocks.indexOf(blockId) === canvasBlocks.length - 1"
                    aria-label="Move block down"
                    @click.stop="moveBlock(blockId, 1)"
                  >
                    <ArrowDown :size="10" />
                  </button>
                  <button type="button" aria-label="Remove block" @click.stop="removeBlockById(blockId)">
                    <Trash2 :size="10" />
                  </button>
                </div>
              </div>

              <div v-if="blockId === 'tax_breakdown'" class="pfb-totals">
                <div class="pfb-tot-r">
                  <span>Gross Subtotal</span>
                  <strong class="pfb-mono">{{ jMoney(taxProfile.grossUsd, 'doc.total') }}</strong>
                </div>
                <div v-if="taxProfile.discountUsd > 0" class="pfb-tot-r">
                  <span>Line Discounts</span>
                  <strong class="pfb-mono">-{{ jMoney(taxProfile.discountUsd, 'doc.discount_amount') }}</strong>
                </div>
                <div v-for="tax in taxProfile.taxLines" :key="tax.label" class="pfb-tot-r">
                  <span>{{ tax.label }}</span>
                  <strong class="pfb-mono">{{ jMoney(tax.amountUsd, 'doc.total_taxes_and_charges') }}</strong>
                </div>
                <div class="pfb-tot-grand">
                  <span>{{ currentTx.docType === 'Employee Payslip' ? 'Net Pay' : 'Grand Total' }}</span>
                  <strong class="pfb-mono">{{ jMoney(taxProfile.grandTotalUsd, 'doc.grand_total') }}</strong>
                </div>
              </div>

              <div v-else-if="blockId === 'bank_details'" class="pfb-callout">
                <template v-if="viewMode === 'jinja'">
                  <code class="pfb-code">{{ jCondWrap('bank_details', `${bankCopy.title}: ${bankCopy.account}`) }}</code>
                </template>
                <template v-else>
                  <strong>{{ bankCopy.title }}</strong>
                  <small>{{ bankCopy.account }} · {{ bankCopy.bank }}</small>
                  <small class="pfb-sub">{{ bankCopy.reference }}</small>
                </template>
              </div>

              <div v-else-if="blockId === 'tax_disclaimer'" class="pfb-callout is-warn">
                <template v-if="viewMode === 'jinja'">
                  <code class="pfb-code">{{ jCondWrap('tax_disclaimer', disclaimerCopy) }}</code>
                </template>
                <template v-else>
                  <strong>Statutory &amp; Tax Notice ({{ customerGroup }})</strong>
                  <small>{{ disclaimerCopy }}</small>
                </template>
              </div>

              <div v-else-if="blockId === 'terms'" class="pfb-terms">
                <template v-if="viewMode === 'jinja'">
                  <code class="pfb-code">{{ jCondWrap('terms', termsCopy) }}</code>
                </template>
                <template v-else>
                  <strong>Payment Terms:</strong> {{ termsCopy }}
                </template>
              </div>

              <div v-else-if="blockId === 'qr'" class="pfb-qr" :class="`pos-${qrPos}`">
                <div class="pfb-qr-box"><QrCode :size="26" /></div>
                <div>
                  <strong>Digital Verification &amp; Instant Pay</strong>
                  <small class="pfb-mono">{{ jTxt(`${currentTx.id} · ${formatMoney(taxProfile.grandTotalUsd, currency)}`, 'doc.qr_payload') }}</small>
                </div>
              </div>

              <div v-else-if="blockId === 'signatures'" class="pfb-sign" :class="`cols-${sigCols}`">
                <div><span class="pfb-sign-line"></span><small>Prepared By · Operations Desk</small></div>
                <div v-if="sigCols === 2"><span class="pfb-sign-line"></span><small>{{ sigTitle }} · {{ companyName }}</small></div>
              </div>

              <div v-else-if="blockId === 'footer'" class="pfb-footer">
                <span>{{ companyName }} · {{ branch }}</span>
                <span class="pfb-mono">Page 2 of 2</span>
              </div>
            </div>
          </div>
        </template>
      </div>

      <!-- Right Selected Block Inspector -->
      <aside class="erp-pfd-inspector-pane" :class="{ 'is-hidden-narrow': sidebarTab !== 'inspector' }">
        <div class="erp-pfd-pane-head">
          <strong>{{ selectedBlockId ? blockMeta(selectedBlockId).label : 'Inspector' }}</strong>
          <span class="erp-pfd-insp-tag">Properties</span>
        </div>

        <div v-if="!selectedBlockId" class="erp-pfd-insp-empty">
          Click any section on the document sheet to configure brand identity, columns, or conditional rules.
        </div>

        <!-- Inspector: Brand Header -->
        <div v-else-if="selectedBlockId === 'header'" class="erp-pfd-insp-body">
          <div class="erp-pfd-field">
            <label for="insp-comp">Company Name</label>
            <input id="insp-comp" v-model="companyName" type="text" />
          </div>
          <div class="erp-pfd-field">
            <label for="insp-meta">Tax Reg / City</label>
            <input id="insp-meta" v-model="companyMeta" type="text" />
          </div>
          <div class="erp-pfd-field">
            <span>Brand Accent</span>
            <div class="erp-pfd-swatches">
              <button
                v-for="sw in ACCENT_SWATCHES"
                :key="sw.name"
                type="button"
                class="erp-pfd-swatch"
                :class="{ active: selectedSwatch.name === sw.name }"
                @click="selectedSwatch = sw"
              >
                <i :style="{ background: sw.hex }"></i>
                <span>{{ sw.name }}</span>
              </button>
            </div>
          </div>
          <div class="erp-pfd-field">
            <span>Header Style</span>
            <div class="erp-pfd-mini-pills">
              <button
                v-for="st in ['accent', 'banner', 'minimal']"
                :key="st"
                type="button"
                class="erp-pfd-mini-pill"
                :class="{ active: headerStyle === st }"
                @click="headerStyle = st"
              >
                {{ st }}
              </button>
            </div>
          </div>
        </div>

        <!-- Inspector: Line Items -->
        <div v-else-if="selectedBlockId === 'items'" class="erp-pfd-insp-body">
          <div class="erp-pfd-field">
            <span>Visible Columns</span>
            <div class="erp-pfd-checks">
              <label><input v-model="itemCols.sku" type="checkbox" /> Show SKU Code</label>
              <label><input v-model="itemCols.discount" type="checkbox" /> Show Discount %</label>
              <label><input v-model="itemCols.zebra" type="checkbox" /> Zebra Striping</label>
            </div>
          </div>
          <button type="button" class="erp-pfd-btn-outline" @click="addLineItem">
            <Plus :size="12" aria-hidden="true" />
            <span>Add Sample Line Item</span>
          </button>
        </div>

        <!-- Inspector: Conditional Rules (Bank / Disclaimer / Terms) -->
        <div v-else-if="rules[selectedBlockId]" class="erp-pfd-insp-body">
          <div class="erp-pfd-field">
            <label for="insp-rule-mode">Visibility Condition</label>
            <select
              id="insp-rule-mode"
              v-model="rules[selectedBlockId].mode"
              @change="ruleModeChanged(selectedBlockId)"
            >
              <option value="always">Always Show</option>
              <option value="currency_not">Currency is NOT</option>
              <option value="currency_is">Currency equals</option>
              <option value="branch_is">Branch equals</option>
              <option value="group_is">Customer Group equals</option>
              <option value="total_gte">Base Total &gt;= (USD)</option>
            </select>
          </div>

          <div
            v-if="rules[selectedBlockId].mode === 'currency_is' || rules[selectedBlockId].mode === 'currency_not'"
            class="erp-pfd-field"
          >
            <label for="insp-val-curr">Currency</label>
            <select id="insp-val-curr" v-model="rules[selectedBlockId].value">
              <option v-for="c in Object.keys(CURRENCIES)" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>

          <div v-else-if="rules[selectedBlockId].mode === 'branch_is'" class="erp-pfd-field">
            <label for="insp-val-br">Branch</label>
            <select id="insp-val-br" v-model="rules[selectedBlockId].value">
              <option v-for="b in BRANCHES" :key="b" :value="b">{{ b }}</option>
            </select>
          </div>

          <div v-else-if="rules[selectedBlockId].mode === 'group_is'" class="erp-pfd-field">
            <label for="insp-val-grp">Customer Group</label>
            <select id="insp-val-grp" v-model="rules[selectedBlockId].value">
              <option v-for="g in CUSTOMER_GROUPS" :key="g" :value="g">{{ g }}</option>
            </select>
          </div>

          <div v-else-if="rules[selectedBlockId].mode === 'total_gte'" class="erp-pfd-field">
            <label for="insp-val-tot">Threshold ($ USD)</label>
            <input id="insp-val-tot" v-model="rules[selectedBlockId].value" type="number" step="500" />
          </div>

          <div class="erp-pfd-rule-eval" :class="{ visible: evaluatedRules[selectedBlockId].visible }">
            <strong>{{ evaluatedRules[selectedBlockId].visible ? 'Condition Met — Prints ✓' : 'Condition False — Hidden' }}</strong>
            <small>{{ evaluatedRules[selectedBlockId].reason }}</small>
          </div>
        </div>

        <!-- Inspector: Signatures -->
        <div v-else-if="selectedBlockId === 'signatures'" class="erp-pfd-insp-body">
          <div class="erp-pfd-field">
            <span>Signature Columns</span>
            <div class="erp-pfd-mini-pills">
              <button type="button" class="erp-pfd-mini-pill" :class="{ active: sigCols === 1 }" @click="sigCols = 1">
                1 Column
              </button>
              <button type="button" class="erp-pfd-mini-pill" :class="{ active: sigCols === 2 }" @click="sigCols = 2">
                2 Columns
              </button>
            </div>
          </div>
          <div class="erp-pfd-field">
            <label for="insp-sig-title">Approver Title</label>
            <input id="insp-sig-title" v-model="sigTitle" type="text" />
          </div>
        </div>

        <!-- Inspector: QR -->
        <div v-else-if="selectedBlockId === 'qr'" class="erp-pfd-insp-body">
          <div class="erp-pfd-field">
            <span>QR Alignment</span>
            <div class="erp-pfd-mini-pills">
              <button type="button" class="erp-pfd-mini-pill" :class="{ active: qrPos === 'left' }" @click="qrPos = 'left'">
                Left
              </button>
              <button type="button" class="erp-pfd-mini-pill" :class="{ active: qrPos === 'right' }" @click="qrPos = 'right'">
                Right
              </button>
            </div>
          </div>
        </div>

        <!-- Inspector: Dynamic Field Tokens (Party / Tax / Footer) -->
        <div v-else class="erp-pfd-insp-body">
          <div class="erp-pfd-field">
            <span>Dynamic Header Fields</span>
            <div class="erp-pfd-mini-pills">
              <button
                v-for="tok in DYNAMIC_TOKEN_DEFS"
                :key="tok.key"
                type="button"
                class="erp-pfd-mini-pill"
                :class="{ active: activeTokens.includes(tok.key) }"
                @click="toggleToken(tok.key)"
              >
                {{ tok.label }}
              </button>
            </div>
          </div>
          <p class="erp-pfd-hint">Switch Branch or Currency in the Live Context bar above to watch tax schedules recalculate automatically.</p>
        </div>
      </aside>
    </div>

    <!-- Modal: Email Dispatch with PDF Attachment -->
    <div v-if="activeModal === 'email'" class="erp-pfd-modal-bg" @click.self="activeModal = ''">
      <div class="erp-pfd-modal" role="dialog" aria-modal="true" aria-label="Email PDF Dispatch">
        <header>
          <strong>Dispatch Standardized PDF via Email</strong>
          <button type="button" aria-label="Close modal" @click="activeModal = ''"><X :size="14" /></button>
        </header>
        <div class="erp-pfd-modal-body">
          <div class="erp-pfd-field">
            <label for="eml-to">Recipient</label>
            <input id="eml-to" v-model="emailTo" type="email" />
          </div>
          <div class="erp-pfd-field">
            <label for="eml-sub">Subject</label>
            <input id="eml-sub" v-model="emailSubject" type="text" />
          </div>
          <div class="erp-pfd-field">
            <label for="eml-msg">Body</label>
            <textarea id="eml-msg" v-model="emailBody" rows="3"></textarea>
          </div>
          <div class="erp-pfd-pdf-chip">
            <FileCheck2 :size="14" />
            <span>{{ currentTx.id }}_{{ layoutMode.toUpperCase() }}.pdf · Standardized Print Format</span>
          </div>
          <div v-if="emailSentToast" class="erp-pfd-sent-box" role="status">
            <Check :size="13" />
            <span>{{ emailSentToast }}</span>
          </div>
        </div>
        <footer>
          <button type="button" class="erp-pfd-btn-outline" @click="activeModal = ''">Close</button>
          <button type="button" class="erp-pfd-btn-primary" @click="sendEmailDispatch">
            <Send :size="12" aria-hidden="true" />
            <span>Dispatch Email + PDF</span>
          </button>
        </footer>
      </div>
    </div>

    <!-- Modal: Batch Print Queue -->
    <div v-if="activeModal === 'batch'" class="erp-pfd-modal-bg" @click.self="activeModal = ''">
      <div class="erp-pfd-modal" role="dialog" aria-modal="true" aria-label="Batch Print Queue">
        <header>
          <strong>Batch Print / PDF Queue (Multi-Record)</strong>
          <button type="button" aria-label="Close modal" @click="activeModal = ''"><X :size="14" /></button>
        </header>
        <div class="erp-pfd-modal-body">
          <p class="erp-pfd-hint">
            Each invoice in the batch evaluates conditional rules (Bank Wire, Tax Disclaimer, Terms) using its own Branch, Currency, and Customer Group.
          </p>
          <div class="erp-pfd-batch-list">
            <label v-for="inv in batchPreviewItems" :key="inv.id" class="erp-pfd-batch-row">
              <input
                type="checkbox"
                :checked="batchSelectedIds.includes(inv.id)"
                @change="toggleBatchId(inv.id)"
              />
              <div class="erp-pfd-batch-info">
                <strong>{{ inv.id }} · {{ inv.partyName }}</strong>
                <small>{{ inv.branch }} · {{ inv.currency }} · {{ inv.customerGroup }}</small>
                <div class="erp-pfd-batch-conds">
                  <span v-for="c in inv.activeConds" :key="c">{{ c }}</span>
                </div>
              </div>
              <span class="pfb-mono">{{ inv.formattedTotal }}</span>
            </label>
          </div>
        </div>
        <footer>
          <button type="button" class="erp-pfd-btn-outline" @click="activeModal = ''">Cancel</button>
          <button
            type="button"
            class="erp-pfd-btn-primary"
            :disabled="!batchSelectedIds.length"
            @click="triggerBatchPrint"
          >
            <Printer :size="12" aria-hidden="true" />
            <span>Generate Batch Print / PDF ({{ batchSelectedIds.length }})</span>
          </button>
        </footer>
      </div>
    </div>
  </div>
</template>

<style scoped>
.erp-pfd-root {
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 10px;
  container-type: inline-size;
}

.erp-pfd-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}

/* Row 1 & Row 2 Toolbars */
.erp-pfd-topbar,
.erp-pfd-context {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
}

.erp-pfd-top-left,
.erp-pfd-top-right,
.erp-pfd-output-btns {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.erp-pfd-tx-select,
.erp-pfd-ctx-select {
  padding: 5px 8px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: 0.73rem;
  font-weight: 600;
}

.erp-pfd-seg {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
}

.erp-pfd-seg-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--erp-text-soft);
  font-size: 0.7rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-pfd-seg-btn.active {
  background: var(--erp-accent);
  color: var(--erp-on-accent);
}

.erp-pfd-btn-primary,
.erp-pfd-btn-outline {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: var(--erp-radius-sm);
  font-size: 0.71rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-pfd-btn-primary {
  border: 0;
  background: var(--erp-accent);
  color: var(--erp-on-accent);
}

.erp-pfd-btn-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.erp-pfd-btn-outline {
  border: 1px solid var(--erp-border-2);
  background: var(--erp-surface);
  color: var(--erp-text);
}

.erp-pfd-btn-outline:hover {
  border-color: var(--erp-accent-2);
  color: var(--erp-accent-2);
}

.erp-pfd-context {
  justify-content: flex-start;
  padding: 7px 10px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-pfd-ctx-title {
  color: var(--erp-accent-2);
  font-family: var(--erp-font-mono);
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.erp-pfd-ctx-group {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.erp-pfd-ctx-group label {
  color: var(--erp-text-faint);
  font-size: 0.69rem;
  font-weight: 600;
}

.erp-pfd-mini-pills {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
}

.erp-pfd-mini-pill {
  padding: 3px 7px;
  border: 1px solid var(--erp-border);
  border-radius: 4px;
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: 0.68rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-pfd-mini-pill.active {
  border-color: var(--erp-tag-border);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-pfd-toast {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-left: auto;
  color: var(--erp-success);
  font-size: 0.71rem;
  font-weight: 600;
}

/* Main Designer Grid */
.erp-pfd-workspace {
  display: grid;
  grid-template-columns: 236px minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  gap: 10px;
  align-items: start;
}

.erp-pfd-mobile-tabs {
  grid-column: 1;
  grid-row: 1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  overflow: hidden;
}

.erp-pfd-mtab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 7px 6px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--erp-text-soft);
  font-size: 0.71rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-pfd-mtab.active {
  border-bottom-color: var(--erp-accent);
  color: var(--erp-accent-2);
}

.erp-pfd-palette-pane,
.erp-pfd-inspector-pane {
  grid-column: 1;
  grid-row: 2;
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 10px;
  padding: 10px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-pfd-palette-pane.is-hidden-narrow,
.erp-pfd-inspector-pane.is-hidden-narrow {
  display: none;
}

.erp-pfd-canvas {
  grid-column: 2;
  grid-row: 1 / span 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 14px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background-color: var(--erp-surface-2);
  background-image: radial-gradient(color-mix(in srgb, var(--erp-text-faint) 22%, transparent) 1px, transparent 1px);
  background-size: 14px 14px;
}

@container (min-width: 960px) {
  .erp-pfd-workspace {
    grid-template-columns: 205px minmax(0, 1fr) 252px;
    grid-template-rows: auto;
  }

  .erp-pfd-mobile-tabs {
    display: none;
  }

  .erp-pfd-palette-pane {
    grid-column: 1;
    grid-row: 1;
  }

  .erp-pfd-canvas {
    grid-column: 2;
    grid-row: 1;
  }

  .erp-pfd-inspector-pane {
    grid-column: 3;
    grid-row: 1;
  }

  .erp-pfd-palette-pane.is-hidden-narrow,
  .erp-pfd-inspector-pane.is-hidden-narrow {
    display: flex;
  }
}

@container (max-width: 680px) {
  .erp-pfd-workspace {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto auto;
  }

  .erp-pfd-mobile-tabs {
    grid-column: 1;
    grid-row: 1;
  }

  .erp-pfd-palette-pane,
  .erp-pfd-inspector-pane {
    grid-column: 1;
    grid-row: 2;
  }

  .erp-pfd-canvas {
    grid-column: 1;
    grid-row: 3;
  }
}

.erp-pfd-pane-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--erp-border);
}

.erp-pfd-pane-head strong {
  color: var(--erp-text);
  font-size: 0.74rem;
}

.erp-pfd-link-btn {
  border: 0;
  background: transparent;
  color: var(--erp-accent-2);
  font-size: 0.69rem;
  font-weight: 600;
  cursor: pointer;
}

.erp-pfd-insp-tag {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.62rem;
  text-transform: uppercase;
}

.erp-pfd-palette-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
}

.erp-pfd-pal-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: 0.7rem;
  font-weight: 600;
  text-align: left;
  cursor: grab;
}

.erp-pfd-pal-item.on {
  border-color: var(--erp-tag-border);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-pfd-pal-item.selected {
  box-shadow: inset 2px 0 0 var(--erp-accent);
}

.erp-pfd-grip {
  flex: none;
  opacity: 0.55;
}

.erp-pfd-pal-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.erp-pfd-cond-dot {
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--erp-warning-bg);
  color: var(--erp-warning);
  font-family: var(--erp-font-mono);
  font-size: 0.56rem;
  font-weight: 700;
}

.erp-pfd-pal-act {
  display: grid;
  place-items: center;
  cursor: pointer;
}

/* Inspector Fields */
.erp-pfd-insp-empty {
  color: var(--erp-text-faint);
  font-size: 0.72rem;
  line-height: 1.45;
}

.erp-pfd-insp-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.erp-pfd-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.erp-pfd-field label,
.erp-pfd-field > span {
  color: var(--erp-text-soft);
  font-size: 0.69rem;
  font-weight: 600;
}

.erp-pfd-field input,
.erp-pfd-field select,
.erp-pfd-field textarea {
  padding: 5px 8px;
  border: 1px solid var(--erp-border);
  border-radius: 4px;
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-size: 0.72rem;
}

.erp-pfd-checks {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 5px;
}

.erp-pfd-checks label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
  cursor: pointer;
}

.erp-pfd-swatches {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
}

.erp-pfd-swatch {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 7px;
  border: 1px solid var(--erp-border);
  border-radius: 4px;
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: 0.68rem;
  cursor: pointer;
}

.erp-pfd-swatch.active {
  border-color: var(--erp-accent-2);
  color: var(--erp-text);
}

.erp-pfd-swatch i {
  width: 11px;
  height: 11px;
  border-radius: 2px;
}

.erp-pfd-rule-eval {
  padding: 7px 9px;
  border-radius: 4px;
  background: var(--erp-warning-bg);
  color: var(--erp-warning);
  font-size: 0.69rem;
}

.erp-pfd-rule-eval.visible {
  background: var(--erp-success-bg);
  color: var(--erp-success);
}

.erp-pfd-rule-eval strong,
.erp-pfd-rule-eval small {
  display: block;
}

.erp-pfd-hint {
  margin: 0;
  color: var(--erp-text-faint);
  font-size: 0.69rem;
  line-height: 1.4;
}

/* Paper Sheet & Blocks */
.erp-pfd-empty-sheet {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 40px 16px;
  text-align: center;
  color: var(--erp-text-faint);
  font-size: 0.78rem;
}

.erp-pfd-sheet {
  --pf-ink: #111827;
  --pf-muted: #4b5563;
  --pf-line: #e5e7eb;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px 18px;
  border: 1px solid #d1d5db;
  border-top: 4px solid var(--pf-brand, #003d06);
  border-radius: 5px;
  background: #ffffff;
  color: var(--pf-ink);
  box-shadow: 0 10px 26px rgba(12, 18, 22, 0.14);
}

.erp-pfd-sheet.is-thermal {
  max-width: 300px;
  padding: 12px;
  border-bottom: 3px dashed #9ca3af;
  font-size: 0.71rem;
}

.erp-pfd-page-break {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 4px 0;
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.erp-pfd-block {
  position: relative;
  padding: 6px 8px;
  border: 1px dashed transparent;
  border-radius: 4px;
}

.erp-pfd-block.is-design {
  cursor: grab;
}

.erp-pfd-block.is-design:hover {
  border-color: rgba(0, 122, 77, 0.35);
}

.erp-pfd-block.is-selected {
  border-color: var(--pf-brand, #003d06);
  background: rgba(0, 122, 77, 0.03);
}

.erp-pfd-block.is-muted-cond {
  opacity: 0.52;
  border-color: #d97706;
  background: #fffbeb;
}

.erp-pfd-block.is-drop-before {
  box-shadow: inset 0 2px 0 var(--pf-brand, #003d06);
}

.erp-pfd-block.is-drop-after {
  box-shadow: inset 0 -2px 0 var(--pf-brand, #003d06);
}

.erp-pfd-bchrome {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 4px;
  opacity: 0;
  transition: opacity 0.12s ease;
}

.erp-pfd-block.is-design:hover .erp-pfd-bchrome,
.erp-pfd-block.is-selected .erp-pfd-bchrome {
  opacity: 1;
}

.erp-pfd-btag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 6px;
  border-radius: 3px;
  background: var(--pf-brand-tint, rgba(0, 61, 6, 0.08));
  color: var(--pf-brand, #003d06);
  font-family: var(--erp-font-mono);
  font-size: 0.58rem;
  font-weight: 700;
}

.erp-pfd-btag em {
  font-style: normal;
  padding: 0 4px;
  border-radius: 2px;
  background: #ecfdf5;
  color: #047857;
}

.erp-pfd-btag em.off {
  background: #fef2f2;
  color: #b91c1c;
}

.erp-pfd-bactions {
  display: inline-flex;
  gap: 2px;
}

.erp-pfd-bactions button {
  display: grid;
  width: 19px;
  height: 19px;
  place-items: center;
  padding: 0;
  border: 1px solid #d1d5db;
  border-radius: 3px;
  background: #ffffff;
  color: #374151;
  cursor: pointer;
}

.erp-pfd-bactions button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

/* Printed Paper Elements */
.pfb-mono {
  font-family: var(--erp-font-mono);
  font-variant-numeric: tabular-nums;
}

.pfb-bold {
  font-weight: 700;
}

.pfb-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--pf-line);
}

.pfb-header.style-banner {
  padding: 10px 12px;
  border-radius: 4px;
  background: var(--pf-brand, #003d06);
  color: #ffffff;
}

.pfb-header.style-banner small,
.pfb-header.style-banner .pfb-docmeta span,
.pfb-header.style-banner strong {
  color: #ffffff !important;
}

.pfb-header.style-minimal .pfb-logo {
  display: none;
}

.pfb-brand {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 9px;
}

.pfb-brand > div,
.pfb-docmeta,
.pfb-party > div,
.pfb-qr > div {
  min-width: 0;
  overflow-wrap: anywhere;
}

.pfb-logo {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border-radius: 4px;
  background: var(--pf-brand, #003d06);
  color: #ffffff;
  font-weight: 800;
  font-size: 0.85rem;
}

.pfb-brand strong,
.pfb-brand small {
  display: block;
}

.pfb-brand strong {
  font-size: 0.82rem;
}

.pfb-brand small {
  font-size: 0.65rem;
  color: var(--pf-muted);
}

.pfb-docmeta {
  text-align: right;
}

.pfb-docmeta span {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 3px;
  background: var(--pf-brand-tint);
  color: var(--pf-brand, #003d06);
  font-family: var(--erp-font-mono);
  font-size: 0.58rem;
  font-weight: 700;
}

.pfb-docmeta strong {
  display: block;
  font-size: 0.74rem;
  margin-top: 2px;
}

.pfb-party {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.72rem;
}

.pfb-party strong,
.pfb-party small {
  display: block;
}

.pfb-party small {
  color: var(--pf-muted);
  font-size: 0.66rem;
}

.pfb-micro {
  display: block;
  color: var(--pf-muted);
  font-size: 0.58rem;
  font-weight: 700;
  text-transform: uppercase;
}

.pfb-party-r {
  text-align: right;
}

.pfb-tokens {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px;
  margin-top: 4px;
}

.pfb-tokens span {
  padding: 1px 5px;
  border: 1px solid var(--pf-line);
  border-radius: 3px;
  background: #f9fafb;
  color: var(--pf-muted);
  font-family: var(--erp-font-mono);
  font-size: 0.6rem;
}

.pfb-tokens b {
  color: var(--pf-ink);
}

.pfb-items {
  max-width: 100%;
  overflow-x: auto;
  overscroll-behavior-x: contain;
}

.pfb-items table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.71rem;
}

.pfb-items th,
.pfb-items td {
  padding: 5px 7px;
  border-bottom: 1px solid var(--pf-line);
  text-align: left;
}

.pfb-items th {
  background: var(--pf-brand-tint);
  color: var(--pf-brand, #003d06);
  font-size: 0.62rem;
  font-weight: 700;
  text-transform: uppercase;
}

.pfb-items table.zebra tbody tr:nth-child(even) {
  background: #f9fafb;
}

.pfb-items .center {
  text-align: center;
}

.pfb-items .num {
  text-align: right;
}

.pfb-qty {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 4px;
  border: 1px solid #d1d5db;
  border-radius: 3px;
  background: #ffffff;
}

.pfb-qty button {
  width: 15px;
  height: 15px;
  padding: 0;
  border: 0;
  background: #f3f4f6;
  color: var(--pf-ink);
  font-weight: 700;
  cursor: pointer;
}

.pfb-row-del {
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border: 0;
  background: transparent;
  color: #9ca3af;
  cursor: pointer;
}

.pfb-row-del:hover:not(:disabled) {
  color: #b91c1c;
}

.pfb-add-row {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 5px;
  padding: 3px 7px;
  border: 1px dashed #9ca3af;
  border-radius: 3px;
  background: transparent;
  color: var(--pf-muted);
  font-size: 0.64rem;
  font-weight: 600;
  cursor: pointer;
}

.pfb-totals {
  margin-left: auto;
  width: min(250px, 100%);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 3px;
  font-size: 0.71rem;
}

.pfb-tot-r,
.pfb-tot-grand {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.pfb-tot-r {
  color: var(--pf-muted);
}

.pfb-tot-grand {
  margin-top: 3px;
  padding-top: 4px;
  border-top: 2px solid var(--pf-brand, #003d06);
  color: var(--pf-brand, #003d06);
  font-size: 0.8rem;
  font-weight: 700;
}

.pfb-callout {
  padding: 7px 9px;
  border-left: 3px solid var(--pf-brand, #003d06);
  background: var(--pf-brand-tint);
  font-size: 0.69rem;
}

.pfb-callout.is-warn {
  border-left-color: #b45309;
  background: #fffbeb;
}

.pfb-callout strong,
.pfb-callout small {
  display: block;
}

.pfb-callout small {
  color: var(--pf-ink);
  line-height: 1.4;
}

.pfb-sub {
  color: var(--pf-muted) !important;
  font-size: 0.64rem;
}

.pfb-code {
  display: block;
  max-width: 100%;
  overflow-x: auto;
  overflow-wrap: anywhere;
  padding: 5px 7px;
  border-radius: 3px;
  background: #f3f4f6;
  color: #1f2937;
  font-family: var(--erp-font-mono);
  font-size: 0.64rem;
}

.pfb-terms {
  color: var(--pf-muted);
  font-size: 0.67rem;
  line-height: 1.4;
}

.pfb-qr {
  display: flex;
  align-items: center;
  gap: 10px;
}

.pfb-qr.pos-right {
  flex-direction: row-reverse;
  justify-content: flex-end;
}

.pfb-qr-box {
  display: grid;
  place-items: center;
  padding: 4px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  color: var(--pf-ink);
}

.pfb-qr strong,
.pfb-qr small {
  display: block;
}

.pfb-qr strong {
  font-size: 0.7rem;
}

.pfb-qr small {
  color: var(--pf-muted);
  font-size: 0.63rem;
}

.pfb-sign {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  padding-top: 12px;
}

.pfb-sign.cols-1 {
  grid-template-columns: minmax(0, 220px);
}

.pfb-sign-line {
  display: block;
  height: 1px;
  margin-bottom: 4px;
  background: #9ca3af;
}

.pfb-sign small {
  color: var(--pf-muted);
  font-size: 0.63rem;
}

.pfb-footer,
.pfb-running-hdr {
  display: flex;
  justify-content: space-between;
  color: var(--pf-muted);
  font-size: 0.63rem;
}

.pfb-footer {
  padding-top: 6px;
  border-top: 1px solid var(--pf-line);
}

.pfb-running-hdr {
  padding-bottom: 6px;
  margin-bottom: 6px;
  border-bottom: 1px solid var(--pf-line);
}

/* Studio Modals */
.erp-pfd-modal-bg {
  position: fixed;
  inset: 0;
  z-index: 1300;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(7, 11, 9, 0.68);
  backdrop-filter: blur(4px);
}

.erp-pfd-modal {
  width: min(480px, 100%);
  overflow: hidden;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  box-shadow: var(--erp-shadow-md);
}

.erp-pfd-modal header,
.erp-pfd-modal footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--erp-border);
}

.erp-pfd-modal footer {
  border-bottom: 0;
  border-top: 1px solid var(--erp-border);
  justify-content: flex-end;
}

.erp-pfd-modal header strong {
  color: var(--erp-text);
  font-size: 0.79rem;
}

.erp-pfd-modal header button {
  display: grid;
  place-items: center;
  padding: 3px;
  border: 0;
  background: transparent;
  color: var(--erp-text-faint);
  cursor: pointer;
}

.erp-pfd-modal-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  max-height: 360px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.erp-pfd-pdf-chip,
.erp-pfd-sent-box {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px 10px;
  border-radius: 4px;
  font-size: 0.72rem;
  font-weight: 600;
}

.erp-pfd-pdf-chip {
  border: 1px solid var(--erp-tag-border);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
}

.erp-pfd-sent-box {
  background: var(--erp-success-bg);
  color: var(--erp-success);
}

.erp-pfd-batch-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 7px;
}

.erp-pfd-batch-row {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 8px 10px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  cursor: pointer;
}

.erp-pfd-batch-info {
  flex: 1;
  min-width: 0;
}

.erp-pfd-batch-info strong,
.erp-pfd-batch-info small {
  display: block;
}

.erp-pfd-batch-info strong {
  color: var(--erp-text);
  font-size: 0.75rem;
}

.erp-pfd-batch-info small {
  color: var(--erp-text-faint);
  font-size: 0.67rem;
}

.erp-pfd-batch-conds {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}

.erp-pfd-batch-conds span {
  padding: 1px 5px;
  border-radius: 3px;
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-size: 0.61rem;
  font-weight: 600;
}
</style>
