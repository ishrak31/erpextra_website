<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ArrowRight, ChevronDown, Menu, Moon, Sun, X } from 'lucide-vue-next'
import BrandLogo from '@/components/BrandLogo.vue'
import IndustryMegaMenu from '@/components/industries/IndustryMegaMenu.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useIndustryCatalog } from '@/composables/useIndustryCatalog'
import { useTheme } from '@/composables/useTheme'

const props = defineProps({
  shell: { type: Object, default: () => ({}) },
})

const { theme, toggleTheme } = useTheme()
const { ensureCatalog } = useIndustryCatalog()
const route = useRoute()
const scrolled = ref(false)
const menuOpen = ref(false)
const mobileIndustriesOpen = ref(false)
const activeMegaMenu = ref('')
const scrollProgress = ref(0)
const industryMegaRef = ref(null)
const triggerRefs = new Map()
let closeTimer
let suppressFocusOpen = false

const navbar = computed(() => props.shell.navbar || {})
const navLinks = computed(() =>
  Array.isArray(props.shell.nav_links) ? props.shell.nav_links : []
)

const MODULE_MEGA_CONTENT = {
  '/platform': {
    eyebrow: 'Platform architecture',
    title: 'One data model for finance, operations, and reporting.',
    description: 'Configure workflows, forms, permissions, and dashboards inside a single core system.',
    features: [
      ['Custom Forms & Print Layouts', 'Tailor invoices, quotations, and operational documents without altering core logic.'],
      ['Workflow & Approvals', 'Route purchase requests, budgets, and field updates with clear escalation rules.'],
      ['Live Operational Reporting', 'Build role-based dashboards and tabular reports directly from transactional data.'],
      ['Role-Based Governance', 'Control field visibility, approvals, and audit trails per team and location.'],
    ],
  },
  '/industries': {
    eyebrow: 'Industry solutions',
    title: 'Pre-structured around the realities of your sector.',
    description: 'Deploy operational patterns tailored to discrete production, distribution, retail, or services.',
    features: [
      ['FMCG & Distribution', 'Coordinate secondary sales, warehouse replenishment, and route invoicing.'],
      ['RMG & Manufacturing', 'Track bills of materials, batch costing, production orders, and WIP status.'],
      ['Retail & Hospitality', 'Consolidate store POS receipts, stock transfers, and centralized accounting.'],
      ['Healthcare & Real Estate', 'Manage project billing, patient workflows, asset maintenance, and compliance.'],
    ],
  },
  '/modules': {
    eyebrow: 'Modular suite',
    title: 'Adopt the modules you need today, expand on the same database.',
    description: 'Start with finance or inventory and activate additional departments as complexity grows.',
    features: [
      ['Core Business', 'Accounting, HR, payroll, CRM, purchasing, inventory, and budgeting.'],
      ['Operations & Supply Chain', 'Production planning, warehouse bins, procurement, assets, and projects.'],
      ['Governance & Controls', 'Document management, granular roles, APIs, and multi-company reporting.'],
      ['Sector Extensions', 'Purpose-built workflows for RMG, healthcare, retail, real estate, and more.'],
    ],
  },
  '/how-we-work': {
    eyebrow: 'Delivery methodology',
    title: 'Structured implementation from discovery to post-launch support.',
    description: 'Clear requirements, documented gap analysis, tested workflows, and guided team onboarding.',
    features: [
      ['Discovery & Process Mapping', 'Audit existing workflows, bottlenecks, and reporting requirements with department heads.'],
      ['GAP & BRD Alignment', 'Separate standard module configuration from documented custom requirements.'],
      ['Iterative Configuration', 'Review configured screens, print formats, and approval paths with stakeholders weekly.'],
      ['UAT, Migration & Go-Live', 'Validate opening balances, train end users, and transition with dedicated hypercare.'],
    ],
  },
  '/clients': {
    eyebrow: 'Client outcomes',
    title: 'Proven across finance, manufacturing, and multi-site groups.',
    description: 'See how operations leaders consolidate reporting and standardize daily execution.',
    features: [
      ['Client Stories', 'Measured results from manufacturing, real estate, healthcare, and distribution teams.'],
      ['Customer Directory', 'Organizations operating finance, inventory, and payroll on ERPExtra.'],
      ['Regional Presence', 'Supporting single-entity companies and multi-subsidiary regional groups.'],
    ],
  },
  '/partners': {
    eyebrow: 'Partner network',
    title: 'Build an ERP delivery practice backed by shared architecture.',
    description: 'Enablement, co-delivery governance, and regional tiers for implementation firms.',
    features: [
      ['Partnership Tiers', 'Structured certification and commercial support across Gold, Silver, and Regional tiers.'],
      ['Certified Directory', 'Connect with local implementation specialists familiar with your compliance rules.'],
      ['Partner Enablement', 'Technical workshops, reference templates, and pre-sales architecture guidance.'],
    ],
  },
  '/resources': {
    eyebrow: 'Documentation & learning',
    title: 'Practical manuals, product walkthroughs, and rollout kits.',
    description: 'Clear reference material for finance controllers, administrators, and implementation leads.',
    features: [
      ['Product Guides', 'Step-by-step documentation across core modules and administration tools.'],
      ['Video Walkthroughs', 'Short, focused demonstrations of key accounting and supply-chain workflows.'],
      ['Rollout Downloads', 'Implementation checklists, feature briefs, and deployment architecture summaries.'],
    ],
  },
}

