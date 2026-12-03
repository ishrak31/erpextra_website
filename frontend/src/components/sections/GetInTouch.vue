<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { post } from '@/api/frappe'
import { useIndustryCatalog } from '@/composables/useIndustryCatalog'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const route = useRoute()
const { allIndustries, ensureCatalog } = useIndustryCatalog()
const prefilledIndustryLabel = ref('')

const DEFAULT_CONTACT_CARDS = [
  { icon: 'email', label: 'Email', value: 'info@erpextra.com', link: 'mailto:info@erpextra.com' },
  { icon: 'phone', label: 'Phone / WhatsApp', value: '+880 1700 000 000', link: 'tel:+8801700000000' },
  { icon: 'chat', label: 'Live Chat', value: 'Open quick guide assistant', link: '#chat' },
  { icon: 'partner', label: 'Partner Inquiries', value: 'partners@erpextra.com', link: 'mailto:partners@erpextra.com' },
]

const v = computed(() => props.values || {})
const contactCards = computed(() => {
  const list = v.value.contact_card
  const cards = Array.isArray(list) && list.length ? list : DEFAULT_CONTACT_CARDS
  // Hide the seeded placeholder number until a real one is configured in the CMS.
  return cards.filter((c) => String(c?.value || c?.link || '').replace(/\D/g, '') !== '8801700000000')
})

const queryType = ref('general')
const submitting = ref(false)
const showSuccess = ref(false)
const submittedMailtoUrl = ref('')
const errorMessage = ref('')

const form = ref({
  first_name: '',
  last_name: '',
  work_email: '',
  company: '',
  subject: '',
  message: '',
})

function setQuery(type) {
  queryType.value = type
}

function handleCardAction(item) {
  if (item.icon === 'chat' || item.link === '#' || item.link === '#chat') {
    window.dispatchEvent(new CustomEvent('erpextra-open-chat'))
  }
}

function handleExternalSelect(event) {
  const nextType = event?.detail?.queryType
  if (nextType && ['general', 'demo', 'support'].includes(nextType)) {
    queryType.value = nextType
  }
}

async function onSubmit(e) {
  e.preventDefault()
  errorMessage.value = ''
  submitting.value = true

  const formData = {
    query_type: queryType.value,
    ...form.value,
  }

  try {
    const message = await post(
      'erpextra_website.erpextra_website.doctype.contact_us.contact_us.create_contact_record',
      { data: formData }
    )
    if (message?.status === 'success') {
      submittedMailtoUrl.value = message?.mode === 'mailto' ? String(message.mailto_url || '') : ''
      showSuccess.value = true
    } else {
      throw new Error('Something went wrong. Please try again.')
    }
  } catch (err) {
    errorMessage.value = err.message || 'Unable to submit message right now.'
    submitting.value = false
  }
}

function resetForm() {
  showSuccess.value = false
  submittedMailtoUrl.value = ''
  errorMessage.value = ''
  submitting.value = false
  form.value = { first_name: '', last_name: '', work_email: '', company: '', subject: '', message: '' }
  queryType.value = 'general'
}

function applyIndustryQueryPrefill() {
  const rawIndustry = String(route.query?.industry || '').trim()
  const rawStage = String(route.query?.stage || '').trim()
  if (!rawIndustry && !rawStage) {
    prefilledIndustryLabel.value = ''
    return
  }

  const matched = rawIndustry
    ? allIndustries.value.find((i) => i.slug.toLowerCase() === rawIndustry.toLowerCase())
    : null
  const sectorLabel = matched?.title || (rawIndustry ? rawIndustry.replace(/-/g, ' ') : '')
  const combinedLabel =
    sectorLabel && rawStage ? `${sectorLabel} — ${rawStage}` : sectorLabel || rawStage

  prefilledIndustryLabel.value = combinedLabel
  queryType.value = 'demo'

  if (!form.value.subject || form.value.subject.startsWith('Demo Request — ')) {
    form.value.subject = `Demo Request — ${combinedLabel}`
  }
  if (!form.value.message) {
    form.value.message = rawStage
      ? `We would like to see a live walkthrough of "${rawStage}"${sectorLabel ? ` for ${sectorLabel}` : ''} in ERPExtra.`
      : `We would like to see ERPExtra configured for ${sectorLabel}.`
  }
}

