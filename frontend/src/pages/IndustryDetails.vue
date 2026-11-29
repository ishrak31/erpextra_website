<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Layers,
  RotateCw,
} from 'lucide-vue-next'
import IndustryBlueprint from '@/components/industries/IndustryBlueprint.vue'
import IndustryKpiPreview from '@/components/industries/IndustryKpiPreview.vue'
import IndustryValueChain from '@/components/industries/IndustryValueChain.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'
import { useIndustryCatalog } from '@/composables/useIndustryCatalog'
import {
  groupModulesByCategory,
  industryHref,
  MODULE_CATEGORIES,
  normalizeTone,
} from '@/utils/industrySearch'

const route = useRoute()
const { fetchIndustryDetail } = useIndustryCatalog()

const loading = ref(true)
const error = ref('')
const notFound = ref(false)
const payload = ref(null)
const openFaqIdx = ref(0)
const activeModuleCat = ref('all')

const slug = computed(() => String(route.params.id || '').trim().toLowerCase())
const industry = computed(() => payload.value?.industry || null)
const challenges = computed(() => payload.value?.challenges || [])
const modules = computed(() => payload.value?.modules || [])
const moduleCategoryGroups = computed(() =>
  groupModulesByCategory(modules.value, { includeEmpty: true })
)
const visibleModuleGroups = computed(() => {
  if (activeModuleCat.value === 'all') {
    return moduleCategoryGroups.value.filter((g) => g.modules.length > 0)
  }
  return moduleCategoryGroups.value.filter(
    (g) => g.key === activeModuleCat.value && g.modules.length > 0
  )
})
const activeCategoryMeta = computed(() =>
  MODULE_CATEGORIES.find((c) => c.key === activeModuleCat.value) || null
)
const flowSteps = computed(() => payload.value?.flow_steps || [])
const kpis = computed(() => payload.value?.kpis || [])
const faqs = computed(() => payload.value?.faqs || [])
const related = computed(() => payload.value?.related || [])
const groupTone = computed(() => normalizeTone(industry.value?.group?.tone))

const anchorLinks = computed(() => {
  const links = []
  if (challenges.value.length) links.push({ id: 'challenges', label: 'Challenges' })
  if (flowSteps.value.length) links.push({ id: 'value-chain', label: 'Value Chain' })
  if (modules.value.length) links.push({ id: 'modules', label: 'Modules' })
  if (kpis.value.length) links.push({ id: 'kpis', label: 'KPIs' })
  links.push({ id: 'blueprint', label: 'Quotation Builder' })
  if (faqs.value.length) links.push({ id: 'faq', label: 'FAQ' })
  return links
})

function formatPrice(mod) {
  const amount = Number(mod.module_price)
  if (!Number.isFinite(amount) || amount <= 0) return 'Custom quote'
  const currency = mod.currency || 'USD'
  if (currency === 'BDT') return `৳${amount.toLocaleString()}`
  if (currency === 'USD') return `$${amount.toLocaleString()}`
  return `${currency} ${amount.toLocaleString()}`
}

function relevanceBadgeTone(relevance) {
  if (relevance === 'Core') return 'brand'
  if (relevance === 'Recommended') return 'success'
  return 'neutral'
}

