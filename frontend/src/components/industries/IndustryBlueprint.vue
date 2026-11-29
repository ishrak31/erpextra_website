<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, Check, CheckCircle2, RotateCcw, RotateCw } from 'lucide-vue-next'
import { getCurrencyRates, post } from '@/api/frappe'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'
import {
  useDemoModules,
  useIndustryCatalog,
  useIndustryMatrix,
} from '@/composables/useIndustryCatalog'
import {
  convertCurrencyAmount,
  COUNTRY_DIAL_CODES,
  formatCurrencyAmount,
  getModuleCategoryMeta,
  groupModulesByCategory,
  MODULE_CATEGORIES,
  normalizeWhatsappInput,
} from '@/utils/industrySearch'

const props = defineProps({
  initialIndustrySlug: { type: String, default: '' },
  initialHighlightModule: { type: String, default: '' },
  lockedIndustry: { type: Boolean, default: false },
})

const { groups, allIndustries, ensureCatalog } = useIndustryCatalog()
const { matrix, ensureMatrix } = useIndustryMatrix()
const { demoModules, ensureDemoModules } = useDemoModules()

const loading = ref(true)
const loadError = ref('')
const selectedSlug = ref(props.initialIndustrySlug || '')
const companySize = ref('26-100')
const selectedPriorities = ref([])
const selectedModules = ref([])
const activeModuleCat = ref('all')
const selectedCurrency = ref('USD')
const currencyOptions = ref([
  { name: 'USD', symbol: '$' },
  { name: 'BDT', symbol: '৳' },
])
const fxRates = ref({ USD: 1, BDT: 122 })
const fxSource = ref('')
const email = ref('')
const contactStepOpen = ref(false)
const companyName = ref('')
const fullName = ref('')
const countryCode = ref('+880')
const customCountryCode = ref('+')
const whatsappNumber = ref('')
const companyInputRef = ref(null)
const submitError = ref('')
const submitting = ref(false)
const receipt = ref(null)

const COMPANY_SIZES = [
  { id: '1-25', label: '1–25 users', note: 'Single entity · standard rollout' },
  { id: '26-100', label: '26–100 users', note: 'Multi-department · role approvals' },
  { id: '101-500', label: '101–500 users', note: 'Multi-branch · phased training' },
  { id: '500+', label: '500+ users', note: 'Group / multi-company consolidation' },
]

const PRIORITIES = [
  {
    id: 'multi-warehouse',
    label: 'Multi-Warehouse & Batch Stock',
    suggests: ['Inventory Management', 'Supply Chain'],
  },
  {
    id: 'production-costing',
    label: 'Production & Margin Costing',
    suggests: ['Manufacturing', 'Purchase Management'],
  },
  {
    id: 'payroll-attendance',
    label: 'Attendance & Payroll',
    suggests: ['HR & Payroll'],
  },
  {
    id: 'pos-field',
    label: 'Retail POS / Field Orders',
    suggests: ['POS & Retail', 'Sales & CRM'],
  },
  {
    id: 'projects-assets',
    label: 'Projects & Equipment Tracking',
    suggests: ['Project Management', 'Asset Management'],
  },
]

const RELEVANCE_ORDER = { Core: 0, Recommended: 1, Optional: 2 }

const flagshipIndustries = computed(() =>
  allIndustries.value.filter((i) => i.coverage === 'Flagship')
)

const activeIndustry = computed(() =>
  allIndustries.value.find((i) => i.slug === selectedSlug.value) || null
)

const activeMatrixRow = computed(() =>
  matrix.value.rows.find((r) => r.slug === selectedSlug.value) || null
)

const enrichedModules = computed(() => {
  const cells = activeMatrixRow.value?.cells || {}
  return [...demoModules.value]
    .map((m) => ({
      ...m,
      categoryLabel: getModuleCategoryMeta(m.module_type).label,
      relevance: cells[m.name] || cells[m.module_name] || '',
    }))
    .sort((a, b) => {
      const ra = a.relevance ? RELEVANCE_ORDER[a.relevance] : 99
      const rb = b.relevance ? RELEVANCE_ORDER[b.relevance] : 99
      if (ra !== rb) return ra - rb
      return (a.module_name || a.name).localeCompare(b.module_name || b.name)
    })
})

const categorizedModules = computed(() =>
  groupModulesByCategory(enrichedModules.value, { includeEmpty: true }).map((group) => ({
    ...group,
    selectedCount: group.modules.filter((m) => selectedModules.value.includes(m.name)).length,
  }))
)

const visibleModuleCategories = computed(() => {
  if (activeModuleCat.value === 'all') {
    return categorizedModules.value.filter((g) => g.modules.length > 0)
  }
  return categorizedModules.value.filter((g) => g.key === activeModuleCat.value)
})

const selectedModuleDocs = computed(() =>
  demoModules.value.filter((m) => selectedModules.value.includes(m.name))
)