onMounted(async () => {
  if (route.query?.topic === 'partner') {
    queryType.value = 'general'
    if (!form.value.subject) form.value.subject = 'Partnership Application Inquiry'
  }
  if (route.query?.industry || route.query?.stage) {
    applyIndustryQueryPrefill()
    if (route.query?.industry) {
      try {
        await ensureCatalog()
        applyIndustryQueryPrefill()
      } catch (_) {
        /* fallback label already applied */
      }
    }
  }
  window.addEventListener('erpextra-select-query', handleExternalSelect)
})

watch(
  () => [route.query?.industry, route.query?.stage],
  () => {
    applyIndustryQueryPrefill()
  }
)

onBeforeUnmount(() => {
  window.removeEventListener('erpextra-select-query', handleExternalSelect)
})
</script>

<template>
  <section class="erp-git-section" id="erpGetInTouch" data-no-motion>
    <div class="erp-git-container">
      <div class="erp-git-left" id="erpGitLeft">
        <div class="erp-git-left-intro">
          <span class="erp-git-kicker">DIRECT CHANNELS</span>
          <h2>Talk directly with our implementation architects.</h2>
          <p>Reach out by email, phone, or submit your project brief to schedule a tailored walkthrough.</p>
        </div>

        <div class="erp-git-contact-list">
          <div v-for="(item, idx) in contactCards" :key="idx" class="erp-git-contact-item">
            <div class="erp-git-contact-icon">
              <svg v-if="item.icon === 'email'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg>
              <svg v-else-if="item.icon === 'phone'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.81.36 1.6.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c1.21.34 2 .57 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              <svg v-else-if="item.icon === 'chat'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <svg v-else-if="item.icon === 'partner'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <circle cx="12" cy="12" r="10" />
              </svg>
            </div>
            <div class="erp-git-contact-body">
              <div class="erp-git-contact-label">{{ item.label }}</div>
              <div class="erp-git-contact-value">
                <button
                  v-if="item.icon === 'chat' || item.link === '#' || item.link === '#chat'"
                  type="button"
                  class="erp-git-chat-btn"
                  @click="handleCardAction(item)"
                >
                  {{ item.value }} →
                </button>
                <a v-else-if="item.link" :href="item.link">{{ item.value }}</a>
                <template v-else>{{ item.value }}</template>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="erp-git-form-card" id="erpGitForm">
        <div class="erp-git-form-header">
          <h3>Get in Touch</h3>
          <p>Fill in the form and our team will get back to you within 24 hours.</p>
        </div>

        <div class="erp-git-tabs" role="tablist" aria-label="Inquiry category">
          <button
            v-for="tab in ['general', 'demo', 'support']"
            :key="tab"
            type="button"
            role="tab"
            :aria-selected="queryType === tab"
            class="erp-git-tab"
            :class="{ active: queryType === tab }"
            @click="setQuery(tab)"
          >
            {{ tab === 'general' ? 'General Inquiry' : tab === 'demo' ? 'Request Demo' : 'Support' }}
          </button>
        </div>

        <div v-if="prefilledIndustryLabel && !showSuccess" class="erp-git-ind-banner" role="status">
          <span>
            Tailored inquiry for: <strong>{{ prefilledIndustryLabel }}</strong>
          </span>
          <button
            type="button"
            class="erp-git-ind-clear"
            @click="prefilledIndustryLabel = ''"
          >
            Dismiss
          </button>
        </div>

        <div v-show="!showSuccess" id="git-form-content">
          <form id="erp-contact-form" @submit="onSubmit">
            <div class="erp-git-form-row">
              <div class="erp-git-form-group">
                <label for="git-first">First Name <span class="required-dot">*</span></label>
                <input id="git-first" v-model="form.first_name" type="text" class="erp-git-input" placeholder="Rahim" required />
              </div>
              <div class="erp-git-form-group">
                <label for="git-last">Last Name <span class="required-dot">*</span></label>
                <input id="git-last" v-model="form.last_name" type="text" class="erp-git-input" placeholder="Khan" required />
              </div>
            </div>

            <div class="erp-git-form-row">
              <div class="erp-git-form-group">
                <label for="git-email">Work Email <span class="required-dot">*</span></label>
                <input id="git-email" v-model="form.work_email" type="email" class="erp-git-input" placeholder="rahim@company.com" required />
              </div>

              <div class="erp-git-form-group">
                <label for="git-company">Company</label>
                <input id="git-company" v-model="form.company" type="text" class="erp-git-input" placeholder="Your Company Ltd." />
              </div>
            </div>

            <div class="erp-git-form-group">
              <label for="git-subject">Subject <span class="required-dot">*</span></label>
              <input id="git-subject" v-model="form.subject" type="text" class="erp-git-input" placeholder="Project implementation, pricing, etc." required />
            </div>

            <div class="erp-git-form-group">
              <label for="git-message">Message <span class="required-dot">*</span></label>
              <textarea id="git-message" v-model="form.message" class="erp-git-textarea" placeholder="Tell us how we can help..." required></textarea>
            </div>

            <p v-if="errorMessage" class="erp-git-error" role="alert">{{ errorMessage }}</p>

            <button type="submit" class="erp-git-submit-btn" id="git-submit-btn" :disabled="submitting">
              <span class="btn-text">{{ submitting ? 'Sending...' : 'Send Message →' }}</span>
            </button>

            <p class="erp-git-privacy">
              By submitting, you agree to our <RouterLink to="/privacy-policy">Privacy Policy</RouterLink>. No spam — ever.
            </p>
          </form>
        </div>

        <div v-show="showSuccess" id="git-success-msg" class="erp-git-success">
          <div class="erp-git-success-mark" aria-hidden="true">✓</div>
          <h3>{{ submittedMailtoUrl ? 'Email Draft Ready' : 'Message Sent' }}</h3>
          <p v-if="submittedMailtoUrl">
            Your inquiry has been prepared in your email app—click send there, or
            <a :href="submittedMailtoUrl">open the pre-filled email</a> directly.
          </p>
          <p v-else>Thank you for reaching out. Our team will respond within 24 hours.</p>
          <button type="button" class="erp-git-reset-btn" @click="resetForm">Send Another</button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-git-section {
  background: var(--erp-bg) !important;
  padding: clamp(56px, 7vw, 96px) 0 !important;
}