function isIndustriesUrl(url) {
  return typeof url === 'string' && url.replace(/\/+$/, '') === '/industries'
}

const megaMenus = computed(() => {
  return navLinks.value.map((link) => {
    const content = MODULE_MEGA_CONTENT[link.url] || {
      eyebrow: 'ERPExtra',
      title: link.label,
      description: `Overview and documentation for ${link.label}.`,
      features: [[link.label, `Detailed information and resources for ${link.label}.`]],
    }
    return {
      key: String(link.url || link.label).replace(/[^a-z0-9]+/gi, '-').toLowerCase(),
      label: link.label,
      url: link.url,
      isIndustries: isIndustriesUrl(link.url),
      ...content,
    }
  })
})

const brandName = computed(() => navbar.value.brand_name || 'ERPEXTRA')
const lightLogo = computed(() => navbar.value.light_mode_log || navbar.value.dark_mode_log || '')
const darkLogo = computed(() => navbar.value.dark_mode_log || navbar.value.light_mode_log || '')
const demoText = computed(() => navbar.value.demo_text || 'Request Demo')
const demoUrl = computed(() => navbar.value.demo_url || '/request-a-demo')
const contactText = computed(() => navbar.value.contact_text || 'Contact')
const contactUrl = computed(() => navbar.value.contact_url || '/request-a-demo')

function setTriggerRef(key, el) {
  const domEl = el?.$el || el
  if (domEl) {
    triggerRefs.set(key, domEl)
  } else {
    triggerRefs.delete(key)
  }
}

function setIndustryMegaRef(el) {
  if (el) {
    industryMegaRef.value = el
  }
}

function onScroll() {
  scrolled.value = window.scrollY > 24
  const pageHeight = document.documentElement.scrollHeight - window.innerHeight
  scrollProgress.value = pageHeight > 0 ? Math.min(100, Math.max(0, (window.scrollY / pageHeight) * 100)) : 0
}

function onResize() {
  if (window.innerWidth > 1100) closeMenu()
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    if (activeMegaMenu.value) {
      closeMegaAndRestoreFocus(activeMegaMenu.value)
    } else if (menuOpen.value) {
      closeMenu()
    }
  }
}

function closeMenu() {
  menuOpen.value = false
  mobileIndustriesOpen.value = false
  activeMegaMenu.value = ''
  document.body.classList.remove('erp-nav-locked')
}

function toggleMenu() {
  menuOpen.value = !menuOpen.value
  if (!menuOpen.value) {
    mobileIndustriesOpen.value = false
  }
  document.body.classList.toggle('erp-nav-locked', menuOpen.value)
}

function toggleMobileIndustries() {
  mobileIndustriesOpen.value = !mobileIndustriesOpen.value
  if (mobileIndustriesOpen.value) {
    ensureCatalog().catch(() => {})
  }
}

function openMegaMenu(key, isIndustries = false) {
  window.clearTimeout(closeTimer)
  activeMegaMenu.value = key
  if (isIndustries) {
    ensureCatalog().catch(() => {})
  }
}

function onTriggerFocus(key, isIndustries = false) {
  if (suppressFocusOpen) return
  openMegaMenu(key, isIndustries)
}

async function onTriggerKeydown(event, menu) {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    openMegaMenu(menu.key, menu.isIndustries)
    await nextTick()
    if (menu.isIndustries && industryMegaRef.value) {
      industryMegaRef.value.focusFirstItem()
    } else {
      const panel = document.getElementById(`erp-mega-${menu.key}`)
      const firstLink = panel?.querySelector('a, button')
      firstLink?.focus()
    }
  }
}