const baseCurrency = computed(
  () => selectedModuleDocs.value[0]?.pricing_currency || demoModules.value[0]?.pricing_currency || 'USD'
)

const displayCurrency = computed(() =>
  String(selectedCurrency.value || baseCurrency.value || 'USD').toUpperCase()
)

const currencySymbol = computed(() => {
  const match = currencyOptions.value.find((c) => c.name === displayCurrency.value)
  if (match?.symbol) return match.symbol
  if (displayCurrency.value === 'BDT') return '৳'
  if (displayCurrency.value === 'USD') return '$'
  return displayCurrency.value
})

const fxHintLabel = computed(() => {
  if (displayCurrency.value === baseCurrency.value) return ''
  const convertedOne = convertCurrencyAmount(
    1,
    baseCurrency.value,
    displayCurrency.value,
    fxRates.value
  )
  const tag = fxSource.value === 'live' ? 'Live FX' : 'Indicative FX'
  return `1 ${baseCurrency.value} ≈ ${convertedOne.toLocaleString(undefined, {
    maximumFractionDigits: 2,
  })} ${displayCurrency.value} · ${tag}`
})

const totals = computed(() => {
  let modPrice = 0
  let implCost = 0
  let days = 0
  for (const mod of selectedModuleDocs.value) {
    const fromCurr = (mod.pricing_currency || baseCurrency.value).toUpperCase()
    modPrice += convertCurrencyAmount(
      Number(mod.module_price) || 0,
      fromCurr,
      displayCurrency.value,
      fxRates.value
    )
    implCost += convertCurrencyAmount(
      Number(mod.implementation_cost) || 0,
      fromCurr,
      displayCurrency.value,
      fxRates.value
    )
    days += parseInt(mod.implementation_duration, 10) || 0
  }
  return {
    count: selectedModuleDocs.value.length,
    modPrice,
    implCost,
    grandTotal: modPrice + implCost,
    days,
    durationLabel: formatDuration(days),
  }
})

const rolloutPhases = computed(() =>
  groupModulesByCategory(selectedModuleDocs.value).map((cat) => {
    const days = cat.modules.reduce(
      (sum, m) => sum + (parseInt(m.implementation_duration, 10) || 0),
      0
    )
    return {
      key: cat.key,
      label: cat.phaseLabel,
      modules: cat.modules,
      days,
      durationLabel: formatDuration(days),
    }
  })
)

function formatDuration(totalDays) {
  if (!totalDays || totalDays <= 0) return '0 days'
  const weeks = Math.floor(totalDays / 7)
  const days = totalDays % 7
  const parts = []
  if (weeks > 0) parts.push(`${weeks} week${weeks > 1 ? 's' : ''}`)
  if (days > 0) parts.push(`${days} day${days > 1 ? 's' : ''}`)
  return parts.join(' ')
}

function formatMoney(amount, fromCurrency = null) {
  const val = fromCurrency
    ? convertCurrencyAmount(amount, fromCurrency, displayCurrency.value, fxRates.value)
    : amount
  return formatCurrencyAmount(val, currencySymbol.value, displayCurrency.value)
}

function applyIndustryDefaults(slug, extraModule = '') {
  const row = matrix.value.rows.find((r) => r.slug === slug)
  const validSet = new Set(demoModules.value.map((m) => m.name))
  const next = []

  if (row?.cells) {
    for (const [modName, rel] of Object.entries(row.cells)) {
      if ((rel === 'Core' || rel === 'Recommended') && validSet.has(modName)) {
        next.push(modName)
      }
    }
  }

  if (!next.length) {
    for (const m of demoModules.value) {
      if (m.module_type === 'Core Module') next.push(m.name)
    }
  }

  if (extraModule && validSet.has(extraModule) && !next.includes(extraModule)) {
    next.push(extraModule)
  }

  selectedModules.value = next
  selectedPriorities.value = []
  contactStepOpen.value = false
  receipt.value = null
  submitError.value = ''
}

function selectIndustry(slug, extraModule = '') {
  selectedSlug.value = slug
  applyIndustryDefaults(slug, extraModule)
}

function togglePriority(priority) {
  const idx = selectedPriorities.value.indexOf(priority.id)
  if (idx >= 0) {
    selectedPriorities.value.splice(idx, 1)
    return
  }
  selectedPriorities.value.push(priority.id)
  const validSet = new Set(demoModules.value.map((m) => m.name))
  for (const modName of priority.suggests) {
    if (validSet.has(modName) && !selectedModules.value.includes(modName)) {
      selectedModules.value.push(modName)
    }
  }
}

function toggleModule(modName) {
  submitError.value = ''
  const idx = selectedModules.value.indexOf(modName)
  if (idx >= 0) {
    selectedModules.value.splice(idx, 1)
  } else {
    selectedModules.value.push(modName)
  }
}