.erp-git-container {
  display: grid;
  grid-template-columns: minmax(260px, 0.42fr) minmax(0, 0.58fr);
  gap: clamp(28px, 4vw, 56px);
  align-items: start;
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: 0 clamp(20px, 3.5vw, 48px);
}

.erp-git-kicker {
  display: block;
  margin-bottom: 10px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-git-left {
  min-width: 0;
}

.erp-git-left-intro h2 {
  margin: 0 0 12px;
  font-family: var(--erp-font-display);
  font-size: clamp(1.65rem, 2.8vw, 2.3rem);
  font-weight: 700;
  letter-spacing: -0.035em;
}

.erp-git-left-intro p {
  margin: 0 0 28px;
  color: var(--erp-text-soft);
  font-size: 0.94rem;
  line-height: 1.65;
}

.erp-git-contact-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  overflow: hidden;
  background: var(--erp-border);
}

.erp-git-contact-item {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 14px;
  padding: 18px 20px !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: var(--erp-bg-alt) !important;
}

.erp-git-contact-body {
  min-width: 0;
  flex: 1;
}

.erp-git-contact-icon {
  display: grid;
  width: 38px;
  height: 38px;
  flex: none;
  place-items: center;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-accent);
}

.erp-git-contact-icon svg {
  width: 18px;
  height: 18px;
}