async function closeMegaAndRestoreFocus(key) {
  window.clearTimeout(closeTimer)
  suppressFocusOpen = true
  activeMegaMenu.value = ''
  await nextTick()
  const triggerEl = triggerRefs.get(key)
  if (triggerEl && typeof triggerEl.focus === 'function') {
    triggerEl.focus()
  }
  window.setTimeout(() => {
    suppressFocusOpen = false
  }, 50)
}

function scheduleMegaClose() {
  window.clearTimeout(closeTimer)
  closeTimer = window.setTimeout(() => {
    activeMegaMenu.value = ''
  }, 140)
}

function onNavLinksFocusOut(event) {
  const nextTarget = event.relatedTarget
  if (nextTarget && event.currentTarget?.contains(nextTarget)) {
    return
  }
  activeMegaMenu.value = ''
}

function isInternal(url) {
  return typeof url === 'string' && url.startsWith('/') && !url.startsWith('//')
}

function isCurrent(url) {
  if (!isInternal(url)) return false
  const path = route.path.replace(/\/+$/, '') || '/'
  const target = url.replace(/\/+$/, '') || '/'
  if (target === '/') return path === '/'
  return path === target || path.startsWith(`${target}/`)
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize)
  window.addEventListener('keydown', onKeydown)

  const prefetch = () => ensureCatalog().catch(() => {})
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(prefetch)
  } else {
    window.setTimeout(prefetch, 250)
  }
})

onBeforeUnmount(() => {
  window.clearTimeout(closeTimer)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  window.removeEventListener('keydown', onKeydown)
  document.body.classList.remove('erp-nav-locked')
})
</script>