function relevanceTone(rel) {
  if (rel === 'Core') return 'brand'
  if (rel === 'Recommended') return 'success'
  return 'neutral'
}

async function proceedFromEmail() {
  submitError.value = ''
  const cleanEmail = email.value.trim()

  if (!selectedModules.value.length) {
    submitError.value = 'Select at least one module for your blueprint.'
    return
  }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    submitError.value = 'Enter a valid work email address.'
    return
  }

  contactStepOpen.value = true
  await nextTick()
  companyInputRef.value?.focus()
}

function backToEmailStep() {
  submitError.value = ''
  contactStepOpen.value = false
}

async function submitBlueprint() {
  if (!contactStepOpen.value) {
    await proceedFromEmail()
    return
  }

  submitError.value = ''
  const cleanEmail = email.value.trim()
  const cleanCompany = companyName.value.trim()
  const cleanName = fullName.value.trim()
  const dialCode = countryCode.value === 'other' ? customCountryCode.value.trim() : countryCode.value

  if (!selectedModules.value.length) {
    submitError.value = 'Select at least one module for your blueprint.'
    return
  }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    submitError.value = 'Enter a valid work email address.'
    contactStepOpen.value = false
    return
  }
  if (!cleanCompany) {
    submitError.value = 'Enter your company name.'
    return
  }
  if (!cleanName) {
    submitError.value = 'Enter your name.'
    return
  }

  const phoneCheck = normalizeWhatsappInput(dialCode, whatsappNumber.value)
  if (!phoneCheck.ok) {
    submitError.value = phoneCheck.error
    return
  }

  submitting.value = true
  try {
    const focusLabels = PRIORITIES.filter((p) => selectedPriorities.value.includes(p.id)).map(
      (p) => p.label
    )
    const res = await post(
      'erpextra_website.erpextra_website.doctype.tailored_demo.tailored_demo.create_tailored_demo',
      {
        email: cleanEmail,
        full_name: cleanName,
        company_name: cleanCompany,
        country_code: phoneCheck.countryCode,
        whatsapp_number: phoneCheck.localNumber,
        items: selectedModules.value,
        industry: selectedSlug.value,
        company_size: companySize.value,
        focus_areas: focusLabels.join(', '),
        currency: displayCurrency.value,
      }
    )
    receipt.value = res
    contactStepOpen.value = false
  } catch (err) {
    submitError.value = err?.message || 'Could not submit your blueprint request. Please try again.'
  } finally {
    submitting.value = false
  }
}

function resetReceipt() {
  receipt.value = null
  contactStepOpen.value = false
  email.value = ''
  companyName.value = ''
  fullName.value = ''
  whatsappNumber.value = ''
  submitError.value = ''
}

async function loadAll() {
  loading.value = true
  loadError.value = ''
  try {
    const [, , , fxData] = await Promise.all([
      ensureCatalog(),
      ensureMatrix(),
      ensureDemoModules(),
      getCurrencyRates().catch(() => null),
    ])

    if (fxData?.currencies?.length) {
      currencyOptions.value = fxData.currencies
    }
    if (fxData?.rates && typeof fxData.rates === 'object') {
      fxRates.value = fxData.rates
    }
    fxSource.value = fxData?.source || ''

    const preferred = baseCurrency.value || 'USD'
    if (currencyOptions.value.some((c) => c.name === preferred)) {
      selectedCurrency.value = preferred
    } else if (currencyOptions.value.length) {
      selectedCurrency.value = currencyOptions.value[0].name
    }

    const targetSlug =
      props.initialIndustrySlug ||
      selectedSlug.value ||
      flagshipIndustries.value[0]?.slug ||
      allIndustries.value[0]?.slug ||
      ''
    if (targetSlug) {
      selectIndustry(targetSlug, props.initialHighlightModule)
    }
  } catch (err) {
    loadError.value = err?.message || 'Could not load blueprint configurator.'
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.initialIndustrySlug, props.initialHighlightModule],
  ([nextSlug, nextMod]) => {
    if (!loading.value && nextSlug) {
      selectIndustry(nextSlug, nextMod || '')
    }
  }
)

onMounted(loadAll)

defineExpose({ selectIndustry })
</script>

