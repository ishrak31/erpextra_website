<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const failed = ref(new Set())

function markFailed(src) {
  if (!src || failed.value.has(src)) return
  const next = new Set(failed.value)
  next.add(src)
  failed.value = next
}

const DEFAULT_LOGOS = [
  { logo_name: 'ACME Corp', logo_image: '' },
  { logo_name: 'GlobalTex', logo_image: '' },
  { logo_name: 'MediCare+', logo_image: '' },
  { logo_name: 'AgriPro', logo_image: '' },
  { logo_name: 'UrbanMall', logo_image: '' },
  { logo_name: 'BuildRight', logo_image: '' },
  { logo_name: 'AutoNation', logo_image: '' },
  { logo_name: 'FreshFarm', logo_image: '' },
  { logo_name: 'TechDist', logo_image: '' },
  { logo_name: 'HotelPeak', logo_image: '' },
]

const v = computed(() => props.values || {})
const logos = computed(() => {
  const list = v.value.logos_section
  return Array.isArray(list) && list.length ? list : DEFAULT_LOGOS
})
const tickerLoops = [0, 1]
</script>

<template>
  <section id="erpClientTrust" class="erp-ct-section">
    <div class="erp-ct-container">
      <div class="erp-ct-header">
        <p class="erp-ct-title">
          {{ v.title || 'Trusted by 300+ businesses across local and regional markets' }}
        </p>
      </div>

      <div class="erp-ct-ticker">
        <div class="erp-ct-track">
          <template v-for="loop in tickerLoops" :key="loop">
            <div v-for="(logo, idx) in logos" :key="`${loop}-${idx}`" class="erp-ct-logo-item">
              <img
                v-if="logo.logo_image && !failed.has(logo.logo_image)"
                class="erp-ct-logo-img"
                :src="logo.logo_image"
                :alt="logo.logo_name || 'Client logo'"
                @error="markFailed(logo.logo_image)"
              />
              <span v-else class="erp-ct-logo-ph">{{ logo.logo_name || 'Client' }}</span>
            </div>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-ct-section {
  background: var(--erp-bg);
  padding: var(--space-12) 0;
  overflow: hidden;
}

.erp-ct-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}

.erp-ct-header {
  margin-bottom: var(--space-6);
  text-align: left;
}

.erp-ct-title {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  font-weight: 500;
}

.erp-ct-ticker {
  position: relative;
  overflow: hidden;
  border-top: 1px solid var(--erp-border);
  border-bottom: 1px solid var(--erp-border);
  padding: var(--space-6) 0;
  mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
}

.erp-ct-track {
  display: flex;
  align-items: center;
  width: max-content;
  gap: var(--space-12);
  animation: erp-ticker-scroll 34s linear infinite;
}

.erp-ct-ticker:hover .erp-ct-track {
  animation-play-state: paused;
}

.erp-ct-logo-item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 112px;
  height: 44px;
}

.erp-ct-logo-img {
  max-height: 28px;
  max-width: 128px;
  object-fit: contain;
  filter: grayscale(1);
  opacity: 0.72;
  transition: opacity var(--erp-dur-fast) var(--erp-ease-out), filter var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ct-logo-item:hover .erp-ct-logo-img {
  filter: grayscale(0);
  opacity: 1;
}

.erp-ct-logo-ph {
  color: var(--erp-text-faint);
  font-size: var(--text-base);
  font-weight: 600;
  letter-spacing: -0.015em;
  white-space: nowrap;
}

@keyframes erp-ticker-scroll {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(-50%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-ct-track {
    animation: none;
    flex-wrap: wrap;
    width: auto;
    gap: var(--space-6);
  }
}
</style>
