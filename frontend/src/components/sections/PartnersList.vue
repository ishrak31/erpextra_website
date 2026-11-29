<script setup>
import { computed } from 'vue'
import { personInitials } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const PARTNER_TYPES = ['Gold Partner', 'Silver Partner', 'Regional Partner']

const DEFAULT_CARDS = [
  { partner_type: 'Gold Partner', partner_name: 'SynergyX Technologies', partner_desc: 'ERP Implementation · Digital Transformation', partner_logo: 'SX', partner_location: 'Dhaka, Bangladesh' },
  { partner_type: 'Gold Partner', partner_name: 'TechCore Consulting', partner_desc: 'Enterprise Systems · Process Optimization', partner_logo: 'TC', partner_location: 'Mumbai, India' },
  { partner_type: 'Gold Partner', partner_name: 'Argon Solutions FZCO', partner_desc: 'ERP Deployment · Manufacturing Solutions', partner_logo: 'AS', partner_location: 'Dubai, UAE' },
  { partner_type: 'Gold Partner', partner_name: 'InnoVenture Sdn Bhd', partner_desc: 'Retail & Distribution ERP', partner_logo: 'IV', partner_location: 'Kuala Lumpur, Malaysia' },
  { partner_type: 'Silver Partner', partner_name: 'NexSolve IT', partner_desc: 'Healthcare & Hospital ERP', partner_logo: 'NS', partner_location: 'Chittagong, Bangladesh' },
  { partner_type: 'Silver Partner', partner_name: 'BridgeIT Solutions', partner_desc: 'SME & Mid-Market ERP', partner_logo: 'BI', partner_location: 'Colombo, Sri Lanka' },
  { partner_type: 'Silver Partner', partner_name: 'DataEvolve Systems', partner_desc: 'Analytics & Reporting Integration', partner_logo: 'DE', partner_location: 'Singapore' },
  { partner_type: 'Silver Partner', partner_name: 'CloudFirst Technologies', partner_desc: 'Cloud Migration · Infrastructure', partner_logo: 'CF', partner_location: 'Kathmandu, Nepal' },
  { partner_type: 'Silver Partner', partner_name: 'QualDev Pakistan', partner_desc: 'Manufacturing & Textile ERP', partner_logo: 'QD', partner_location: 'Lahore, Pakistan' },
  { partner_type: 'Silver Partner', partner_name: 'OmniBuilt Digitals', partner_desc: 'Real Estate & Construction ERP', partner_logo: 'OB', partner_location: 'Dhaka, Bangladesh' },
  { partner_type: 'Regional Partner', partner_name: 'RetailAxis BD', partner_desc: 'Retail & POS Specialist', partner_logo: 'RA', partner_location: 'Sylhet, Bangladesh' },
  { partner_type: 'Regional Partner', partner_name: 'AgroDigital Solutions', partner_desc: 'Agro & Food Processing', partner_logo: 'AG', partner_location: 'Rajshahi, Bangladesh' },
  { partner_type: 'Regional Partner', partner_name: 'MedaERP Iraq', partner_desc: 'Healthcare Systems', partner_logo: 'ME', partner_location: 'Baghdad, Iraq' },
  { partner_type: 'Regional Partner', partner_name: 'VietNet ERP', partner_desc: 'Manufacturing & Export', partner_logo: 'VN', partner_location: 'Ho Chi Minh City, Vietnam' },
  { partner_type: 'Regional Partner', partner_name: 'HospTech ME', partner_desc: 'Hospitality & Tourism ERP', partner_logo: 'HO', partner_location: 'Muscat, Oman' },
  { partner_type: 'Regional Partner', partner_name: 'UniKey Systems', partner_desc: 'Education & Services ERP', partner_logo: 'UK', partner_location: 'London, UK' },
]

const v = computed(() => props.values || {})
const cards = computed(() => {
  const list = v.value.card
  return Array.isArray(list) && list.length ? list : DEFAULT_CARDS
})

const cardsHaveTypes = computed(() => cards.value.some((c) => c.partner_type))
const sectionType = computed(() => String(v.value.partner_type || '').replace(' Partners', ' Partner'))