<template>
  <div class="erp-bp">
    <UiSkeleton v-if="loading" variant="cards" />

    <UiEmptyState
      v-else-if="loadError"
      tone="error"
      title="Could not load the Blueprint Builder"
      :description="loadError"
    >
      <template #actions>
        <UiButton variant="primary" @click="loadAll">
          <RotateCw :size="15" aria-hidden="true" />
          <span>Try again</span>
        </UiButton>
      </template>
    </UiEmptyState>

    <div v-else class="erp-bp-layout">
      <!-- Left Column: Interactive Steps -->
      <div class="erp-bp-steps">
        <!-- Step 1: Industry & Scale -->
        <div class="erp-bp-block">
          <div class="erp-bp-step-head">
            <span class="erp-bp-step-num erp-mono">01</span>
            <div>
              <h3>Sector, scale & priorities</h3>
              <p>Modules auto-configure from your industry blueprint. Adjust freely below.</p>
            </div>
          </div>

          <div v-if="!lockedIndustry" class="erp-bp-field">
            <label for="erpBpIndustrySelect" class="erp-bp-label">Target industry</label>
            <select
              id="erpBpIndustrySelect"
              :value="selectedSlug"
              class="erp-bp-select"
              @change="selectIndustry($event.target.value)"
            >
              <optgroup v-for="group in groups" :key="group.slug" :label="group.title">
                <option v-for="ind in group.industries" :key="ind.slug" :value="ind.slug">
                  {{ ind.title }}{{ ind.coverage === 'Flagship' ? ' (Flagship)' : '' }}
                </option>
              </optgroup>
            </select>

            <div v-if="flagshipIndustries.length" class="erp-bp-quick">
              <span class="erp-bp-quick-label">Flagship presets:</span>
              <button
                v-for="ind in flagshipIndustries"
                :key="ind.slug"
                type="button"
                class="erp-bp-pill"
                :class="{ 'is-active': selectedSlug === ind.slug }"
                @click="selectIndustry(ind.slug)"
              >
                {{ ind.title }}
              </button>
            </div>
          </div>

          <div class="erp-bp-field">
            <span class="erp-bp-label">Organization size</span>
            <div class="erp-bp-sizes" role="radiogroup" aria-label="Organization size">
              <button
                v-for="sz in COMPANY_SIZES"
                :key="sz.id"
                type="button"
                role="radio"
                :aria-checked="companySize === sz.id ? 'true' : 'false'"
                class="erp-bp-size-btn"
                :class="{ 'is-active': companySize === sz.id }"
                @click="companySize = sz.id"
              >
                <strong>{{ sz.label }}</strong>
                <span>{{ sz.note }}</span>
              </button>
            </div>
          </div>

          <div class="erp-bp-field">
            <span class="erp-bp-label">Operational focus areas (optional — adds matching modules)</span>
            <div class="erp-bp-priorities">
              <button
                v-for="priority in PRIORITIES"
                :key="priority.id"
                type="button"
                class="erp-bp-pill"
                :class="{ 'is-active': selectedPriorities.includes(priority.id) }"
                :aria-pressed="selectedPriorities.includes(priority.id) ? 'true' : 'false'"
                @click="togglePriority(priority)"
              >
                <Check v-if="selectedPriorities.includes(priority.id)" :size="13" aria-hidden="true" />
                <span>{{ priority.label }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Step 2: Module Stack (Core Modules / Ad-Hoc / Industries) -->
        <div class="erp-bp-block">
          <div class="erp-bp-step-head erp-bp-step-head--between">
            <div class="erp-bp-step-title-wrap">
              <span class="erp-bp-step-num erp-mono">02</span>
              <div>
                <h3>Tailor your module stack</h3>
                <p>
                  Pre-selected for <strong>{{ activeIndustry?.title || 'your sector' }}</strong>,
                  organized into Core Modules, Ad-Hoc, and Industries.
                </p>
              </div>
            </div>

            <button
              v-if="selectedSlug"
              type="button"
              class="erp-bp-reset-btn"
              @click="applyIndustryDefaults(selectedSlug)"
            >
              <RotateCcw :size="13" aria-hidden="true" />
              <span>Industry defaults</span>
            </button>
          </div>

          <!-- Category Filter Tabs -->
          <div class="erp-bp-cat-tabs" role="tablist" aria-label="Filter blueprint modules by category">
            <button
              type="button"
              role="tab"
              :aria-selected="activeModuleCat === 'all' ? 'true' : 'false'"
              class="erp-bp-cat-tab"
              :class="{ 'is-active': activeModuleCat === 'all' }"
              @click="activeModuleCat = 'all'"
            >
              <span>All</span>
              <span class="erp-mono">{{ totals.count }}/{{ enrichedModules.length }}</span>
            </button>
            <button
              v-for="cat in categorizedModules"
              :key="cat.key"
              type="button"
              role="tab"
              :aria-selected="activeModuleCat === cat.key ? 'true' : 'false'"
              class="erp-bp-cat-tab"
              :class="{ 'is-active': activeModuleCat === cat.key }"
              @click="activeModuleCat = cat.key"
            >
              <span>{{ cat.label }}</span>
              <span class="erp-mono">{{ cat.selectedCount }}/{{ cat.modules.length }}</span>
            </button>
          </div>

          <!-- Grouped Category Sections -->
          <div class="erp-bp-cat-groups">
            <section
              v-for="group in visibleModuleCategories"
              :key="group.key"
              class="erp-bp-cat-section"
            >
              <header class="erp-bp-cat-head">
                <div>
                  <h4 class="erp-bp-cat-title">{{ group.label }}</h4>
                  <p class="erp-bp-cat-desc">{{ group.description }}</p>
                </div>
                <span class="erp-bp-cat-count erp-mono">
                  {{ group.selectedCount }} of {{ group.modules.length }} selected
                </span>
              </header>

              <div class="erp-bp-mod-grid">
                <button
                  v-for="mod in group.modules"
                  :key="mod.name"
                  type="button"
                  class="erp-bp-mod-card"
                  :class="{ 'is-selected': selectedModules.includes(mod.name) }"
                  :aria-pressed="selectedModules.includes(mod.name) ? 'true' : 'false'"
                  @click="toggleModule(mod.name)"
                >
                  <div class="erp-bp-mod-top">
                    <span class="erp-bp-check" aria-hidden="true">
                      <Check v-if="selectedModules.includes(mod.name)" :size="13" />
                    </span>
                    <UiBadge v-if="mod.relevance" :tone="relevanceTone(mod.relevance)">
                      {{ mod.relevance }}
                    </UiBadge>
                    <span v-else class="erp-bp-mod-type">{{ mod.categoryLabel }}</span>
                  </div>

                  <strong class="erp-bp-mod-name">{{ mod.module_name }}</strong>

                  <div class="erp-bp-mod-meta erp-mono">
                    <span>{{ formatMoney(mod.module_price, mod.pricing_currency || baseCurrency) }}</span>
                    <span>~{{ mod.implementation_duration || 0 }}d</span>
                  </div>
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>

      <!-- Right Column: Sticky Quotation Summary & Submission -->
      <aside class="erp-bp-summary" aria-label="Quotation summary and demo request">
        <div v-if="receipt" class="erp-bp-receipt" role="status">
          <div class="erp-bp-receipt-head">
            <CheckCircle2 :size="22" class="erp-bp-receipt-icon" aria-hidden="true" />
            <div>
              <span class="erp-bp-receipt-id erp-mono">Ref {{ receipt.name }}</span>
              <h4>Blueprint Request Saved</h4>
            </div>
          </div>

          <p class="erp-bp-receipt-copy">
            Thank you<template v-if="receipt.full_name">, <strong>{{ receipt.full_name }}</strong></template> — our solution architects received the
            <strong>{{ receipt.industry_label || activeIndustry?.title || 'ERP' }}</strong>
            blueprint<template v-if="receipt.company_name"> for <strong>{{ receipt.company_name }}</strong></template>
            ({{ receipt.total_items }} modules). We'll reach out via email<template v-if="receipt.whatsapp_number"> and WhatsApp (<span class="erp-mono">{{ receipt.whatsapp_number }}</span>)</template> within one business day.
          </p>

          <dl class="erp-bp-ledger">
            <div>
              <dt>Estimated duration</dt>
              <dd class="erp-mono">{{ receipt.estimated_week }}</dd>
            </div>
            <div>
              <dt>Module license</dt>
              <dd class="erp-mono">{{ receipt.estimated_module_price }}</dd>
            </div>
            <div>
              <dt>Implementation</dt>
              <dd class="erp-mono">{{ receipt.estimated_implementation_cost }}</dd>
            </div>
            <div class="erp-bp-ledger-total">
              <dt>Verified estimate ({{ receipt.currency }})</dt>
              <dd class="erp-mono">{{ receipt.total }}</dd>
            </div>
          </dl>

          <div class="erp-bp-receipt-actions">
            <UiButton
              variant="primary"
              block
              :to="`/request-a-demo?industry=${encodeURIComponent(selectedSlug || '')}`"
            >
              <span>Schedule live walkthrough</span>
              <ArrowRight :size="15" aria-hidden="true" />
            </UiButton>
            <UiButton variant="secondary" block @click="resetReceipt">
              Configure another blueprint
            </UiButton>
          </div>
        </div>

        <form v-else class="erp-bp-summary-body" @submit.prevent="submitBlueprint" novalidate>
          <div class="erp-bp-summary-head">
            <div class="erp-bp-summary-top-row">
              <span class="erp-bp-summary-kicker">QUOTATION SUMMARY</span>
              <div class="erp-bp-curr-wrap">
                <label for="erpBpCurrency" class="sr-only">Display currency</label>
                <select
                  id="erpBpCurrency"
                  v-model="selectedCurrency"
                  aria-label="Select display currency"
                  class="erp-bp-curr-select erp-mono"
                >
                  <option
                    v-for="curr in currencyOptions"
                    :key="curr.name"
                    :value="curr.name"
                  >
                    {{ curr.name }} ({{ curr.symbol }})
                  </option>
                </select>
              </div>
            </div>
            <h4>{{ activeIndustry?.title || 'Custom ERP Stack' }}</h4>
            <p class="erp-bp-summary-sub">
              {{ companySize }} users ·
              <strong class="erp-mono">{{ totals.count }}</strong>
              {{ totals.count === 1 ? 'module' : 'modules' }} selected
            </p>
            <p v-if="fxHintLabel" class="erp-bp-fx-hint erp-mono">{{ fxHintLabel }}</p>
          </div>

          <!-- Step B: Contact Details (after entering email & pressing Enter) -->
          <div v-if="contactStepOpen" class="erp-bp-contact-step">
            <div class="erp-bp-email-confirmed">
              <div class="erp-bp-email-confirmed-info">
                <span class="erp-bp-email-confirmed-tag">Email</span>
                <strong>{{ email.trim() }}</strong>
              </div>
              <button type="button" class="erp-bp-edit-email" @click="backToEmailStep">
                Change
              </button>
            </div>

            <div class="erp-bp-mini-total">
              <span>Indicative total ({{ displayCurrency }})</span>
              <strong class="erp-mono">{{ formatMoney(totals.grandTotal) }}</strong>
            </div>

            <div class="erp-bp-field">
              <label for="erpBpCompany" class="erp-bp-label">Company Name</label>
              <input
                id="erpBpCompany"
                ref="companyInputRef"
                v-model="companyName"
                type="text"
                required
                autocomplete="organization"
                placeholder="Your Company Ltd."
                class="erp-bp-input"
              />
            </div>

            <div class="erp-bp-field">
              <label for="erpBpFullName" class="erp-bp-label">Your Name</label>
              <input
                id="erpBpFullName"
                v-model="fullName"
                type="text"
                required
                autocomplete="name"
                placeholder="Full name"
                class="erp-bp-input"
              />
            </div>

            <div class="erp-bp-field">
              <label for="erpBpWhatsapp" class="erp-bp-label">WhatsApp Number</label>
              <div class="erp-bp-phone-row">
                <select
                  v-if="countryCode !== 'other'"
                  v-model="countryCode"
                  aria-label="Country dial code"
                  class="erp-bp-dial-select erp-mono"
                >
                  <option
                    v-for="item in COUNTRY_DIAL_CODES"
                    :key="item.code"
                    :value="item.code"
                  >
                    {{ item.label }}
                  </option>
                  <option value="other">Other +…</option>
                </select>
                <input
                  v-else
                  v-model="customCountryCode"
                  type="text"
                  aria-label="Custom country dial code"
                  placeholder="+880"
                  class="erp-bp-dial-custom erp-mono"
                />

                <input
                  id="erpBpWhatsapp"
                  v-model="whatsappNumber"
                  type="tel"
                  inputmode="tel"
                  required
                  autocomplete="tel-national"
                  placeholder="1700 000 000"
                  class="erp-bp-input erp-bp-phone-input erp-mono"
                />
              </div>
              <button
                v-if="countryCode === 'other'"
                type="button"
                class="erp-bp-preset-code-link"
                @click="countryCode = '+880'"
              >
                Use preset country list
              </button>
            </div>

            <p v-if="submitError" class="erp-bp-error" role="alert">{{ submitError }}</p>

            <div class="erp-bp-contact-actions">
              <UiButton
                type="submit"
                variant="primary"
                block
                :disabled="submitting || !totals.count"
              >
                <span>{{ submitting ? 'Submitting blueprint...' : 'Submit Blueprint Request' }}</span>
                <ArrowRight v-if="!submitting" :size="16" aria-hidden="true" />
              </UiButton>

              <button
                type="button"
                class="erp-bp-back-link"
                :disabled="submitting"
                @click="backToEmailStep"
              >
                <ArrowLeft :size="13" aria-hidden="true" />
                <span>Back to summary breakdown</span>
              </button>
            </div>
          </div>

          <!-- Step A: Live Phased Summary + Work Email -->
          <template v-else>
            <!-- Phased Rollout Breakdown -->
            <div v-if="rolloutPhases.length" class="erp-bp-phases">
              <div v-for="phase in rolloutPhases" :key="phase.key" class="erp-bp-phase">
                <div class="erp-bp-phase-head">
                  <span>{{ phase.label }}</span>
                  <span class="erp-mono">{{ phase.durationLabel }}</span>
                </div>
                <div class="erp-bp-phase-mods">
                  {{ phase.modules.map((m) => m.module_name).join(' · ') }}
                </div>
              </div>
            </div>

            <p v-else class="erp-bp-empty-note">
              Select at least one module on the left to calculate your phased rollout and indicative pricing.
            </p>

            <!-- Pricing Ledger -->
            <dl class="erp-bp-ledger">
              <div>
                <dt>Indicative rollout</dt>
                <dd class="erp-mono">{{ totals.durationLabel }}</dd>
              </div>
              <div>
                <dt>Module license</dt>
                <dd class="erp-mono">{{ formatMoney(totals.modPrice) }}</dd>
              </div>
              <div>
                <dt>Implementation</dt>
                <dd class="erp-mono">{{ formatMoney(totals.implCost) }}</dd>
              </div>
              <div class="erp-bp-ledger-total">
                <dt>Indicative total ({{ displayCurrency }})</dt>
                <dd class="erp-mono">{{ formatMoney(totals.grandTotal) }}</dd>
              </div>
            </dl>

            <div class="erp-bp-submit-group">
              <label for="erpBpEmail" class="erp-bp-label">Work email for tailored demo</label>
              <input
                id="erpBpEmail"
                v-model="email"
                type="email"
                required
                autocomplete="email"
                placeholder="name@company.com — press Enter"
                class="erp-bp-input"
                @keydown.enter.prevent="proceedFromEmail"
              />
              <p v-if="submitError" class="erp-bp-error" role="alert">{{ submitError }}</p>

              <UiButton
                type="button"
                variant="primary"
                block
                :disabled="!totals.count"
                @click="proceedFromEmail"
              >
                <span>Continue</span>
                <ArrowRight :size="16" aria-hidden="true" />
              </UiButton>

              <p class="erp-bp-footnote">
                Pricing and module durations are verified server-side from ERPExtra's published module catalog.
              </p>
            </div>
          </template>
        </form>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.erp-bp-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(310px, 0.85fr);
  gap: var(--space-8);
  align-items: start;
}

