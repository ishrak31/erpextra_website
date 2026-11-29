<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { call, getDemoModules, post } from '@/api/frappe'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})
const v = computed(() => props.values || {})

const MODULE_SECTIONS = ['Core Module', 'Operational', 'Industry']

const loadingModules = ref(true)
const loadError = ref('')
const allModules = ref([])
const selectedModuleNames = ref([])
const activeCategory = ref('All')
const defaultCurrency = ref('USD')
const currencySymbolMap = ref({})
const ratesCache = ref({})
const ratesFailed = ref(false)

const currencySelect = ref('')
const currencyOptions = ref([])

const selectedCount = ref('0')
const deployTime = ref('0 days')
const modulePrice = ref('0')
const implCost = ref('0')
const totalPrice = ref('0')

const inlineWarning = ref('')
const modalOpen = ref(false)
const modalSuccess = ref(false)
const modalError = ref('')
const userEmail = ref('')
const submitDemoBusy = ref(false)

const summary = ref({
  count: 0,
  duration: '0 days',
  modulePrice: '0',
  implCost: '0',
  total: '0',
  currency: 'USD',
})

function formatDuration(totalDays) {
  const weeks = Math.floor(totalDays / 7)
  const days = totalDays % 7
  const parts = []
  if (weeks > 0) parts.push(`${weeks} week${weeks > 1 ? 's' : ''}`)
  if (days > 0) parts.push(`${days} day${days > 1 ? 's' : ''}`)
  return parts.length ? parts.join(' ') : '0 days'
}

function convertAmount(amount, fromCurrency, toCurrency) {
  if (!fromCurrency || !toCurrency) return amount
  const from = fromCurrency.toUpperCase()
  const to = toCurrency.toUpperCase()
  if (from === to) return amount
  const rates = ratesCache.value.USD
  if (!rates) {
    ratesFailed.value = true
    return amount
  }
  const fromRate = rates[from]
  const toRate = rates[to]
  if (!fromRate || !toRate) {
    ratesFailed.value = true
    return amount
  }
  return (amount / fromRate) * toRate
}

async function prefetchRatesUSD() {
  if (ratesCache.value.USD) return
  try {
    const cached = localStorage.getItem('erp_rates')
    if (cached) {
      const parsed = JSON.parse(cached)
      const age = Date.now() - parsed.ts
      if (age < 24 * 60 * 60 * 1000 && parsed.rates) {
        ratesCache.value = { USD: { ...parsed.rates, USD: 1 } }
        return
      }
    }
  } catch {
    /* ignore */
  }
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD')
    const data = await res.json()
    if (data?.rates) {
      ratesCache.value = { USD: { ...data.rates, USD: 1 } }
      try {
        localStorage.setItem('erp_rates', JSON.stringify({ ts: Date.now(), rates: data.rates }))
      } catch {
        /* ignore */
      }
    }
  } catch {
    ratesCache.value = { USD: null }
  }
}

const groupedSections = computed(() => {
  const categories = activeCategory.value === 'All' ? MODULE_SECTIONS : [activeCategory.value]
  return categories
    .map((sec) => ({
      title: sec,
      modules: allModules.value.filter((m) => m.module_type === sec),
    }))
    .filter((group) => group.modules.length > 0)
})

function isSelected(name) {
  return selectedModuleNames.value.includes(name)
}

function toggleModule(name) {
  inlineWarning.value = ''
  const idx = selectedModuleNames.value.indexOf(name)
  if (idx >= 0) selectedModuleNames.value.splice(idx, 1)
  else selectedModuleNames.value.push(name)
  renderChips()
}

