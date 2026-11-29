<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, ArrowUp, ArrowUpRight } from 'lucide-vue-next'
import BrandLogo from '@/components/BrandLogo.vue'
import UiButton from '@/components/ui/UiButton.vue'

const props = defineProps({
  shell: {
    type: Object,
    default: () => ({}),
  },
})

const footer = computed(() => props.shell.footer || {})
const navbar = computed(() => props.shell.navbar || {})

const footerItems = computed(() =>
  Array.isArray(props.shell.footer_items) ? props.shell.footer_items : []
)

const brandName = computed(
  () => footer.value.company_name || navbar.value.brand_name || 'ERPEXTRA'
)

const lightFooterLogo = computed(
  () =>
    footer.value.light_theme_logo ||
    footer.value.dark_theme_logo ||
    footer.value.erpextra_logo ||
    navbar.value.light_mode_log ||
    navbar.value.dark_mode_log ||
    navbar.value.erpextra_logo ||
    ''
)

const darkFooterLogo = computed(
  () =>
    footer.value.dark_theme_logo ||
    footer.value.light_theme_logo ||
    footer.value.erpextra_logo ||
    navbar.value.dark_mode_log ||
    navbar.value.light_mode_log ||
    navbar.value.erpextra_logo ||
    ''
)

const shortDescription = computed(
  () =>
    footer.value.short_description ||
    'Unified enterprise operations across accounting, inventory, procurement, sales, and workforce management.'
)

const companyEmail = computed(
  () => footer.value.company_email || 'info@erpextra.com'
)

const companyPhone = computed(
  () => footer.value.company_phone_number || ''
)

const showPhone = computed(() => {
  const digits = String(companyPhone.value).replace(/\D/g, '')
  return Boolean(digits) && digits !== '8801700000000'
})

const privacyUrl = computed(
  () => footer.value.privacy_policy_url || '/privacy-policy'
)

const termsUrl = computed(
  () => footer.value.terms_of_service_url || ''
)

const showTerms = computed(() => {
  const url = String(termsUrl.value || '').trim()
  return Boolean(url) && url !== '#'
})

const demoText = computed(
  () => navbar.value.demo_text || 'Request Demo'
)

const demoUrl = computed(
  () => navbar.value.demo_url || '/request-a-demo'
)

const copyrightMessage = computed(
  () =>
    footer.value.copyright_message ||
    `© ${new Date().getFullYear()} ${brandName.value}. All rights reserved.`
)

const phoneHref = computed(
  () => `tel:${String(companyPhone.value).replace(/\s+/g, '')}`
)

const columns = computed(() => {
  const order = []
  const grouped = new Map()

  for (const item of footerItems.value) {
    const label = item.parent_label || 'Links'
    if (!grouped.has(label)) {
      grouped.set(label, [])
      order.push(label)
    }
    grouped.get(label).push(item)
  }

  return order.map((label) => ({
    label,
    items: grouped.get(label),
  }))
})

function isInternal(url) {
  return typeof url === 'string' && url.startsWith('/') && !url.startsWith('//')
}

function scrollToTop() {
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}
</script>