.erp-bp-steps {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: var(--space-6);
}

.erp-bp-block {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: var(--space-5);
  padding: var(--space-6);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  box-shadow: var(--erp-shadow-sm);
}

.erp-bp-step-head {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.erp-bp-step-head--between {
  justify-content: space-between;
  flex-wrap: wrap;
}

.erp-bp-step-title-wrap {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.erp-bp-step-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border: 1px solid var(--erp-tag-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-bp-step-head h3 {
  margin: 0;
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--erp-text);
}

.erp-bp-step-head p {
  margin: var(--space-1) 0 0;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
}

.erp-bp-field {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-2);
}

.erp-bp-label {
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.erp-bp-select,
.erp-bp-input {
  width: 100%;
  min-height: 44px;
  padding: 0 var(--space-3);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg);
  color: var(--erp-text);
  font-size: var(--text-sm);
}

.erp-bp-select:focus,
.erp-bp-input:focus {
  border-color: var(--erp-accent-2);
  box-shadow: 0 0 0 3px var(--erp-input-focus-ring);
  outline: none;
}

.erp-bp-quick,
.erp-bp-priorities {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.erp-bp-quick-label {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

.erp-bp-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 32px;
  padding: 0 var(--space-3);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-bp-pill:hover {
  border-color: var(--erp-border-2);
  color: var(--erp-text);
}

.erp-bp-pill.is-active {
  border-color: var(--erp-accent-2);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-weight: 600;
}

.erp-bp-sizes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2);
}

.erp-bp-size-btn {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2px;
  padding: var(--space-3);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-bp-size-btn strong {
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
}

.erp-bp-size-btn span {
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
}

.erp-bp-size-btn.is-active {
  border-color: var(--erp-accent-2);
  background: var(--erp-tag-bg);
}

.erp-bp-reset-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 32px;
  padding: 0 var(--space-3);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
}

.erp-bp-reset-btn:hover {
  border-color: var(--erp-accent-2);
  color: var(--erp-accent-2);
}

.erp-bp-cat-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--erp-border);
}