<template>
  <header
    id="erpNavShell"
    class="erp-nav-shell"
    :class="{ 'erp-nav-scrolled': scrolled }"
    :style="{ '--erp-scroll-progress': scrollProgress / 100 }"
  >
    <a href="#main-content" class="erp-skip-link">Skip to content</a>
    <nav class="erp-nav-bar" aria-label="Primary">
      <RouterLink
        to="/"
        class="erp-nav-brand"
        :aria-label="`${brandName} home`"
        @click="closeMenu"
      >
        <template v-if="lightLogo || darkLogo">
          <img
            v-if="lightLogo"
            :src="lightLogo"
            :alt="brandName"
            class="erp-nav-brand-logo erp-nav-brand-logo--light"
            height="32"
            decoding="async"
          />
          <img
            v-if="darkLogo"
            :src="darkLogo"
            :alt="brandName"
            class="erp-nav-brand-logo erp-nav-brand-logo--dark"
            height="32"
            decoding="async"
          />
        </template>
        <BrandLogo v-else :brand-name="brandName" :show-wordmark="false" size="lg" />
      </RouterLink>

      <ul class="erp-nav-links" @focusout="onNavLinksFocusOut">
        <li
          v-for="menu in megaMenus"
          :key="menu.key"
          class="erp-nav-mega"
          :class="{ 'erp-nav-mega--wide': menu.isIndustries }"
          @mouseenter="openMegaMenu(menu.key, menu.isIndustries)"
          @mouseleave="scheduleMegaClose"
        >
          <RouterLink
            v-if="isInternal(menu.url)"
            :ref="(el) => setTriggerRef(menu.key, el)"
            :to="menu.url"
            class="erp-nav-mega-trigger"
            :class="{
              'is-open': activeMegaMenu === menu.key,
              'erp-nav-current': isCurrent(menu.url),
            }"
            :aria-expanded="activeMegaMenu === menu.key ? 'true' : 'false'"
            :aria-controls="`erp-mega-${menu.key}`"
            :aria-current="isCurrent(menu.url) ? 'page' : undefined"
            @focus="onTriggerFocus(menu.key, menu.isIndustries)"
            @keydown="onTriggerKeydown($event, menu)"
            @click="closeMenu"
          >
            <span>{{ menu.label }}</span>
            <ChevronDown class="erp-nav-chevron" :size="14" aria-hidden="true" />
          </RouterLink>
          <a
            v-else
            :ref="(el) => setTriggerRef(menu.key, el)"
            :href="menu.url"
            class="erp-nav-mega-trigger"
            :class="{ 'is-open': activeMegaMenu === menu.key }"
            :aria-expanded="activeMegaMenu === menu.key ? 'true' : 'false'"
            :aria-controls="`erp-mega-${menu.key}`"
            @focus="onTriggerFocus(menu.key, menu.isIndustries)"
            @keydown="onTriggerKeydown($event, menu)"
            @click="closeMenu"
          >
            <span>{{ menu.label }}</span>
            <ChevronDown class="erp-nav-chevron" :size="14" aria-hidden="true" />
          </a>

          <!-- Odoo-style 4x2 Mega Panel for Industries -->
          <div
            v-if="menu.isIndustries"
            :id="`erp-mega-${menu.key}`"
            class="erp-mega-panel erp-mega-panel--wide"
            :class="{ 'is-open': activeMegaMenu === menu.key }"
            @focusin="openMegaMenu(menu.key, true)"
          >
            <IndustryMegaMenu
              :ref="setIndustryMegaRef"
              variant="desktop"
              @navigate="closeMenu"
              @close-escape="closeMegaAndRestoreFocus(menu.key)"
            />
          </div>

          <!-- Standard 2-Column Mega Panel for Other Routes -->
          <div
            v-else
            :id="`erp-mega-${menu.key}`"
            class="erp-mega-panel"
            :class="{ 'is-open': activeMegaMenu === menu.key }"
            @focusin="openMegaMenu(menu.key)"
          >
            <div class="erp-mega-feature">
              <div>
                <span class="erp-mega-eyebrow">{{ menu.eyebrow }}</span>
                <strong>{{ menu.title }}</strong>
                <p>{{ menu.description }}</p>
              </div>
              <UiButton
                variant="secondary"
                size="sm"
                :to="isInternal(menu.url) ? menu.url : null"
                :href="!isInternal(menu.url) ? menu.url : ''"
                @click="closeMenu"
              >
                <span>Explore {{ menu.label }}</span>
                <ArrowRight :size="15" aria-hidden="true" />
              </UiButton>
            </div>

            <div class="erp-mega-items">
              <div
                v-for="feature in menu.features"
                :key="feature[0]"
                class="erp-mega-item"
              >
                <strong>{{ feature[0] }}</strong>
                <small>{{ feature[1] }}</small>
              </div>
            </div>
          </div>
        </li>
      </ul>

      <div class="erp-nav-actions">
        <button
          id="erpThemeToggle"
          class="erp-nav-icon-btn"
          type="button"
          :aria-label="theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
          :title="theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
          @click="toggleTheme"
        >
          <Sun v-if="theme === 'dark'" :size="18" aria-hidden="true" />
          <Moon v-else :size="18" aria-hidden="true" />
        </button>

        <RouterLink
          v-if="isInternal(contactUrl)"
          :to="contactUrl"
          class="erp-nav-text-link"
        >
          {{ contactText }}
        </RouterLink>
        <a v-else :href="contactUrl" class="erp-nav-text-link">{{ contactText }}</a>

        <div class="erp-nav-desktop-cta">
          <UiButton
            variant="primary"
            size="sm"
            :to="isInternal(demoUrl) ? demoUrl : null"
            :href="!isInternal(demoUrl) ? demoUrl : ''"
          >
            <span>{{ demoText }}</span>
            <ArrowRight :size="15" aria-hidden="true" />
          </UiButton>
        </div>

        <button
          id="erpNavMenuBtn"
          class="erp-nav-menu-btn"
          type="button"
          :aria-expanded="menuOpen ? 'true' : 'false'"
          aria-controls="erpNavMobile"
          :aria-label="menuOpen ? 'Close navigation menu' : 'Open navigation menu'"
          @click="toggleMenu"
        >
          <X v-if="menuOpen" :size="20" aria-hidden="true" />
          <Menu v-else :size="20" aria-hidden="true" />
        </button>
      </div>
    </nav>

    <div
      id="erpNavMobile"
      class="erp-nav-mobile"
      :hidden="!menuOpen"
    >
      <div class="erp-nav-mobile-inner">
        <div class="erp-nav-mobile-links">
          <template v-for="item in navLinks" :key="`m-${item.url}-${item.label}`">
            <div v-if="isIndustriesUrl(item.url)" class="erp-nav-mobile-ind-wrap">
              <div class="erp-nav-mobile-split">
                <RouterLink
                  :to="item.url"
                  class="erp-nav-mobile-link erp-nav-mobile-link--split"
                  :class="{ 'erp-nav-current': isCurrent(item.url) }"
                  :aria-current="isCurrent(item.url) ? 'page' : undefined"
                  @click="closeMenu"
                >
                  <span>{{ item.label }}</span>
                </RouterLink>
                <button
                  type="button"
                  class="erp-nav-mobile-expand"
                  :aria-expanded="mobileIndustriesOpen ? 'true' : 'false'"
                  aria-controls="erpNavMobileIndustries"
                  :aria-label="mobileIndustriesOpen ? 'Collapse industry categories' : 'Expand industry categories'"
                  @click="toggleMobileIndustries"
                >
                  <ChevronDown
                    :size="18"
                    class="erp-nav-chevron"
                    :class="{ 'is-open': mobileIndustriesOpen }"
                    aria-hidden="true"
                  />
                </button>
              </div>

              <div v-show="mobileIndustriesOpen" id="erpNavMobileIndustries">
                <IndustryMegaMenu variant="mobile" @navigate="closeMenu" />
              </div>
            </div>

            <RouterLink
              v-else-if="isInternal(item.url)"
              :to="item.url"
              class="erp-nav-mobile-link"
              :class="{ 'erp-nav-current': isCurrent(item.url) }"
              :aria-current="isCurrent(item.url) ? 'page' : undefined"
              @click="closeMenu"
            >
              <span>{{ item.label }}</span>
              <ArrowRight :size="16" class="erp-nav-mobile-arr" aria-hidden="true" />
            </RouterLink>
            <a
              v-else
              :href="item.url"
              class="erp-nav-mobile-link"
              :class="{ 'erp-nav-current': isCurrent(item.url) }"
              :aria-current="isCurrent(item.url) ? 'page' : undefined"
              @click="closeMenu"
            >
              <span>{{ item.label }}</span>
              <ArrowRight :size="16" class="erp-nav-mobile-arr" aria-hidden="true" />
            </a>
          </template>
        </div>

        <div class="erp-nav-mobile-footer">
          <UiButton
            variant="secondary"
            block
            :to="isInternal(contactUrl) ? contactUrl : null"
            :href="!isInternal(contactUrl) ? contactUrl : ''"
            @click="closeMenu"
          >
            {{ contactText }}
          </UiButton>
          <UiButton
            variant="primary"
            block
            :to="isInternal(demoUrl) ? demoUrl : null"
            :href="!isInternal(demoUrl) ? demoUrl : ''"
            @click="closeMenu"
          >
            <span>{{ demoText }}</span>
            <ArrowRight :size="16" aria-hidden="true" />
          </UiButton>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.erp-nav-shell {
  position: sticky;
  top: 0;
  z-index: 120;
  width: 100%;
  background: var(--erp-nav-bg-solid);
  border-bottom: 1px solid var(--erp-border);
  transition: box-shadow var(--erp-dur-base) var(--erp-ease-out);
}