function updateMetaTag(selector, attr, name, content) {
  if (!content) return
  let el = document.querySelector(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function syncSeoMeta(ind) {
  const title = ind?.meta_title || `${ind?.title || 'Industry'} ERP | ERPExtra`
  const description = ind?.meta_description || ind?.tagline || ind?.summary || ''
  document.title = title
  updateMetaTag('meta[name="description"]', 'name', 'description', description)
  updateMetaTag('meta[property="og:title"]', 'property', 'og:title', title)
  updateMetaTag('meta[property="og:description"]', 'property', 'og:description', description)
}

function toggleFaq(idx) {
  openFaqIdx.value = openFaqIdx.value === idx ? -1 : idx
}

function scrollToSection(id) {
  const target = document.getElementById(id)
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

async function load() {
  loading.value = true
  error.value = ''
  notFound.value = false
  payload.value = null
  openFaqIdx.value = 0
  activeModuleCat.value = 'all'

  if (!slug.value) {
    notFound.value = true
    loading.value = false
    return
  }

  try {
    const data = await fetchIndustryDetail(slug.value)
    payload.value = data
    syncSeoMeta(data?.industry)
  } catch (err) {
    const msg = String(err?.message || '')
    if (/not found|doesnotexist/i.test(msg)) {
      notFound.value = true
    } else {
      error.value = msg || 'Failed to load industry details.'
    }
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(slug, load)
</script>

<template>
  <div
    class="erp-det-page w-full overflow-x-clip"
    :style="{ '--ind-group-tone': `var(--ind-tone-${groupTone})` }"
  >
    <div class="erp-det-hero-band">
      <div class="erp-det-hero-grid" aria-hidden="true"></div>
      <div id="industryDetailsContainer" class="erp-det-container erp-det-top-wrap">
      <!-- Breadcrumb -->
      <nav class="erp-det-crumb" aria-label="Breadcrumb">
        <RouterLink to="/industries" class="erp-det-crumb-link">
          <ArrowLeft :size="14" aria-hidden="true" />
          <span>Industries</span>
        </RouterLink>
        <template v-if="industry?.group?.title">
          <ChevronRight :size="14" class="erp-det-crumb-sep" aria-hidden="true" />
          <RouterLink
            :to="{ path: '/industries', query: { group: industry.group.slug } }"
            class="erp-det-crumb-link"
          >
            {{ industry.group.title }}
          </RouterLink>
        </template>
        <template v-if="industry?.title">
          <ChevronRight :size="14" class="erp-det-crumb-sep" aria-hidden="true" />
          <span class="erp-det-crumb-current" aria-current="page">{{ industry.title }}</span>
        </template>
      </nav>

      <UiSkeleton v-if="loading" variant="page" />

      <UiEmptyState
        v-else-if="notFound"
        title="Industry page not found"
        description="We couldn't find that sector in our directory. Browse all 48 industries or talk to a consultant about your operation."
      >
        <template #actions>
          <UiButton variant="primary" to="/industries">
            <span>Browse all industries</span>
            <ArrowRight :size="16" aria-hidden="true" />
          </UiButton>
          <UiButton variant="secondary" to="/request-a-demo">Talk to a consultant</UiButton>
        </template>
      </UiEmptyState>

      <UiEmptyState
        v-else-if="error"
        tone="error"
        title="Could not load industry details"
        :description="error"
      >
        <template #actions>
          <UiButton variant="primary" @click="load">
            <RotateCw :size="16" aria-hidden="true" />
            <span>Try again</span>
          </UiButton>
          <UiButton variant="secondary" to="/industries">Back to industries</UiButton>
        </template>
      </UiEmptyState>

      <!-- Hero -->
      <header v-else-if="industry" class="erp-det-hero">
        <div class="erp-det-hero-main">
          <div class="erp-det-eyebrow">
            <span class="erp-det-group-tag">{{ industry.group?.title || 'Industry' }}</span>
            <UiBadge v-if="industry.coverage === 'Flagship'" tone="success" dot>
              Flagship Blueprint
            </UiBadge>
            <UiBadge v-else-if="industry.coverage === 'Configured'" tone="neutral">
              Sector Guide
            </UiBadge>
          </div>

          <h1 class="erp-det-title">{{ industry.title }}</h1>
          <p class="erp-det-desc">{{ industry.summary || industry.tagline }}</p>

          <div class="erp-det-cta-row">
            <UiButton variant="primary" @click="scrollToSection('blueprint')">
              <span>Configure {{ industry.title }} Blueprint</span>
              <ArrowRight :size="16" aria-hidden="true" />
            </UiButton>
            <UiButton
              variant="secondary"
              :to="`/request-a-demo?industry=${encodeURIComponent(industry.slug)}`"
            >
              Book a live demo
            </UiButton>
          </div>
        </div>

        <aside v-if="modules.length" class="erp-det-hero-snapshot">
          <span class="erp-det-snap-kicker">BLUEPRINT AT A GLANCE</span>
          <dl class="erp-det-snap-stats">
            <div>
              <dt>Core modules</dt>
              <dd class="erp-mono">
                {{ modules.filter((m) => m.relevance === 'Core').length }}
              </dd>
            </div>
            <div>
              <dt>Total mapped</dt>
              <dd class="erp-mono">{{ modules.length }}</dd>
            </div>
            <div v-if="flowSteps.length">
              <dt>Process stages</dt>
              <dd class="erp-mono">{{ flowSteps.length }}</dd>
            </div>
            <div v-if="kpis.length">
              <dt>Tracked KPIs</dt>
              <dd class="erp-mono">{{ kpis.length }}</dd>
            </div>
          </dl>
        </aside>
      </header>
      </div>
    </div>

    <template v-if="!loading && !error && !notFound && industry">
      <!-- Sticky Section Jump Navigation -->
      <nav
        v-if="anchorLinks.length > 2"
        class="erp-det-subnav"
        aria-label="Page sections"
      >
        <div class="erp-det-container erp-det-subnav-inner">
          <div class="erp-det-subnav-links">
            <a
              v-for="item in anchorLinks"
              :key="item.id"
              :href="`#${item.id}`"
              class="erp-det-subnav-link"
              @click.prevent="scrollToSection(item.id)"
            >
              {{ item.label }}
            </a>
          </div>

          <UiButton
            variant="primary"
            size="sm"
            :to="`/request-a-demo?industry=${encodeURIComponent(industry.slug)}`"
          >
            <span>Talk to an architect</span>
            <ArrowRight :size="14" aria-hidden="true" />
          </UiButton>
        </div>
      </nav>

      <!-- Section 1: Challenges -> Solutions -->
      <section v-if="challenges.length" id="challenges" class="erp-det-band erp-det-band--alt">
        <div class="erp-det-container">
          <div class="erp-det-section-head">
            <span class="erp-det-section-kicker">OPERATIONAL CHALLENGES</span>
            <h2>Where {{ industry.title }} teams lose margin — and how ERPExtra closes the gap</h2>
          </div>

          <div class="erp-det-challenges">
            <div
              v-for="(item, idx) in challenges"
              :key="idx"
              class="erp-det-challenge-row"
            >
              <div class="erp-det-challenge-col">
                <span class="erp-det-col-tag erp-mono">
                  {{ String(idx + 1).padStart(2, '0') }} · Bottleneck
                </span>
                <h3>{{ item.challenge }}</h3>
              </div>
              <div class="erp-det-solution-col">
                <span class="erp-det-col-tag erp-det-col-tag--sol">With ERPExtra</span>
                <p>{{ item.solution }}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 2: End-to-End Value Chain -->
      <section v-if="flowSteps.length" id="value-chain" class="erp-det-band">
        <div class="erp-det-container">
          <div class="erp-det-section-head">
            <span class="erp-det-section-kicker">END-TO-END VALUE CHAIN</span>
            <h2>How daily operations flow from start to finish</h2>
            <p>Watch the end-to-end walkthrough above and follow each operational stage in sequence.</p>
          </div>

          <IndustryValueChain
            :steps="flowSteps"
            :tone="groupTone"
            :industry-title="industry.title"
            :industry-slug="industry.slug"
            :video-url="industry.flow_video_url || ''"
            :video-duration="industry.flow_video_duration || ''"
          />
        </div>
      </section>

      <!-- Section 3: Recommended Modules (Core Modules / Ad-Hoc / Industries) -->
      <section v-if="modules.length" id="modules" class="erp-det-band erp-det-band--alt">
        <div class="erp-det-container">
          <div class="erp-det-section-head erp-det-section-head--row">
            <div>
              <span class="erp-det-section-kicker">RECOMMENDED ARCHITECTURE</span>
              <h2>Modules configured for {{ industry.title }}</h2>
            </div>

            <div class="erp-det-cat-tabs" role="tablist" aria-label="Module categories">
              <button
                type="button"
                role="tab"
                :aria-selected="activeModuleCat === 'all' ? 'true' : 'false'"
                class="erp-det-cat-tab"
                :class="{ 'is-active': activeModuleCat === 'all' }"
                @click="activeModuleCat = 'all'"
              >
                <span>All</span>
                <span class="erp-mono">{{ modules.length }}</span>
              </button>
              <button
                v-for="cat in moduleCategoryGroups"
                :key="cat.key"
                type="button"
                role="tab"
                :aria-selected="activeModuleCat === cat.key ? 'true' : 'false'"
                class="erp-det-cat-tab"
                :class="{ 'is-active': activeModuleCat === cat.key, 'is-empty': !cat.modules.length }"
                @click="activeModuleCat = cat.key"
              >
                <span>{{ cat.label }}</span>
                <span class="erp-mono">{{ cat.modules.length }}</span>
              </button>
            </div>
          </div>

          <UiEmptyState
            v-if="!visibleModuleGroups.length && activeCategoryMeta"
            :title="`No separate ${activeCategoryMeta.label} add-on required`"
            :description="`Core Modules and Ad-Hoc capabilities cover ${industry.title} natively. You can still add any module in the Blueprint Builder below.`"
          >
            <template #actions>
              <UiButton variant="secondary" @click="activeModuleCat = 'all'">
                Show all configured modules
              </UiButton>
              <UiButton variant="primary" @click="scrollToSection('blueprint')">
                <span>Customize in Quotation Builder</span>
                <ArrowRight :size="15" aria-hidden="true" />
              </UiButton>
            </template>
          </UiEmptyState>

          <div v-else class="erp-det-cat-stack">
            <div
              v-for="(group, gIdx) in visibleModuleGroups"
              :key="group.key"
              class="erp-det-cat-group"
            >
              <header class="erp-det-cat-head">
                <div class="erp-det-cat-head-main">
                  <span class="erp-det-cat-num erp-mono">
                    {{ String(gIdx + 1).padStart(2, '0') }}
                  </span>
                  <div>
                    <h3 class="erp-det-cat-title">{{ group.label }}</h3>
                    <p class="erp-det-cat-desc">{{ group.description }}</p>
                  </div>
                </div>
                <span class="erp-det-mod-count erp-mono">
                  {{ String(group.modules.length).padStart(2, '0') }}
                  {{ group.modules.length === 1 ? 'module' : 'modules' }}
                </span>
              </header>

              <div class="erp-det-grid">
                <article
                  v-for="(mod, idx) in group.modules"
                  :key="mod.module"
                  class="erp-det-card"
                >
                  <div class="erp-det-card-head">
                    <div class="erp-det-card-left">
                      <span class="erp-det-card-idx erp-mono">{{ String(idx + 1).padStart(2, '0') }}</span>
                      <span class="erp-det-card-icon" aria-hidden="true">
                        <Layers :size="17" />
                      </span>
                    </div>
                    <UiBadge :tone="relevanceBadgeTone(mod.relevance)">
                      {{ mod.relevance }}
                    </UiBadge>
                  </div>

                  <h4 class="erp-det-card-title">{{ mod.module_name }}</h4>
                  <p class="erp-det-card-intro">
                    {{ mod.why || `${group.label} capability configured for ${industry.title}.` }}
                  </p>

                  <div class="erp-det-card-footer">
                    <span class="erp-det-card-price erp-mono">{{ formatPrice(mod) }}</span>
                    <span v-if="mod.implementation_days" class="erp-det-card-days erp-mono">
                      ~{{ mod.implementation_days }}d rollout
                    </span>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 4: KPI Preview -->
      <section v-if="kpis.length" id="kpis" class="erp-det-band">
        <div class="erp-det-container">
          <IndustryKpiPreview
            :kpis="kpis"
            :industry-title="industry.title"
            :tone="groupTone"
          />
        </div>
      </section>

      <!-- Section 5: Embedded Quotation Builder -->
      <section id="blueprint" class="erp-det-band erp-det-band--alt">
        <div class="erp-det-container">
          <div class="erp-det-section-head">
            <span class="erp-det-section-kicker">QUOTATION BUILDER</span>
            <h2>Build your {{ industry.title }} blueprint</h2>
            <p>
              Start from our recommended modules, adjust for your team scale, and submit directly to an ERPExtra consultant.
            </p>
          </div>

          <IndustryBlueprint :initial-industry-slug="industry.slug" locked-industry />
        </div>
      </section>

      <!-- Section 6: Sector FAQ -->
      <section v-if="faqs.length" id="faq" class="erp-det-band">
        <div class="erp-det-container erp-det-faq-layout">
          <div class="erp-det-section-head">
            <span class="erp-det-section-kicker">COMMON QUESTIONS</span>
            <h2>Frequently asked about {{ industry.title }} rollouts</h2>
          </div>

          <div class="erp-det-faq-list">
            <div
              v-for="(item, idx) in faqs"
              :key="idx"
              class="erp-det-faq-item"
              :class="{ 'is-open': openFaqIdx === idx }"
            >
              <button
                type="button"
                class="erp-det-faq-q"
                :aria-expanded="openFaqIdx === idx ? 'true' : 'false'"
                :aria-controls="`erp-ind-faq-${idx}`"
                @click="toggleFaq(idx)"
              >
                <span>{{ item.question }}</span>
                <ChevronDown :size="17" class="erp-det-faq-chev" aria-hidden="true" />
              </button>
              <div
                v-show="openFaqIdx === idx"
                :id="`erp-ind-faq-${idx}`"
                class="erp-det-faq-a"
              >
                <p>{{ item.answer }}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 7: Related Industries -->
      <section v-if="related.length" class="erp-det-band erp-det-band--alt">
        <div class="erp-det-container">
          <div class="erp-det-section-head erp-det-section-head--row">
            <div>
              <span class="erp-det-section-kicker">MORE IN {{ industry.group?.title?.toUpperCase() }}</span>
              <h2>Related sectors</h2>
            </div>
            <UiButton variant="secondary" size="sm" to="/industries">
              <span>All 48 sectors</span>
              <ArrowRight :size="14" aria-hidden="true" />
            </UiButton>
          </div>

          <div class="erp-det-related-grid">
            <RouterLink
              v-for="item in related"
              :key="item.slug"
              :to="industryHref(item)"
              class="erp-det-related-card"
            >
              <div class="erp-det-related-top">
                <strong>{{ item.title }}</strong>
                <UiBadge v-if="item.coverage === 'Flagship'" tone="brand">Flagship</UiBadge>
              </div>
              <p v-if="item.tagline">{{ item.tagline }}</p>
              <span class="erp-det-related-link">
                <span>{{ item.coverage === 'Flagship' ? 'View blueprint' : 'View sector details' }}</span>
                <ArrowUpRight :size="14" aria-hidden="true" />
              </span>
            </RouterLink>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.erp-det-page {
  background: var(--erp-bg);
}

.erp-det-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}

.erp-det-hero-band {
  position: relative;
  overflow: hidden;
  background: color-mix(in srgb, var(--ind-group-tone) 6%, var(--erp-bg));
  border-bottom: 1px solid color-mix(in srgb, var(--ind-group-tone) 18%, var(--erp-border));
}

.erp-det-hero-grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image:
    linear-gradient(var(--erp-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--erp-grid) 1px, transparent 1px);
  background-size: 56px 56px;
  mask-image: radial-gradient(ellipse at 78% 25%, #000 0%, transparent 72%);
  opacity: 0.7;
}

.erp-det-top-wrap {
  position: relative;
  z-index: 1;
  padding-top: var(--space-10);
  padding-bottom: var(--space-12);
}

.erp-det-crumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-8);
  font-size: var(--text-xs);
  color: var(--erp-text-faint);
}

.erp-det-crumb-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--erp-text-soft);
  text-decoration: none;
  font-weight: 500;
}