<template>
  <footer class="erp-footer" data-no-motion>
    <div class="erp-footer__container">
      <div class="erp-footer__grid" :style="{ '--footer-link-cols': Math.max(columns.length, 1) }">
        <div class="erp-footer__brand">
          <RouterLink to="/" class="erp-footer__brand-lockup" :aria-label="`${brandName} home`">
            <template v-if="lightFooterLogo || darkFooterLogo">
              <img
                v-if="lightFooterLogo"
                :src="lightFooterLogo"
                :alt="brandName"
                class="erp-footer__logo erp-footer__logo--light"
                height="36"
                decoding="async"
              />
              <img
                v-if="darkFooterLogo"
                :src="darkFooterLogo"
                :alt="brandName"
                class="erp-footer__logo erp-footer__logo--dark"
                height="36"
                decoding="async"
              />
            </template>
            <BrandLogo v-else :brand-name="brandName" size="lg" />
          </RouterLink>

          <p class="erp-footer__description">{{ shortDescription }}</p>
        </div>

        <div
          v-for="column in columns"
          :key="column.label"
          class="erp-footer__column"
        >
          <h3 class="erp-footer__heading">{{ column.label }}</h3>
          <ul class="erp-footer__links">
            <li v-for="item in column.items" :key="column.label + item.url + item.label">
              <RouterLink v-if="isInternal(item.url)" :to="item.url" class="erp-footer__link">
                <span>{{ item.label }}</span>
                <ArrowUpRight :size="14" class="erp-footer__arrow" aria-hidden="true" />
              </RouterLink>
              <a v-else :href="item.url" class="erp-footer__link">
                <span>{{ item.label }}</span>
                <ArrowUpRight :size="14" class="erp-footer__arrow" aria-hidden="true" />
              </a>
            </li>
          </ul>
        </div>

        <div class="erp-footer__column erp-footer__connect">
          <h3 class="erp-footer__heading">Connect</h3>

          <div class="erp-footer__contact-list">
            <a :href="`mailto:${companyEmail}`" class="erp-footer__contact-item">
              <span class="erp-footer__contact-label">Email</span>
              <span class="erp-footer__contact-val">{{ companyEmail }}</span>
            </a>

            <a v-if="showPhone" :href="phoneHref" class="erp-footer__contact-item">
              <span class="erp-footer__contact-label">Phone</span>
              <span class="erp-footer__contact-val">{{ companyPhone }}</span>
            </a>
          </div>

          <div class="erp-footer__cta-wrap">
            <UiButton
              variant="primary"
              :to="isInternal(demoUrl) ? demoUrl : null"
              :href="!isInternal(demoUrl) ? demoUrl : ''"
            >
              <span>{{ demoText }}</span>
              <ArrowRight :size="16" aria-hidden="true" />
            </UiButton>
          </div>
        </div>
      </div>

      <div class="erp-footer__bottom">
        <div class="erp-footer__copyright">
          {{ copyrightMessage }}
        </div>

        <div class="erp-footer__bottom-right">
          <div class="erp-footer__legal">
            <RouterLink v-if="isInternal(privacyUrl)" :to="privacyUrl">Privacy Policy</RouterLink>
            <a v-else :href="privacyUrl">Privacy Policy</a>

            <RouterLink v-if="showTerms && isInternal(termsUrl)" :to="termsUrl">Terms of Service</RouterLink>
            <a v-else-if="showTerms" :href="termsUrl">Terms of Service</a>
          </div>

          <button type="button" class="erp-footer__top-btn" @click="scrollToTop">
            <span>Back to top</span>
            <ArrowUp :size="14" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.erp-footer {
  border-top: 1px solid var(--erp-border);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-family: var(--erp-font-body);
}

.erp-footer__container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--space-16) var(--space-8) var(--space-8);
}

.erp-footer__grid {
  display: grid;
  grid-template-columns: minmax(220px, 1.3fr) repeat(var(--footer-link-cols, 2), minmax(140px, 1fr)) minmax(200px, 1fr);
  gap: var(--space-10) var(--space-8);
  padding-bottom: var(--space-12);
  border-bottom: 1px solid var(--erp-border);
}

.erp-footer__brand,
.erp-footer__column {
  min-width: 0;
}

.erp-footer__brand-lockup {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  text-decoration: none;
  margin-bottom: var(--space-4);
}

.erp-footer__logo {
  max-height: 36px;
  width: auto;
  display: block;
}

.erp-footer__logo--dark {
  display: none;
}

:global([data-erp-theme='dark']) .erp-footer__logo--light {
  display: none;
}

:global([data-erp-theme='dark']) .erp-footer__logo--dark {
  display: block;
}

.erp-footer__description {
  max-width: 34ch;
  margin: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.erp-footer__heading {
  margin: 0 0 var(--space-4);
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.erp-footer__links {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.erp-footer__link {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  min-height: 44px;
  padding: 0 var(--space-1);
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  font-weight: 500;
  text-decoration: none;
  transition: color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-footer__arrow {
  opacity: 0;
  color: var(--erp-accent-2);
  transition:
    opacity var(--erp-dur-fast) var(--erp-ease-out),
    transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-footer__link:hover {
  color: var(--erp-text);
}

.erp-footer__link:hover .erp-footer__arrow {
  opacity: 1;
  transform: translate(2px, -2px);
}

.erp-footer__contact-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
  margin-bottom: var(--space-6);
}

.erp-footer__contact-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-height: 44px;
  justify-content: center;
  text-decoration: none;
}

.erp-footer__contact-label {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-weight: 500;
}

.erp-footer__contact-val {
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
  word-break: break-word;
}

.erp-footer__contact-item:hover .erp-footer__contact-val {
  color: var(--erp-accent-2);
}

.erp-footer__cta-wrap {
  display: flex;
}

.erp-footer__bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding-top: var(--space-6);
}

.erp-footer__copyright {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

.erp-footer__bottom-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
}

.erp-footer__legal {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
}

.erp-footer__legal a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
  text-decoration: none;
}

.erp-footer__legal a:hover {
  color: var(--erp-text);
}

.erp-footer__top-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 44px;
  padding: 0 var(--space-4);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-footer__top-btn:hover {
  border-color: var(--erp-border-2);
  color: var(--erp-text);
}

@media (max-width: 900px) {
  .erp-footer__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .erp-footer__brand {
    grid-column: 1 / -1;
  }
}

@media (max-width: 768px) {
  .erp-footer__container {
    padding: var(--space-12) var(--space-4) var(--space-6);
  }
}

@media (max-width: 560px) {
  .erp-footer__grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-footer__link,
  .erp-footer__arrow,
  .erp-footer__top-btn {
    transition: none;
  }
}
</style>
