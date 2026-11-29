<script setup>
import { computed } from 'vue'

const props = defineProps({
  brandName: { type: String, default: 'ERPEXTRA' },
  size: {
    type: String,
    default: 'md',
    validator: (value) => ['xs', 'sm', 'md', 'lg'].includes(value),
  },
  showWordmark: { type: Boolean, default: true },
  badge: { type: Boolean, default: false },
  interactive: { type: Boolean, default: true },
})

const baseUrl = import.meta.env.BASE_URL || '/'
const badgeSrc = `${baseUrl}images/erpextra-logo-badge.png`
const lightSrc = `${baseUrl}images/erpextra-logo-light.png`
const darkSrc = `${baseUrl}images/erpextra-logo-dark.png`

const MARK_SIZES = { xs: 24, sm: 28, md: 32, lg: 36 }
const markPx = computed(() => MARK_SIZES[props.size] || 32)

const cleanBrand = computed(() => String(props.brandName || 'ERPEXTRA').trim() || 'ERPEXTRA')
const brandShort = computed(() => cleanBrand.value.slice(0, 3))
const brandRest = computed(() => cleanBrand.value.slice(3))
</script>

<template>
  <span
    class="erp-brand-logo"
    :class="[
      `erp-brand-logo--${size}`,
      { 'erp-brand-logo--interactive': interactive },
    ]"
  >
    <span class="erp-brand-logo__mark" aria-hidden="true">
      <img
        v-if="badge"
        :src="badgeSrc"
        alt=""
        :width="markPx"
        :height="markPx"
        class="erp-brand-logo__img"
        decoding="async"
      />
      <template v-else>
        <img
          :src="lightSrc"
          alt=""
          :width="markPx"
          :height="markPx"
          class="erp-brand-logo__img erp-brand-logo__img--light"
          decoding="async"
        />
        <img
          :src="darkSrc"
          alt=""
          :width="markPx"
          :height="markPx"
          class="erp-brand-logo__img erp-brand-logo__img--dark"
          decoding="async"
        />
      </template>
    </span>

    <span v-if="showWordmark" class="erp-brand-logo__wordmark">
      <span class="erp-brand-logo__primary">{{ brandShort }}</span><span v-if="brandRest" class="erp-brand-logo__secondary">{{ brandRest }}</span>
    </span>
  </span>
</template>

<style scoped>
.erp-brand-logo {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--erp-text);
  line-height: 1;
  user-select: none;
}

.erp-brand-logo--lg {
  gap: var(--space-3);
}

.erp-brand-logo__mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  transition: transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-brand-logo--xs .erp-brand-logo__mark {
  width: 24px;
  height: 24px;
}

.erp-brand-logo--sm .erp-brand-logo__mark {
  width: 28px;
  height: 28px;
}

.erp-brand-logo--lg .erp-brand-logo__mark {
  width: 36px;
  height: 36px;
}

.erp-brand-logo__img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.erp-brand-logo__img--dark {
  display: none;
}

.erp-brand-logo__img--light {
  display: block;
}

:global([data-erp-theme='dark']) .erp-brand-logo__img--light {
  display: none;
}

:global([data-erp-theme='dark']) .erp-brand-logo__img--dark {
  display: block;
}

.erp-brand-logo__wordmark {
  display: inline-flex;
  align-items: baseline;
  font-family: var(--erp-font-display);
  font-size: 1.0625rem;
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: 1;
  white-space: nowrap;
}

.erp-brand-logo--xs .erp-brand-logo__wordmark {
  font-size: var(--text-sm);
}

.erp-brand-logo--sm .erp-brand-logo__wordmark {
  font-size: 0.9375rem;
}

.erp-brand-logo--lg .erp-brand-logo__wordmark {
  font-size: var(--text-lg);
}

.erp-brand-logo__primary {
  color: var(--erp-accent);
  font-weight: 700;
}

:global([data-erp-theme='dark']) .erp-brand-logo__primary {
  color: #ffffff;
}

.erp-brand-logo__secondary {
  color: var(--erp-text);
  font-weight: 600;
}

:global([data-erp-theme='dark']) .erp-brand-logo__secondary {
  color: var(--erp-accent-mint);
}

.erp-brand-logo--interactive:hover .erp-brand-logo__mark,
a:hover .erp-brand-logo--interactive .erp-brand-logo__mark {
  transform: scale(1.03);
}

@media (prefers-reduced-motion: reduce) {
  .erp-brand-logo__mark {
    transition: none;
  }

  .erp-brand-logo--interactive:hover .erp-brand-logo__mark,
  a:hover .erp-brand-logo--interactive .erp-brand-logo__mark {
    transform: none;
  }
}
</style>