.erp-bp-cat-tab {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 34px;
  padding: 0 var(--space-3);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-bp-cat-tab:hover {
  border-color: var(--erp-border-2);
  color: var(--erp-text);
}

.erp-bp-cat-tab.is-active {
  border-color: var(--erp-accent-2);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-weight: 600;
}

.erp-bp-cat-groups {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
}

.erp-bp-cat-section {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
}

.erp-bp-cat-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-3);
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--erp-border);
}

.erp-bp-cat-title {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--erp-text);
}

.erp-bp-cat-desc {
  margin: 2px 0 0;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
}

.erp-bp-cat-count {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

.erp-bp-mod-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
}

.erp-bp-mod-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-bp-mod-card:hover {
  border-color: var(--erp-border-2);
  background: var(--erp-surface);
}

.erp-bp-mod-card.is-selected {
  border-color: var(--erp-accent-2);
  background: color-mix(in srgb, var(--erp-accent-2) 6%, var(--erp-surface));
  box-shadow: inset 0 0 0 1px var(--erp-accent-2);
}

.erp-bp-mod-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.erp-bp-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: 1px solid var(--erp-border-2);
  border-radius: 4px;
  background: var(--erp-bg);
  color: var(--erp-on-accent);
}

.erp-bp-mod-card.is-selected .erp-bp-check {
  border-color: var(--erp-accent);
  background: var(--erp-accent);
}