const groups = computed(() => {
  return PARTNER_TYPES.map((typeName) => {
    let group = []
    if (cardsHaveTypes.value) {
      group = cards.value.filter((c) => c.partner_type === typeName)
    } else if (sectionType.value && typeName === sectionType.value) {
      group = cards.value
    }
    const variant = typeName === 'Gold Partner' ? 'gold' : typeName === 'Silver Partner' ? 'silver' : 'regional'
    return { typeName, group, variant }
  }).filter((g) => g.group.length > 0)
})

function isLogoImage(logo) {
  return logo && String(logo).startsWith('/')
}
</script>

<template>
  <section class="erp-pl-section" id="erpPartnersList">
    <div class="erp-pl-container">
      <div v-for="g in groups" :key="g.typeName" class="erp-pl-group">
        <div class="erp-pl-group-title">
          <span class="erp-pl-badge" :class="g.variant">
            {{ g.typeName.replace('Partner', 'Partners') }}
          </span>
          <span class="erp-pl-group-count">{{ g.group.length }} certified firms</span>
        </div>

        <div class="erp-pl-grid">
          <article v-for="(item, idx) in g.group" :key="idx" class="erp-pl-card" :class="g.variant">
            <div class="erp-pl-logo" :class="g.variant">
              <img v-if="isLogoImage(item.partner_logo)" :src="item.partner_logo" :alt="item.partner_name" />
              <template v-else-if="item.partner_logo">{{ item.partner_logo }}</template>
              <template v-else>{{ personInitials(item.partner_name, 'A') }}</template>
            </div>
            <div class="erp-pl-info">
              <div class="erp-pl-name">{{ item.partner_name || 'Partner Name' }}</div>
              <div class="erp-pl-spec">{{ item.partner_desc || 'Partner specialization' }}</div>
            </div>
            <div v-if="item.partner_location" class="erp-pl-loc">
              {{ item.partner_location }}
            </div>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-pl-section {
  background: var(--erp-bg-alt) !important;
  border-top: 1px solid var(--erp-border);
  border-bottom: 1px solid var(--erp-border);
  padding: clamp(56px, 7vw, 96px) 0 !important;
}

.erp-pl-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: 0 clamp(20px, 3.5vw, 48px);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 44px;
}

.erp-pl-group-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 14px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--erp-border);
}

.erp-pl-badge {
  padding: 4px 12px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--erp-text);
}

.erp-pl-badge.gold {
  border-color: var(--erp-accent);
  background: var(--erp-tag-bg);
  color: var(--erp-accent);
}

.erp-pl-group-count {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
}

.erp-pl-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 1px !important;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  overflow: hidden;
  background: var(--erp-border);
}

.erp-pl-card {
  display: flex !important;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center !important;
  gap: 14px !important;
  padding: 16px 20px !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: var(--erp-surface) !important;
  box-shadow: none !important;
}

.erp-pl-card:last-child:nth-child(odd) {
  grid-column: 1 / -1;
}

.erp-pl-card:hover {
  background: var(--erp-surface-2) !important;
  transform: none !important;
}

.erp-pl-logo {
  display: grid;
  width: 40px;
  height: 40px;
  flex: none;
  place-items: center;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-family: var(--erp-font-mono);
  font-size: 0.74rem;
  font-weight: 700;
}

.erp-pl-logo.gold {
  border-color: var(--erp-accent);
  color: var(--erp-accent);
}

.erp-pl-logo img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.erp-pl-info {
  min-width: 0;
  flex: 1;
}

.erp-pl-name {
  color: var(--erp-text);
  font-family: var(--erp-font-display);
  font-size: 1rem;
  font-weight: 700;
}

.erp-pl-spec {
  margin-top: 2px;
  color: var(--erp-text-soft);
  font-size: 0.8rem;
}

.erp-pl-loc {
  flex: none;
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.68rem;
  text-align: right;
}

@media (max-width: 820px) {
  .erp-pl-grid {
    grid-template-columns: minmax(0, 1fr) !important;
  }

  .erp-pl-card:last-child:nth-child(odd) {
    grid-column: auto;
  }
}
</style>