function renderChips() {
  ratesFailed.value = false
  const selectedDocs = allModules.value.filter((m) => selectedModuleNames.value.includes(m.module_name))
  let totalDays = 0
  const rawModPrices = {}
  const rawImplCosts = {}

  for (const mod of selectedDocs) {
    totalDays += parseInt(mod.implementation_duration, 10) || 0
    const curr = (mod.pricing_currency || defaultCurrency.value).toUpperCase()
    rawModPrices[curr] = (rawModPrices[curr] || 0) + (parseFloat(mod.module_price) || 0)
    rawImplCosts[curr] = (rawImplCosts[curr] || 0) + (parseFloat(mod.implementation_cost) || 0)
  }

  const durationStr = formatDuration(totalDays)
  selectedCount.value = String(selectedModuleNames.value.length)
  deployTime.value = durationStr

  const displayCurrency = (currencySelect.value || defaultCurrency.value).toUpperCase()
  const displaySymbol = currencySymbolMap.value[displayCurrency] || displayCurrency

  const sumConverted = (rawMap) => {
    let total = 0
    Object.keys(rawMap).forEach((from) => {
      total += convertAmount(rawMap[from], from, displayCurrency)
    })
    return total
  }

  const fmtAmt = (num) => {
    if (num === 0) return '0'
    return `${displaySymbol} ${num.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
  }

  const totalModPrice = sumConverted(rawModPrices)
  const totalImplCost = sumConverted(rawImplCosts)
  const totalOverall = totalModPrice + totalImplCost

  modulePrice.value = fmtAmt(totalModPrice)
  implCost.value = fmtAmt(totalImplCost)
  totalPrice.value = fmtAmt(totalOverall)

  summary.value = {
    count: selectedModuleNames.value.length,
    duration: durationStr,
    modulePrice: modulePrice.value,
    implCost: implCost.value,
    total: totalPrice.value,
    currency: currencySelect.value || defaultCurrency.value,
  }
}

const selectedChips = computed(() =>
  allModules.value.filter((m) => selectedModuleNames.value.includes(m.module_name))
)

function openModal() {
  if (!selectedModuleNames.value.length) {
    inlineWarning.value = 'Select at least one module to configure a tailored demo.'
    return
  }
  inlineWarning.value = ''
  modalError.value = ''
  modalOpen.value = true
  modalSuccess.value = false
}

function closeModal() {
  modalOpen.value = false
  modalError.value = ''
}

function onWindowKeydown(event) {
  if (event.key === 'Escape' && modalOpen.value) {
    closeModal()
  }
}

async function submitDemo() {
  const email = userEmail.value.trim()
  if (!email || !email.includes('@')) {
    modalError.value = 'Please enter a valid work email address.'
    return
  }
  modalError.value = ''
  submitDemoBusy.value = true
  try {
    await post(
      'erpextra_website.erpextra_website.doctype.tailored_demo.tailored_demo.create_tailored_demo',
      {
        email,
        items: selectedModuleNames.value.join(', '),
        total_items: summary.value.count,
        estimated_week: summary.value.duration,
        estimated_module_price: summary.value.modulePrice,
        estimated_implementation_cost: summary.value.implCost,
        currency: summary.value.currency,
        total: summary.value.total,
      }
    )
    modalSuccess.value = true
  } catch {
    modalError.value = 'Submission failed. Please try again in a moment.'
    submitDemoBusy.value = false
  }
}

function backToBuilder() {
  modalOpen.value = false
  modalSuccess.value = false
  modalError.value = ''
  submitDemoBusy.value = false
  userEmail.value = ''
}

onMounted(async () => {
  window.addEventListener('keydown', onWindowKeydown)
  try {
    const list = await getDemoModules()
    allModules.value = Array.isArray(list) ? list : []
    const firstWithCurrency = allModules.value.find((m) => m.pricing_currency)
    if (firstWithCurrency) defaultCurrency.value = firstWithCurrency.pricing_currency

    selectedModuleNames.value = allModules.value
      .filter((m) => m.module_type === 'Core Module')
      .map((m) => m.module_name)

    renderChips()
  } catch {
    loadError.value = 'Failed to load modules.'
  } finally {
    loadingModules.value = false
  }

  try {
    const currencies = (await call('erpextra_website.erpextra_website.api.get_enabled_currencies')) || []
    const map = {}
    currencies.forEach((c) => {
      map[c.name] = c.symbol || c.name
    })
    currencySymbolMap.value = map
    currencyOptions.value = currencies

    let selected = defaultCurrency.value
    if (!currencies.some((c) => c.name === selected) && currencies.length) {
      selected = currencies[0].name
      defaultCurrency.value = selected
    }
    currencySelect.value = selected
    await prefetchRatesUSD()
    renderChips()
  } catch {
    currencyOptions.value = [{ name: defaultCurrency.value, symbol: defaultCurrency.value }]
    currencySelect.value = defaultCurrency.value
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onWindowKeydown)
})
</script>

<template>
  <section class="erp-bld-section" data-no-motion>
    <div class="erp-bld-container">
      <div v-if="v.section_tag || v.section_title || v.section_desc" class="erp-bld-header">
        <div>
          <span v-if="v.section_tag" class="erp-bld-tag">// {{ v.section_tag.toUpperCase() }}</span>
          <h2 v-if="v.section_title">{{ v.section_title }}</h2>
        </div>
        <p v-if="v.section_desc">{{ v.section_desc }}</p>
      </div>

      <div class="erp-bld-wrap">
        <div class="erp-bld-sidebar" id="erpSidebarContainer">
          <div class="erp-bld-filter-bar" role="tablist" aria-label="Filter module types">
            <button
              v-for="cat in ['All', ...MODULE_SECTIONS]"
              :key="cat"
              type="button"
              role="tab"
              :aria-selected="activeCategory === cat"
              class="erp-bld-filter-btn"
              :class="{ 'is-active': activeCategory === cat }"
              @click="activeCategory = cat"
            >
              {{ cat }}
            </button>
          </div>

          <div v-if="loadingModules" class="erp-bld-status">Loading modules...</div>
          <div v-else-if="loadError" class="erp-bld-status erp-bld-status--error">{{ loadError }}</div>
          <div v-else-if="!groupedSections.length" class="erp-bld-status">No modules found.</div>

          <div v-else class="erp-bld-groups">
            <div v-for="group in groupedSections" :key="group.title" class="erp-bld-group">
              <h4>{{ group.title }}</h4>
              <div class="erp-bld-mod-grid">
                <button
                  v-for="mod in group.modules"
                  :key="mod.module_name"
                  type="button"
                  class="erp-bm-item"
                  :class="{ selected: isSelected(mod.module_name) }"
                  :aria-pressed="isSelected(mod.module_name)"
                  @click="toggleModule(mod.module_name)"
                >
                  <span class="erp-bm-name">{{ mod.module_name }}</span>
                  <span class="erp-bm-meta">
                    <span v-if="mod.implementation_duration" class="erp-bm-days">{{ mod.implementation_duration }}d</span>
                    <span class="erp-bm-check" aria-hidden="true"></span>
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="erp-bld-preview">
          <div class="erp-bld-preview-head">
            <span>BUILD MANIFEST</span>
            <strong>Selected Components</strong>
          </div>

          <div v-if="ratesFailed" class="erp-rate-warning">
            Live exchange rates unavailable — prices shown may reflect base currency rates.
          </div>

          <div class="erp-sm-chips" id="erpSelectedModules">
            <span v-if="!selectedChips.length" class="erp-sm-empty">No modules selected yet.</span>
            <button
              v-for="mod in selectedChips"
              :key="mod.module_name"
              type="button"
              class="erp-sm-chip"
              :aria-label="`Remove ${mod.module_name}`"
              @click="toggleModule(mod.module_name)"
            >
              <span>{{ mod.module_name }}</span>
              <span class="erp-sm-remove" aria-hidden="true">×</span>
            </button>
          </div>

          <div class="erp-bs-summary">
            <div class="erp-bs-row">
              <span class="erp-bs-label">Total Modules</span>
              <span class="erp-bs-value" id="erpSelectedCount">{{ selectedCount }}</span>
            </div>
            <div class="erp-bs-row">
              <span class="erp-bs-label">Est. Timeline</span>
              <span class="erp-bs-value" id="erpDeployTime">{{ deployTime }}</span>
            </div>
            <div class="erp-bs-row erp-bs-row--investment">
              <label for="erpCurrencySelect" class="erp-bs-label">Display Currency</label>
              <select
                id="erpCurrencySelect"
                v-model="currencySelect"
                class="erp-currency-select"
                title="Select display currency"
                @change="renderChips"
              >
                <option v-for="c in currencyOptions" :key="c.name" :value="c.name">
                  {{ c.symbol ? `${c.name} (${c.symbol})` : c.name }}
                </option>
              </select>
            </div>
            <div class="erp-bs-row">
              <span class="erp-bs-label">Est. Module Price</span>
              <span class="erp-bs-value" id="erpModulePrice">{{ modulePrice }}</span>
            </div>
            <div class="erp-bs-row">
              <span class="erp-bs-label">Est. Implementation Cost</span>
              <span class="erp-bs-value" id="erpImplCost">{{ implCost }}</span>
            </div>
            <div class="erp-bs-row erp-bs-row--total">
              <span class="erp-bs-label">Total Overall</span>
              <span id="erpTotalPrice" class="erp-bs-value">{{ totalPrice }}</span>
            </div>
          </div>

          <p v-if="inlineWarning" class="erp-bld-warning" role="alert">{{ inlineWarning }}</p>

          <button type="button" class="erp-bp-btn" id="erpRequestDemo" @click="openModal">
            <span>Get a Tailored Demo</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  </section>

  <div class="erp-modal-overlay" id="erpModalOverlay" :class="{ active: modalOpen }" @click.self="closeModal">
    <div class="erp-modal" role="dialog" aria-modal="true" aria-labelledby="erpBuildModalTitle">
      <button id="erpModalClose" type="button" class="erp-modal-close" aria-label="Close configuration dialog" @click="closeModal">
        ×
      </button>

      <div v-show="!modalSuccess" id="erpModalContent">
        <span class="erp-modal-kicker">// CONFIGURATION SUMMARY</span>
        <h3 id="erpBuildModalTitle">Your Custom ERP Stack</h3>

        <div id="erpModalList" class="erp-modal-chips">
          <span v-for="name in selectedModuleNames" :key="name" class="erp-modal-chip">{{ name }}</span>
        </div>

        <div class="erp-modal-totals">
          <div>
            <span>Modules</span>
            <strong id="erpModalCount">{{ summary.count }}</strong>
          </div>
          <div>
            <span>Timeline</span>
            <strong id="erpModalTime">{{ summary.duration }}</strong>
          </div>
          <div>
            <span>Module Price</span>
            <strong id="erpModalModulePrice">{{ summary.modulePrice }}</strong>
          </div>
          <div>
            <span>Implementation Cost</span>
            <strong id="erpModalImplCost">{{ summary.implCost }}</strong>
          </div>
          <div class="erp-modal-totals-final">
            <span>Total Overall</span>
            <strong id="erpModalPrice">{{ summary.total }}</strong>
          </div>
        </div>

        <label class="sr-only" for="erpUserEmail">Work Email Address</label>
        <input
          id="erpUserEmail"
          v-model="userEmail"
          type="email"
          class="erp-modal-input"
          placeholder="Work Email Address"
        />
        <p v-if="modalError" class="erp-bld-warning" role="alert">{{ modalError }}</p>

        <button id="erpSubmitDemo" type="button" class="erp-bp-btn" :disabled="submitDemoBusy" @click="submitDemo">
          {{ submitDemoBusy ? 'Submitting...' : 'Submit Configuration →' }}
        </button>
      </div>

      <div v-show="modalSuccess" id="erpSuccessContent" class="erp-modal-success">
        <span class="erp-modal-success-mark" aria-hidden="true">✓</span>
        <h3>Request Received</h3>
        <p>Our implementation specialists will review your tailored selection and reach out shortly.</p>
        <button type="button" class="erp-bp-btn" @click="backToBuilder">Back to Builder</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.erp-bld-section {
  background: var(--erp-bg-alt) !important;
  padding: clamp(68px, 8vw, 112px) 0 !important;
}

.erp-bld-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: 0 clamp(20px, 3.5vw, 48px);
}

.erp-bld-header {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: 20px 48px;
  align-items: end;
  margin-bottom: clamp(28px, 4vw, 44px);
  text-align: left !important;
}

.erp-bld-tag {
  display: block;
  margin-bottom: 10px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.14em;
}

.erp-bld-header h2 {
  margin: 0 !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(1.9rem, 3.4vw, 2.9rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.04em !important;
}

.erp-bld-header p {
  margin: 0 !important;
  color: var(--erp-text-soft) !important;
  font-size: 0.95rem;
  line-height: 1.65;
}

.erp-bld-wrap {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(320px, 0.75fr);
  gap: clamp(20px, 3vw, 34px);
  align-items: start;
}

.erp-bld-sidebar {
  min-width: 0;
  padding: clamp(18px, 2.4vw, 28px);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
}

.erp-bld-filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-bottom: 18px;
  margin-bottom: 18px;
  border-bottom: 1px solid var(--erp-border);
}

.erp-bld-filter-btn {
  padding: 6px 12px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  cursor: pointer;
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  transition: border-color 0.18s ease, color 0.18s ease, background 0.18s ease;
}

.erp-bld-filter-btn.is-active {
  border-color: var(--erp-accent);
  background: var(--erp-accent);
  color: var(--erp-on-accent);
}

.erp-bld-status {
  padding: 24px 0;
  color: var(--erp-text-soft);
  font-size: 0.9rem;
}

.erp-bld-status--error {
  color: var(--erp-error);
}

.erp-bld-groups {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 24px;
}

.erp-bld-group h4 {
  margin: 0 0 12px;
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.erp-bld-mod-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.erp-bm-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 11px 14px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  cursor: pointer;
  text-align: left;
  transition: border-color 0.18s ease, background 0.18s ease, color 0.18s ease;
}

.erp-bm-item:hover {
  border-color: var(--erp-border-2);
  color: var(--erp-text);
}

.erp-bm-item.selected {
  border-color: var(--erp-accent);
  background: var(--erp-tag-bg);
  color: var(--erp-text);
}

.erp-bm-name {
  min-width: 0;
  font-size: 0.85rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.erp-bm-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: none;
}

.erp-bm-days {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.68rem;
}

.erp-bm-check {
  width: 16px;
  height: 16px;
  border: 1px solid var(--erp-border-2);
  border-radius: 3px;
  position: relative;
}

.erp-bm-item.selected .erp-bm-check {
  border-color: var(--erp-accent);
  background: var(--erp-accent);
}

.erp-bm-item.selected .erp-bm-check::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 5px;
  width: 4px;
  height: 8px;
  border: solid var(--erp-on-accent);
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}

.erp-bld-preview {
  position: sticky;
  top: calc(var(--erp-nav-height, 60px) + var(--space-6));
  min-width: 0;
  padding: clamp(20px, 2.4vw, 28px);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
}

.erp-bld-preview-head span {
  display: block;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.erp-bld-preview-head strong {
  display: block;
  margin-top: 4px;
  font-family: var(--erp-font-display);
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--erp-text);
}

.erp-rate-warning {
  margin-top: 12px;
  padding: 8px 10px;
  border: 1px solid var(--erp-warning);
  border-radius: var(--erp-radius-sm);
  color: var(--erp-warning);
  font-size: 0.74rem;
}

.erp-sm-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 16px 0;
  padding: 12px;
  min-height: 54px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
}

.erp-sm-empty {
  color: var(--erp-text-faint);
  font-size: 0.8rem;
}

.erp-sm-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  cursor: pointer;
  font-size: 0.74rem;
  font-weight: 600;
}

.erp-sm-chip:hover {
  border-color: var(--erp-accent);
}

.erp-sm-remove {
  color: var(--erp-accent);
  font-weight: 700;
}

.erp-bs-summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  margin-bottom: 18px;
}

.erp-bs-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--erp-border);
}

.erp-bs-label {
  color: var(--erp-text-soft);
  font-size: 0.84rem;
}

.erp-bs-value {
  color: var(--erp-text);
  font-family: var(--erp-font-mono);
  font-size: 0.86rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.erp-bs-row--total {
  border-bottom: 0;
  padding-top: 4px;
}

.erp-bs-row--total .erp-bs-label {
  color: var(--erp-text);
  font-weight: 700;
}

.erp-bs-row--total .erp-bs-value {
  color: var(--erp-accent);
  font-size: 1.05rem;
  font-weight: 700;
}

.erp-currency-select {
  padding: 5px 10px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-family: var(--erp-font-mono);
  font-size: 0.76rem;
}

.erp-bld-warning {
  margin: 0 0 12px;
  color: var(--erp-error);
  font-size: 0.8rem;
  font-weight: 600;
}

.erp-bp-btn {
  display: inline-flex;
  width: 100%;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 13px 18px;
  border: 1px solid var(--erp-accent) !important;
  border-radius: var(--erp-radius-md);
  background: var(--erp-accent) !important;
  color: var(--erp-on-accent) !important;
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 700;
  box-shadow: none !important;
  transition: background 0.2s ease, transform 0.2s ease;
}

.erp-bp-btn::after {
  display: none !important;
}

.erp-bp-btn:hover:not(:disabled) {
  background: var(--erp-accent-hover) !important;
  transform: translateY(-1px);
}

.erp-bp-btn:disabled {
  opacity: 0.55;
  cursor: default;
}

.erp-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 250;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(5, 6, 5, 0.82);
  backdrop-filter: blur(8px);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.22s ease;
}

.erp-modal-overlay.active {
  opacity: 1;
  pointer-events: auto;
}

.erp-modal {
  position: relative;
  width: min(500px, 100%);
  max-height: calc(100dvh - 40px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 28px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
  color: var(--erp-text);
  box-shadow: var(--erp-shadow-2);
}

.erp-modal-close {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 32px;
  height: 32px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  cursor: pointer;
  font-size: 1.1rem;
}

.erp-modal-kicker {
  display: block;
  margin-bottom: 6px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.erp-modal h3 {
  margin: 0 0 16px;
  font-family: var(--erp-font-display);
  font-size: 1.45rem;
}

.erp-modal-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 18px;
}

.erp-modal-chip {
  padding: 4px 9px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-tag-bg);
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.7rem;
  font-weight: 600;
}

.erp-modal-totals {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
  padding: 16px;
  margin-bottom: 18px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
}

.erp-modal-totals > div {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
}

.erp-modal-totals span {
  color: var(--erp-text-soft);
}

.erp-modal-totals strong {
  font-family: var(--erp-font-mono);
}

.erp-modal-totals-final {
  padding-top: 8px;
  border-top: 1px solid var(--erp-border);
}

.erp-modal-totals-final strong {
  color: var(--erp-accent);
}

.erp-modal-input {
  width: 100%;
  box-sizing: border-box;
  padding: 12px 14px;
  margin-bottom: 12px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-size: 0.9rem;
}

.erp-modal-input:focus {
  outline: none;
  border-color: var(--erp-accent);
}

.erp-modal-success {
  text-align: center;
  padding: 12px 0;
}

.erp-modal-success-mark {
  display: inline-grid;
  width: 48px;
  height: 48px;
  place-items: center;
  margin-bottom: 14px;
  border: 1px solid var(--erp-accent);
  border-radius: 50%;
  background: var(--erp-tag-bg);
  color: var(--erp-accent);
  font-size: 1.4rem;
}

.erp-modal-success p {
  margin: 0 0 20px;
  color: var(--erp-text-soft);
  font-size: 0.9rem;
}

@media (max-width: 960px) {
  .erp-bld-header,
  .erp-bld-wrap {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-bld-preview {
    position: static;
  }
}

@media (max-width: 600px) {
  .erp-bld-mod-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