.erp-bp-mod-type {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

.erp-bp-mod-name {
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: var(--leading-snug);
}

.erp-bp-mod-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
  padding-top: var(--space-2);
  border-top: 1px solid var(--erp-border);
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
}

/* Sticky Summary */
.erp-bp-summary {
  position: sticky;
  top: calc(var(--erp-nav-height, 60px) + var(--space-6));
  min-width: 0;
  padding: var(--space-6);
  border: 1px solid var(--erp-border);
  border-top: 3px solid var(--erp-accent);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  box-shadow: var(--erp-shadow-md);
}

.erp-bp-summary-body,
.erp-bp-receipt {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
}

.erp-bp-summary-kicker {
  display: block;
  margin-bottom: 0;
  color: var(--erp-accent-2);
  font-family: var(--erp-font-mono);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
}

.erp-bp-summary-top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.erp-bp-curr-select {
  min-height: 30px;
  padding: 0 var(--space-2);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
}

.erp-bp-curr-select:focus {
  border-color: var(--erp-accent-2);
  box-shadow: 0 0 0 3px var(--erp-input-focus-ring);
  outline: none;
}

.erp-bp-fx-hint {
  margin: var(--space-2) 0 0;
  color: var(--erp-text-faint);
  font-size: 11px;
}

.erp-bp-summary-head h4,
.erp-bp-receipt-head h4 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--erp-text);
}