.erp-det-crumb-link:hover {
  color: var(--erp-accent-2);
}

.erp-det-crumb-current {
  color: var(--erp-text);
  font-weight: 600;
}

.erp-det-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(240px, 0.65fr);
  gap: var(--space-10);
  align-items: start;
}

.erp-det-eyebrow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.erp-det-group-tag {
  color: var(--ind-group-tone);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.erp-det-title {
  margin: 0 0 var(--space-4);
  font-size: clamp(var(--text-2xl), 4vw, var(--text-3xl));
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: var(--leading-tight);
  color: var(--erp-text);
}

.erp-det-desc {
  margin: 0;
  max-width: 64ch;
  color: var(--erp-text-soft);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.erp-det-cta-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-6);
}

.erp-det-hero-snapshot {
  min-width: 0;
  padding: var(--space-6);
  border: 1px solid var(--erp-forest-panel-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-forest-panel);
  box-shadow: var(--erp-shadow-md);
}

.erp-det-snap-kicker {
  display: block;
  margin-bottom: var(--space-4);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--erp-forest-panel-rule);
  color: var(--erp-forest-panel-accent);
  font-family: var(--erp-font-mono);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
}

.erp-det-snap-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin: 0;
}

.erp-det-snap-stats > div {
  padding: var(--space-3);
  border: 1px solid var(--erp-forest-panel-rule);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-forest-panel-cell);
}