.erp-git-contact-label {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.66rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.erp-git-contact-value {
  margin-top: 2px;
  color: var(--erp-text);
  font-size: 0.9rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.erp-git-contact-value a,
.erp-git-chat-btn {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--erp-text);
  cursor: pointer;
  text-decoration: none;
  font-weight: 600;
  transition: color 0.18s ease;
}

.erp-git-contact-value a:hover,
.erp-git-chat-btn:hover {
  color: var(--erp-accent);
}

.erp-git-form-card {
  min-width: 0;
  padding: clamp(24px, 3.2vw, 40px) !important;
  border: 1px solid var(--erp-border-2) !important;
  border-radius: var(--erp-radius-lg) !important;
  background: var(--erp-surface) !important;
  box-shadow: none !important;
}

.erp-git-form-header {
  margin: 0 0 22px !important;
  text-align: left !important;
}

.erp-git-form-header h3 {
  margin: 0 0 6px !important;
  font-family: var(--erp-font-display) !important;
  font-size: 1.55rem !important;
  font-weight: 700 !important;
}

.erp-git-form-header p {
  margin: 0 !important;
  color: var(--erp-text-soft) !important;
  font-size: 0.88rem;
}

.erp-git-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 22px;
  padding: 4px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
}

.erp-git-tab {
  flex: 1 1 110px;
  padding: 9px 12px;
  border: 0 !important;
  border-radius: var(--erp-radius-sm) !important;
  background: transparent !important;
  color: var(--erp-text-soft) !important;
  cursor: pointer;
  font-size: 0.82rem;
  font-weight: 600;
  transition: background 0.18s ease, color 0.18s ease;
}

.erp-git-tab.active {
  background: var(--erp-accent) !important;
  color: var(--erp-on-accent) !important;
}

.erp-git-form-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.erp-git-form-group {
  margin-bottom: 14px;
}

.erp-git-form-group label {
  display: block;
  margin-bottom: 6px;
  color: var(--erp-text-soft);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 600;
}

.required-dot {
  color: var(--erp-accent);
}

.erp-git-input,
.erp-git-textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 11px 14px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-size: 0.9rem;
  transition: border-color 0.2s ease;
}

.erp-git-textarea {
  min-height: 118px;
  resize: vertical;
}

.erp-git-input:focus,
.erp-git-textarea:focus {
  outline: none;
  border-color: var(--erp-accent);
}

.erp-git-error {
  margin: 0 0 12px;
  color: var(--erp-error);
  font-size: 0.82rem;
  font-weight: 600;
}

.erp-git-submit-btn {
  display: inline-flex;
  width: 100%;
  align-items: center;
  justify-content: center;
  padding: 13px 20px;
  border: 1px solid var(--erp-accent) !important;
  border-radius: var(--erp-radius-md);
  background: var(--erp-accent) !important;
  color: var(--erp-on-accent) !important;
  cursor: pointer;
  font-size: 0.92rem;
  font-weight: 700;
  box-shadow: none !important;
}

.erp-git-submit-btn::after {
  display: none !important;
}

.erp-git-submit-btn:hover:not(:disabled) {
  background: var(--erp-accent-hover) !important;
}

.erp-git-submit-btn:disabled {
  opacity: 0.55;
  cursor: default;
}

.erp-git-privacy {
  margin: 12px 0 0;
  color: var(--erp-text-faint);
  font-size: 0.78rem;
  text-align: center;
}

.erp-git-privacy a {
  color: var(--erp-text-soft);
  text-decoration: underline;
}

.erp-git-success {
  text-align: center;
  padding: 36px 16px;
}

.erp-git-success-mark {
  display: inline-grid;
  width: 48px;
  height: 48px;
  place-items: center;
  margin-bottom: 16px;
  border: 1px solid var(--erp-accent);
  border-radius: 50%;
  background: var(--erp-tag-bg);
  color: var(--erp-accent);
  font-size: 1.4rem;
}

.erp-git-success h3 {
  margin: 0 0 8px;
  font-family: var(--erp-font-display);
  font-size: 1.5rem;
}

.erp-git-success p {
  margin: 0 0 22px;
  color: var(--erp-text-soft);
  font-size: 0.9rem;
}

.erp-git-reset-btn {
  padding: 10px 20px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  cursor: pointer;
  font-weight: 600;
}

.erp-git-ind-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--erp-tag-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-size: var(--text-sm);
}

.erp-git-ind-banner strong {
  color: var(--erp-text);
  font-weight: 600;
}

.erp-git-ind-clear {
  padding: 2px var(--space-2);
  border: 1px solid var(--erp-tag-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  cursor: pointer;
}

.erp-git-ind-clear:hover {
  color: var(--erp-text);
}

@media (max-width: 920px) {
  .erp-git-container {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 560px) {
  .erp-git-form-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