.erp-bp-summary-sub {
  margin: var(--space-1) 0 0;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
}

.erp-bp-phases {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-2);
  padding: var(--space-4);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
}

.erp-bp-phase {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2px;
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--erp-border);
}

.erp-bp-phase:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.erp-bp-phase-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-bp-phase-mods {
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  line-height: 1.45;
}

.erp-bp-empty-note {
  margin: 0;
  padding: var(--space-4);
  border: 1px dashed var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
}

.erp-bp-ledger {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-2);
  margin: 0;
}

.erp-bp-ledger > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
  font-size: var(--text-sm);
}

.erp-bp-ledger dt {
  color: var(--erp-text-soft);
}

.erp-bp-ledger dd {
  margin: 0;
  color: var(--erp-text);
  font-weight: 500;
}

.erp-bp-ledger-total {
  margin-top: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--erp-forest-panel-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-forest-panel);
}

.erp-bp-ledger-total dt {
  color: var(--erp-forest-panel-ink);
  font-weight: 600;
}

.erp-bp-ledger-total dd {
  color: var(--erp-forest-panel-accent);
  font-size: var(--text-lg);
  font-weight: 600;
}

.erp-bp-submit-group {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
  padding-top: var(--space-4);
  border-top: 1px solid var(--erp-border);
}

.erp-bp-contact-step {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px solid var(--erp-border);
}

.erp-bp-email-confirmed {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
}

.erp-bp-email-confirmed-info {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
}

.erp-bp-email-confirmed-tag {
  color: var(--erp-text-faint);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.erp-bp-email-confirmed-info strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-bp-edit-email {
  flex-shrink: 0;
  padding: 2px var(--space-2);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-accent-2);
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
}

.erp-bp-mini-total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--erp-forest-panel-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-forest-panel);
  font-size: var(--text-xs);
  color: var(--erp-forest-panel-ink);
}

.erp-bp-mini-total strong {
  color: var(--erp-forest-panel-accent);
  font-size: var(--text-base);
  font-weight: 600;
}

.erp-bp-phone-row {
  display: grid;
  grid-template-columns: 118px minmax(0, 1fr);
  gap: var(--space-2);
}

.erp-bp-dial-select,
.erp-bp-dial-custom {
  min-height: 44px;
  padding: 0 var(--space-2);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-bp-dial-select:focus,
.erp-bp-dial-custom:focus {
  border-color: var(--erp-accent-2);
  box-shadow: 0 0 0 3px var(--erp-input-focus-ring);
  outline: none;
}

.erp-bp-preset-code-link {
  justify-self: start;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--erp-accent-2);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
  text-decoration: underline;
}

.erp-bp-contact-actions {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-2);
}

.erp-bp-back-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  min-height: 32px;
  border: 0;
  background: transparent;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
}

.erp-bp-back-link:hover {
  color: var(--erp-text);
}

.erp-bp-error {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-error-bg);
  color: var(--erp-error);
  font-size: var(--text-xs);
}

.erp-bp-footnote {
  margin: 0;
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  line-height: 1.45;
}

.erp-bp-receipt-head {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.erp-bp-receipt-icon {
  flex-shrink: 0;
  margin-top: 2px;
  color: var(--erp-success);
}

.erp-bp-receipt-id {
  display: block;
  color: var(--erp-success);
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-bp-receipt-copy {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.erp-bp-receipt-actions {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-2);
}

@media (max-width: 1024px) {
  .erp-bp-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-bp-summary {
    position: static;
  }
}

@media (max-width: 720px) {
  .erp-bp-mod-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .erp-bp-sizes {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 480px) {
  .erp-bp-mod-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-bp-pill,
  .erp-bp-size-btn,
  .erp-bp-mod-card {
    transition: none;
  }
}
</style>
