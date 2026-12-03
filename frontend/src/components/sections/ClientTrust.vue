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
  { logo_name: 'Milano', logo_image: '/files/Milano Letter Head.png' },
  { logo_name: 'Madina Group', logo_image: '/files/madina_himagar.png' },
  { logo_name: 'Red Coal', logo_image: '/files/red_coal.png' },
  { logo_name: 'Marco Polo', logo_image: '/files/MarcoPolo Letter Head.png' },
]

const v = computed(() => props.values || {})
const logos = computed(() => {
  const list = v.value.logos_section
  return Array.isArray(list) && list.length ? list : DEFAULT_LOGOS
})
const tickerLoops = [0, 1, 2, 3]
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
            <div class="erp-ct-logo-set" :aria-hidden="loop > 0 ? 'true' : undefined">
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
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
  mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
}

.erp-ct-track {
  display: flex;
  align-items: center;
  width: max-content;
  animation: erp-ticker-scroll 46s linear infinite;
}

.erp-ct-ticker:hover .erp-ct-track {
  animation-play-state: paused;
}

.erp-ct-logo-set {
  display: flex;
  align-items: center;
  gap: clamp(2rem, 5vw, var(--space-12));
  padding-inline-end: clamp(2rem, 5vw, var(--space-12));
}

.erp-ct-logo-item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: clamp(96px, 11vw, 128px);
  height: 44px;
  flex: none;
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
    transform: translateX(-25%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-ct-track {
    animation: none;
    width: auto;
  }

  .erp-ct-logo-set {
    display: none;
    flex-wrap: wrap;
    justify-content: center;
    width: 100%;
    padding: 0;
  }

  .erp-ct-logo-set:first-child {
    display: flex;
  }
}
</style>