.erp-det-snap-stats dt {
  color: var(--erp-forest-panel-soft);
  font-size: var(--text-xs);
}

.erp-det-snap-stats dd {
  margin: var(--space-1) 0 0;
  color: var(--erp-forest-panel-accent);
  font-size: var(--text-xl);
  font-weight: 600;
}

/* Sticky Subnav */
.erp-det-subnav {
  position: sticky;
  top: var(--erp-nav-height, 60px);
  z-index: 90;
  border-bottom: 1px solid var(--erp-border);
  background: var(--erp-surface);
  box-shadow: var(--erp-shadow-sm);
}

.erp-det-subnav-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  min-height: 54px;
}

.erp-det-subnav-links {
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: center;
  gap: var(--space-1);
  overflow-x: auto;
  scrollbar-width: none;
}

.erp-det-subnav-link {
  padding: var(--space-2) var(--space-3);
  border-radius: var(--erp-radius-sm);
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}

.erp-det-subnav-link:hover {
  background: var(--erp-bg-alt);
  color: var(--erp-text);
}

/* Bands */
.erp-det-band {
  scroll-margin-top: 124px;
  padding: var(--erp-section-pad);
  border-bottom: 1px solid var(--erp-border);
  background: var(--erp-bg);
}

.erp-det-band--alt {
  background: var(--erp-bg-alt);
}