.erp-nav-shell::after {
  position: absolute;
  right: 0;
  bottom: -1px;
  left: 0;
  height: 2px;
  content: '';
  transform: scaleX(var(--erp-scroll-progress, 0));
  transform-origin: left;
  background: var(--erp-accent-2);
  pointer-events: none;
}

.erp-nav-shell.erp-nav-scrolled {
  box-shadow: var(--erp-shadow-sm);
}

.erp-nav-bar {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  max-width: var(--erp-container-max);
  min-height: var(--erp-nav-height, 60px);
  margin: 0 auto;
  padding: var(--space-2) var(--space-8);
}

.erp-nav-brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  min-height: 2.5rem;
  flex-shrink: 0;
  text-decoration: none;
  color: var(--erp-text);
}

.erp-nav-brand-logo {
  max-height: 32px;
  width: auto;
  display: block;
}

.erp-nav-brand-logo--dark {
  display: none;
}

:global([data-erp-theme='dark']) .erp-nav-brand-logo--light {
  display: none;
}

:global([data-erp-theme='dark']) .erp-nav-brand-logo--dark {
  display: block;
}

.erp-nav-links {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.erp-nav-mega {
  position: static;
  list-style: none;
}

.erp-nav-mega--wide {
  position: static;
}

.erp-nav-mega-trigger {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2.5rem;
  padding: 0 var(--space-3);
  border-radius: var(--erp-radius-sm);
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-nav-chevron {
  opacity: 0.7;
  transition: transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-nav-chevron.is-open {
  transform: rotate(180deg);
}

.erp-nav-mega-trigger:hover,
.erp-nav-mega-trigger.is-open,
.erp-nav-mega-trigger.erp-nav-current {
  color: var(--erp-text);
  background: var(--erp-surface-2);
}

.erp-nav-mega-trigger.erp-nav-current {
  color: var(--erp-accent-2);
  font-weight: 600;
}

.erp-nav-mega-trigger.is-open .erp-nav-chevron {
  transform: rotate(180deg);
}

.erp-mega-panel {
  position: absolute;
  z-index: 160;
  top: calc(100% + var(--space-1));
  left: 50%;
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  width: min(720px, calc(100% - var(--space-8)));
  overflow: visible;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
  box-shadow: var(--erp-shadow-md);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translate(-50%, 6px);
  transition:
    opacity var(--erp-dur-fast) var(--erp-ease-out),
    transform var(--erp-dur-fast) var(--erp-ease-out),
    visibility var(--erp-dur-fast);
}

.erp-mega-panel::before {
  position: absolute;
  top: -12px;
  right: 0;
  left: 0;
  height: 12px;
  content: '';
}

.erp-mega-panel.is-open {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translate(-50%, 0);
}

.erp-mega-panel--wide {
  top: calc(100% + var(--space-1));
  left: var(--space-8);
  right: var(--space-8);
  display: block;
  width: auto;
  overflow: visible;
  transform: translateY(6px);
}

.erp-mega-panel--wide.is-open {
  transform: translateY(0);
}

.erp-mega-feature {
  display: flex;
  min-width: 0;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--space-6);
  padding: var(--space-6);
  border-right: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg) 0 0 var(--erp-radius-lg);
  background: var(--erp-bg-alt);
}

.erp-mega-eyebrow {
  display: block;
  margin-bottom: var(--space-2);
  color: var(--erp-accent-2);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.erp-mega-feature strong {
  display: block;
  font-size: var(--text-lg);
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: var(--leading-snug);
  color: var(--erp-text);
}

.erp-mega-feature p {
  margin: var(--space-3) 0 0;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.erp-mega-items {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.erp-mega-item {
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--erp-border);
}

.erp-mega-item:last-child {
  border-bottom: 0;
}

.erp-mega-item strong {
  display: block;
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
}

.erp-mega-item small {
  display: block;
  margin-top: var(--space-1);
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  line-height: var(--leading-normal);
}

.erp-nav-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
}

.erp-nav-icon-btn,
.erp-nav-menu-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  cursor: pointer;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-nav-icon-btn:hover,
.erp-nav-menu-btn:hover {
  border-color: var(--erp-border-2);
  background: var(--erp-surface-2);
  color: var(--erp-text);
}

.erp-nav-text-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 var(--space-3);
  border-radius: var(--erp-radius-sm);
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  font-weight: 500;
  text-decoration: none;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-nav-text-link:hover {
  color: var(--erp-text);
  background: var(--erp-surface-2);
}

.erp-nav-menu-btn {
  display: none;
}

.erp-nav-mobile {
  max-height: calc(100dvh - var(--erp-nav-height, 60px));
  overflow-y: auto;
  scrollbar-gutter: stable;
  overscroll-behavior: contain;
  border-top: 1px solid var(--erp-border);
  background: var(--erp-bg);
}

.erp-nav-mobile-inner {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--space-4);
}

.erp-nav-mobile-links {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-1);
}

.erp-nav-mobile-split {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}

.erp-nav-mobile-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  min-height: 48px;
  padding: 0 var(--space-4);
  border-radius: var(--erp-radius-sm);
  color: var(--erp-text);
  font-size: var(--text-base);
  font-weight: 500;
  text-decoration: none;
}

.erp-nav-mobile-link--split {
  flex: 1;
  min-width: 0;
}

.erp-nav-mobile-expand {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  cursor: pointer;
}

.erp-nav-mobile-expand:hover {
  background: var(--erp-surface-2);
  color: var(--erp-text);
}

.erp-nav-mobile-link:hover,
.erp-nav-mobile-link.erp-nav-current {
  background: var(--erp-surface-2);
  color: var(--erp-accent-2);
}

.erp-nav-mobile-arr {
  color: var(--erp-text-faint);
}

.erp-nav-mobile-footer {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-2);
  margin-top: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px solid var(--erp-border);
}

@media (max-width: 1100px) {
  .erp-nav-bar {
    padding: var(--space-2) var(--space-4);
  }

  .erp-nav-links,
  .erp-nav-text-link,
  .erp-nav-desktop-cta {
    display: none;
  }

  .erp-nav-menu-btn {
    display: inline-flex;
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-nav-shell,
  .erp-nav-mega-trigger,
  .erp-mega-panel,
  .erp-nav-icon-btn,
  .erp-nav-menu-btn,
  .erp-nav-chevron {
    transition: none;
  }
}
</style>