.erp-det-section-head {
  margin-bottom: var(--space-8);
}

.erp-det-section-head--row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
}

.erp-det-section-kicker {
  display: block;
  margin-bottom: var(--space-2);
  color: var(--ind-group-tone);
  font-family: var(--erp-font-mono);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
}

.erp-det-section-head h2 {
  margin: 0;
  max-width: 34ch;
  font-size: clamp(var(--text-xl), 2.8vw, var(--text-2xl));
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--erp-text);
}

.erp-det-section-head p {
  margin: var(--space-2) 0 0;
  max-width: 62ch;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
}

.erp-det-mod-count {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

.erp-det-cat-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.erp-det-cat-tab {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 36px;
  padding: 0 var(--space-3);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-det-cat-tab:hover {
  border-color: var(--erp-border-2);
  color: var(--erp-text);
}

.erp-det-cat-tab.is-active {
  border-color: var(--ind-group-tone);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-weight: 600;
  box-shadow: inset 0 -2px 0 var(--ind-group-tone);
}

.erp-det-cat-tab.is-empty {
  opacity: 0.6;
}

.erp-det-cat-stack {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-10);
}

.erp-det-cat-group {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.erp-det-cat-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid color-mix(in srgb, var(--ind-group-tone) 28%, var(--erp-border));
}

.erp-det-cat-head-main {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.erp-det-cat-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 24px;
  margin-top: 2px;
  border: 1px solid color-mix(in srgb, var(--ind-group-tone) 32%, var(--erp-border));
  border-radius: var(--erp-radius-sm);
  background: color-mix(in srgb, var(--ind-group-tone) 10%, var(--erp-surface));
  color: var(--ind-group-tone);
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-det-cat-title {
  margin: 0;
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--erp-text);
}

.erp-det-cat-desc {
  margin: 2px 0 0;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
}

/* Challenges Matrix */
.erp-det-challenges {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  overflow: hidden;
  background: var(--erp-surface);
  box-shadow: var(--erp-shadow-sm);
}

.erp-det-challenge-row {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  border-bottom: 1px solid var(--erp-border);
}

.erp-det-challenge-row:last-child {
  border-bottom: 0;
}

.erp-det-challenge-col,
.erp-det-solution-col {
  min-width: 0;
  padding: var(--space-6);
}

.erp-det-challenge-col {
  border-right: 1px solid var(--erp-border);
  background: var(--erp-friction-bg);
}

.erp-det-solution-col {
  background: var(--erp-surface);
  box-shadow: inset 3px 0 0 var(--ind-group-tone);
  transition: background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-det-challenge-row:hover .erp-det-solution-col {
  background: color-mix(in srgb, var(--ind-group-tone) 3.5%, var(--erp-surface));
}

.erp-det-col-tag {
  display: inline-block;
  margin-bottom: var(--space-2);
  color: var(--erp-friction-ink);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.erp-det-col-tag--sol {
  color: var(--ind-group-tone);
}

.erp-det-challenge-col h3 {
  margin: 0;
  font-size: var(--text-base);
  font-weight: 600;
  line-height: var(--leading-snug);
  color: var(--erp-text);
}

.erp-det-solution-col p {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

/* Modules Grid */
.erp-det-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  overflow: hidden;
  background: var(--erp-border);
  box-shadow: var(--erp-shadow-sm);
}

.erp-det-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  padding: var(--space-6) var(--space-6) 0;
  background: var(--erp-surface);
  transition:
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    box-shadow var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-det-card:hover {
  background: color-mix(in srgb, var(--ind-group-tone) 3%, var(--erp-surface));
  box-shadow: inset 0 2px 0 var(--ind-group-tone);
}

.erp-det-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.erp-det-card-left {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.erp-det-card-idx {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

.erp-det-card-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--ind-group-tone);
}

.erp-det-card-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--erp-text);
}

.erp-det-card-intro {
  margin: 0 0 var(--space-5);
  flex: 1;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.erp-det-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin: auto calc(var(--space-6) * -1) 0;
  padding: var(--space-3) var(--space-6);
  border-top: 1px solid var(--erp-border);
  background: var(--erp-bg-alt);
}

.erp-det-card-price {
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
}

.erp-det-card-days {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

/* FAQ */
.erp-det-faq-layout {
  display: grid;
  grid-template-columns: minmax(240px, 0.42fr) minmax(0, 0.58fr);
  gap: var(--space-10);
  align-items: start;
}

.erp-det-faq-list {
  border-top: 1px solid var(--erp-border);
}

.erp-det-faq-item {
  border-bottom: 1px solid var(--erp-border);
}

.erp-det-faq-q {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  width: 100%;
  padding: var(--space-5) 0;
  border: 0;
  background: transparent;
  color: var(--erp-text);
  font-size: var(--text-base);
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.erp-det-faq-chev {
  flex-shrink: 0;
  color: var(--erp-text-faint);
  transition: transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-det-faq-item.is-open .erp-det-faq-chev {
  transform: rotate(180deg);
  color: var(--ind-group-tone);
}

.erp-det-faq-a {
  padding-bottom: var(--space-5);
}

.erp-det-faq-a p {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

/* Related Sectors */
.erp-det-related-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  overflow: hidden;
  background: var(--erp-border);
}

.erp-det-related-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-5);
  background: var(--erp-surface);
  color: inherit;
  text-decoration: none;
  transition: background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-det-related-card:hover {
  background: var(--erp-bg-alt);
}

.erp-det-related-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
}

.erp-det-related-top strong {
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
}

.erp-det-related-card p {
  margin: 0;
  flex: 1;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  line-height: var(--leading-normal);
}

.erp-det-related-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  margin-top: var(--space-3);
  color: var(--ind-group-tone);
  font-size: var(--text-xs);
  font-weight: 600;
}

@media (max-width: 980px) {
  .erp-det-hero,
  .erp-det-faq-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-det-grid,
  .erp-det-related-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .erp-det-subnav-inner > :last-child {
    display: none;
  }

  .erp-det-challenge-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-det-challenge-col {
    border-right: 0;
    border-bottom: 1px solid var(--erp-border);
  }

  .erp-det-grid,
  .erp-det-related-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-det-card,
  .erp-det-faq-chev,
  .erp-det-related-card {
    transition: none;
  }
}
</style>
