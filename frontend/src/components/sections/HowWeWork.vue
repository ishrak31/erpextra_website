<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowRight } from 'lucide-vue-next'
import { gsap } from 'gsap'
import { registerScrollTrigger } from '@/lib/scrollTriggerRegistry'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSectionHeader from '@/components/ui/UiSectionHeader.vue'
import { formatStepNum, isInternalRoute, normalizeInternalUrl } from './sectionHelpers.js'

gsap.registerPlugin(ScrollTrigger)
registerScrollTrigger(ScrollTrigger)

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const DEFAULT_STEPS = [
  { step_num: '01', step_title: 'Discovery & Analysis', step_desc: 'Audit existing processes, chart of accounts structure, and departmental reporting requirements before configuration.', step_image: '' },
  { step_num: '02', step_title: 'GAP & BRD Alignment', step_desc: 'Separate standard ERP modules from documented custom business logic with clear sign-off criteria.', step_image: '' },
  { step_num: '03', step_title: 'Design & Prototype', step_desc: 'Review configured screens, print templates, and approval workflows with key department stakeholders.', step_image: '' },
  { step_num: '04', step_title: 'Configuration & Build', step_desc: 'Implement workflows, custom fields, and third-party API connectors across structured weekly sprints.', step_image: '' },
  { step_num: '05', step_title: 'Testing & UAT', step_desc: 'Validate real transaction scenarios, role permissions, and financial statements alongside your end users.', step_image: '' },
  { step_num: '06', step_title: 'Go-Live & Support', step_desc: 'Migrate verified opening balances, train operators, and run post-launch hypercare with dedicated architects.', step_image: '' },
]

const v = computed(() => props.values || {})
const steps = computed(() => {
  const list = v.value.steps
  return Array.isArray(list) && list.length ? list : DEFAULT_STEPS
})
const showFooter = computed(() => v.value.full_process_text || v.value.full_process_url)
const footerHref = computed(() => normalizeInternalUrl(v.value.full_process_url) || '/how-we-work')

const stageRef = ref(null)
const failedImages = ref(new Set())
let media
let refreshTimer
let disposed = false

function useImage(step) {
  const src = step?.step_image
  return Boolean(src) && !failedImages.value.has(src)
}

function markFailed(src) {
  if (!src || failedImages.value.has(src)) return
  const next = new Set(failedImages.value)
  next.add(src)
  failedImages.value = next
}

function stepNumber(step, idx) {
  return formatStepNum(step.step_num, idx)
}

function progressWidth(idx) {
  return `${((idx + 1) / Math.max(steps.value.length, 1)) * 100}%`
}

function stepArt(index) {
  const u = `hww-${index}`
  const defs = `
    <defs>
      <style>
        @keyframes ${u}-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes ${u}-orbit { to { transform: rotate(360deg); } }
        @keyframes ${u}-pulse { 0%, 100% { opacity: .45; } 50% { opacity: 1; } }
        @keyframes ${u}-draw { 0% { stroke-dashoffset: 64; opacity: .3; } 65%, 100% { stroke-dashoffset: 0; opacity: 1; } }
        .${u}-float { animation: ${u}-float 4.2s ease-in-out infinite; }
        .${u}-orbit { transform-box: fill-box; transform-origin: center; animation: ${u}-orbit 18s linear infinite; }
        .${u}-pulse { animation: ${u}-pulse 2.4s ease-in-out infinite; }
        .${u}-draw { stroke-dasharray: 64; stroke-dashoffset: 64; animation: ${u}-draw 2.6s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { [class*="${u}-"] { animation: none !important; } }
      </style>
    </defs>
  `

  const arts = [
    `<g stroke-linejoin="round">
      <rect x="44" y="48" width="192" height="248" rx="10" style="fill: var(--erp-surface); stroke: var(--erp-border-2)" stroke-width="1.5"/>
      <rect x="70" y="80" width="92" height="9" rx="3" style="fill: var(--erp-accent-2)"/>
      <rect x="70" y="108" width="140" height="7" rx="3" fill="currentColor" opacity=".2"/>
      <rect x="70" y="128" width="112" height="7" rx="3" fill="currentColor" opacity=".14"/>
      <rect x="70" y="162" width="64" height="56" rx="6" fill="currentColor" opacity=".07"/>
      <rect x="146" y="162" width="64" height="56" rx="6" fill="currentColor" opacity=".04"/>
      <rect x="70" y="240" width="136" height="6" rx="2" fill="currentColor" opacity=".12"/>
      <g class="${u}-float">
        <circle cx="320" cy="172" r="58" style="fill: var(--erp-surface); stroke: var(--erp-accent-2)" stroke-width="4"/>
        <circle class="${u}-orbit" cx="320" cy="172" r="40" style="stroke: currentColor; stroke-dasharray: 4 8" stroke-width="1.5" opacity=".32" fill="none"/>
        <path d="M320 148v48M296 172h48" style="stroke: var(--erp-accent-2)" stroke-width="2" opacity=".75"/>
        <path d="M362 214l36 36" style="stroke: var(--erp-accent-2)" stroke-width="10" stroke-linecap="round"/>
      </g>
    </g>`,
    `<g stroke-linejoin="round">
      <rect x="40" y="70" width="176" height="220" rx="10" style="fill: var(--erp-surface); stroke: var(--erp-border-2)" stroke-width="1.5"/>
      <rect x="64" y="96" width="78" height="8" rx="2" fill="currentColor" opacity=".35"/>
      <circle cx="72" cy="144" r="7" style="stroke: var(--erp-text-faint)" stroke-width="1.5" fill="none"/>
      <rect x="92" y="140" width="96" height="6" rx="2" fill="currentColor" opacity=".16"/>
      <circle cx="72" cy="182" r="7" style="stroke: var(--erp-text-faint)" stroke-width="1.5" fill="none"/>
      <rect x="92" y="178" width="80" height="6" rx="2" fill="currentColor" opacity=".16"/>
      <circle cx="72" cy="220" r="7" style="stroke: var(--erp-text-faint)" stroke-width="1.5" fill="none"/>
      <rect x="92" y="216" width="88" height="6" rx="2" fill="currentColor" opacity=".16"/>
      <path d="M226 180h32" style="stroke: var(--erp-accent-2)" stroke-width="2" stroke-dasharray="4 4"/>
      <rect x="268" y="70" width="176" height="220" rx="10" style="fill: var(--erp-surface); stroke: var(--erp-accent-2)" stroke-width="1.5"/>
      <rect x="292" y="96" width="88" height="8" rx="2" style="fill: var(--erp-accent-2)"/>
      <circle class="${u}-pulse" cx="300" cy="144" r="8" style="fill: var(--erp-accent-2)"/>
      <path d="M296 144l3 3 5-6" stroke="var(--erp-on-accent)" stroke-width="2" fill="none"/>
      <rect x="318" y="140" width="98" height="6" rx="2" fill="currentColor" opacity=".2"/>
      <circle class="${u}-pulse" cx="300" cy="182" r="8" style="fill: var(--erp-accent-2); animation-delay: .3s"/>
      <path d="M296 182l3 3 5-6" stroke="var(--erp-on-accent)" stroke-width="2" fill="none"/>
      <rect x="318" y="178" width="86" height="6" rx="2" fill="currentColor" opacity=".2"/>
      <circle class="${u}-pulse" cx="300" cy="220" r="8" style="fill: var(--erp-accent-2); animation-delay: .6s"/>
      <path d="M296 220l3 3 5-6" stroke="var(--erp-on-accent)" stroke-width="2" fill="none"/>
      <rect x="318" y="216" width="94" height="6" rx="2" fill="currentColor" opacity=".2"/>
    </g>`,
    `<g stroke-linejoin="round">
      <rect x="36" y="54" width="408" height="252" rx="10" style="fill: var(--erp-surface); stroke: var(--erp-border-2)" stroke-width="1.5"/>
      <path d="M36 92h408" style="stroke: var(--erp-border-2)" stroke-width="1.5"/>
      <circle cx="62" cy="73" r="4" fill="currentColor" opacity=".28"/>
      <circle cx="78" cy="73" r="4" fill="currentColor" opacity=".28"/>
      <circle cx="94" cy="73" r="4" style="fill: var(--erp-accent-2)"/>
      <g class="${u}-float">
        <rect x="64" y="116" width="156" height="88" rx="6" style="fill: var(--erp-tag-bg); stroke: var(--erp-accent-2)" stroke-width="1.5"/>
        <rect x="82" y="136" width="88" height="8" rx="2" style="fill: var(--erp-accent-2)"/>
        <rect x="82" y="156" width="114" height="6" rx="2" fill="currentColor" opacity=".2"/>
        <rect x="82" y="172" width="56" height="14" rx="3" style="fill: var(--erp-accent-2)" opacity=".85"/>
      </g>
      <rect x="238" y="116" width="176" height="38" rx="6" fill="currentColor" opacity=".06"/>
      <rect x="238" y="166" width="176" height="38" rx="6" fill="currentColor" opacity=".06"/>
      <rect x="64" y="222" width="108" height="58" rx="6" fill="currentColor" opacity=".05"/>
      <rect x="184" y="222" width="108" height="58" rx="6" fill="currentColor" opacity=".05"/>
      <rect x="304" y="222" width="110" height="58" rx="6" fill="currentColor" opacity=".05"/>
    </g>`,
    `<g stroke-linejoin="round">
      <rect x="44" y="48" width="380" height="236" rx="10" style="fill: var(--erp-surface); stroke: var(--erp-border-2)" stroke-width="1.5"/>
      <path d="M44 84h380" style="stroke: var(--erp-border-2)" stroke-width="1.5"/>
      <circle cx="70" cy="66" r="4" style="fill: var(--erp-accent-2)"/>
      <rect x="74" y="108" width="34" height="7" rx="2" fill="currentColor" opacity=".16"/>
      <rect class="${u}-pulse" x="120" y="108" width="92" height="7" rx="2" style="fill: var(--erp-accent-2)"/>
      <rect x="74" y="132" width="34" height="7" rx="2" fill="currentColor" opacity=".16"/>
      <rect x="120" y="132" width="128" height="7" rx="2" fill="currentColor" opacity=".28"/>
      <rect x="74" y="156" width="34" height="7" rx="2" fill="currentColor" opacity=".16"/>
      <rect class="${u}-pulse" x="136" y="156" width="104" height="7" rx="2" style="fill: var(--erp-accent-2); animation-delay: .4s"/>
      <text x="318" y="186" font-family="JetBrains Mono, monospace" font-size="52" font-weight="600" style="fill: var(--erp-accent-2)" opacity=".45">&lt;/&gt;</text>
      <g class="${u}-float">
        <rect x="248" y="232" width="196" height="84" rx="8" style="fill: var(--erp-surface); stroke: var(--erp-border-2)" stroke-width="1.5"/>
        <path d="M268 258l8 7-8 7" style="stroke: var(--erp-accent-2)" stroke-width="2" fill="none" stroke-linecap="round"/>
        <rect x="286" y="261" width="96" height="6" rx="2" fill="currentColor" opacity=".32"/>
        <rect x="268" y="286" width="132" height="6" rx="2" fill="currentColor" opacity=".16"/>
      </g>
    </g>`,
    `<g stroke-linejoin="round">
      <rect x="52" y="54" width="212" height="248" rx="10" style="fill: var(--erp-surface); stroke: var(--erp-border-2)" stroke-width="1.5"/>
      <rect x="80" y="88" width="98" height="8" rx="2" style="fill: var(--erp-accent-2)"/>
      <circle cx="84" cy="132" r="8" style="stroke: var(--erp-accent-2)" stroke-width="1.5" fill="none"/>
      <path d="M80 132l3 3 5-6" style="stroke: var(--erp-accent-2)" stroke-width="1.5" fill="none"/>
      <rect x="104" y="128" width="120" height="7" rx="2" fill="currentColor" opacity=".22"/>
      <circle cx="84" cy="170" r="8" style="stroke: var(--erp-accent-2)" stroke-width="1.5" fill="none"/>
      <path d="M80 170l3 3 5-6" style="stroke: var(--erp-accent-2)" stroke-width="1.5" fill="none"/>
      <rect x="104" y="166" width="96" height="7" rx="2" fill="currentColor" opacity=".22"/>
      <circle cx="84" cy="208" r="8" style="stroke: var(--erp-accent-2)" stroke-width="1.5" fill="none"/>
      <path d="M80 208l3 3 5-6" style="stroke: var(--erp-accent-2)" stroke-width="1.5" fill="none"/>
      <rect x="104" y="204" width="110" height="7" rx="2" fill="currentColor" opacity=".22"/>
      <g class="${u}-float">
        <path d="M352 92l60 22v48c0 40-26 66-60 80-34-14-60-40-60-80v-48z" style="fill: var(--erp-tag-bg); stroke: var(--erp-accent-2)" stroke-width="1.5"/>
        <path class="${u}-draw" d="M326 164l16 16 30-34" style="stroke: var(--erp-accent-2); stroke-width: 5; fill: none; stroke-linecap: round; stroke-linejoin: round"/>
      </g>
    </g>`,
    `<g stroke-linejoin="round">
      <path d="M44 304h392" stroke="currentColor" stroke-opacity=".2" stroke-width="1.5"/>
      <rect x="64" y="236" width="38" height="68" rx="4" fill="currentColor" opacity=".14"/>
      <rect x="118" y="206" width="38" height="98" rx="4" fill="currentColor" opacity=".22"/>
      <rect x="172" y="172" width="38" height="132" rx="4" fill="currentColor" opacity=".32"/>
      <rect x="226" y="132" width="38" height="172" rx="4" style="fill: var(--erp-accent-2)"/>
      <path d="M60 272C126 230 194 192 292 118" style="stroke: var(--erp-accent-2)" stroke-width="2" stroke-dasharray="5 6" fill="none"/>
      <g class="${u}-float">
        <circle cx="354" cy="112" r="36" style="fill: var(--erp-tag-bg); stroke: var(--erp-accent-2)" stroke-width="2"/>
        <path class="${u}-draw" d="M338 112l11 11 20-22" style="stroke: var(--erp-accent-2); stroke-width: 4; fill: none; stroke-linecap: round; stroke-linejoin: round"/>
      </g>
    </g>`,
  ]

  return `<svg viewBox="0 0 480 360" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" fill="none">${defs}${arts[index % arts.length]}</svg>`
}

function setupStack() {
  const stage = stageRef.value
  if (!stage) return

  const section = stage.closest('.erp-hww-editorial') || stage
  const slides = Array.from(stage.querySelectorAll('.erp-hww-slide'))
  if (slides.length < 2) return

  stage.classList.add('is-motion')
  gsap.set(slides, { x: 64, autoAlpha: 0 })
  gsap.set(slides[0], { x: 0, autoAlpha: 1 })

  const timeline = gsap.timeline()
  for (let idx = 1; idx < slides.length; idx += 1) {
    timeline
      .to(slides[idx - 1], {
        x: -64,
        autoAlpha: 0,
        duration: 0.45,
        ease: 'power1.in',
      })
      .to(
        slides[idx],
        {
          x: 0,
          autoAlpha: 1,
          duration: 0.55,
          ease: 'power1.out',
        },
        '>-0.05'
      )
  }

  const getNavOffset = () => {
    const navEl = document.querySelector('.erp-nav-shell')
    return Math.round(navEl?.getBoundingClientRect().height || 60)
  }

  const trigger = ScrollTrigger.create({
    trigger: section,
    start: () => `top ${getNavOffset()}px`,
    end: () => `+=${Math.round(window.innerHeight * 0.6 * (slides.length - 1))}`,
    pin: section,
    pinSpacing: true,
    anticipatePin: 1,
    scrub: 0.8,
    animation: timeline,
    invalidateOnRefresh: true,
    onToggle: (self) => {
      section.classList.toggle('is-pinned', self.isActive)
    },
  })

  return () => {
    trigger.kill()
    section.classList.remove('is-pinned')
    stage.classList.remove('is-motion')
    gsap.set(slides, { clearProps: 'transform,opacity,visibility' })
  }
}

function setupMobileReveal() {
  const stage = stageRef.value
  if (!stage) return

  const slides = Array.from(stage.querySelectorAll('.erp-hww-slide'))
  const animations = slides.map((slide) => {
    const tween = gsap.from(slide, {
      autoAlpha: 0,
      y: 18,
      duration: 0.35,
      ease: 'power2.out',
      clearProps: 'transform,opacity,visibility',
      scrollTrigger: {
        trigger: slide,
        start: 'top 88%',
        once: true,
      },
    })
    return tween
  })

  return () => {
    animations.forEach((tween) => {
      tween.scrollTrigger?.kill()
      tween.kill()
    })
    gsap.set(slides, { clearProps: 'transform,opacity,visibility' })
  }
}

onMounted(async () => {
  await nextTick()
  media = gsap.matchMedia()
  media.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', setupStack)
  media.add('(max-width: 899.98px) and (prefers-reduced-motion: no-preference)', setupMobileReveal)

  const refresh = () => {
    if (!disposed) ScrollTrigger.refresh()
  }
  requestAnimationFrame(refresh)
  refreshTimer = window.setTimeout(refresh, 400)
  document.fonts?.ready?.then(refresh)?.catch(() => {})
})

onBeforeUnmount(() => {
  disposed = true
  window.clearTimeout(refreshTimer)
  media?.revert()
})
</script>

<template>
  <section id="erpHowWeWork" class="erp-hww-editorial" data-no-motion>
    <div class="erp-hww-inner">
      <div class="erp-hww-head">
        <UiSectionHeader
          :eyebrow="v.section_tag || 'How We Work'"
          :title="v.title || 'From discovery to live operations'"
          :description="v.desc || 'A documented implementation methodology that keeps scope clear, schedules predictable, and teams trained before launch.'"
        >
          <template v-if="showFooter" #actions>
            <UiButton
              variant="secondary"
              :to="isInternalRoute(footerHref) ? footerHref : null"
              :href="!isInternalRoute(footerHref) ? footerHref : ''"
            >
              <span>{{ v.full_process_text || 'See Full Process' }}</span>
              <ArrowRight :size="16" aria-hidden="true" />
            </UiButton>
          </template>
        </UiSectionHeader>
      </div>

      <div id="erpHwwStage" ref="stageRef" class="erp-hww-stage">
        <article
          v-for="(step, idx) in steps"
          :key="idx"
          class="erp-hww-slide"
          :data-step="idx + 1"
        >
          <div class="erp-hww-slide-copy">
            <div class="erp-hww-slide-meta">
              <UiBadge tone="brand">Step {{ stepNumber(step, idx) }}</UiBadge>
              <span class="erp-hww-slide-count erp-mono">
                {{ stepNumber(step, idx) }} / {{ String(steps.length).padStart(2, '0') }}
              </span>
            </div>

            <h3 class="erp-hww-slide-title">{{ step.step_title || 'Implementation Step' }}</h3>
            <p class="erp-hww-slide-desc">
              {{ step.step_desc || 'Structured milestone executed alongside your internal project team.' }}
            </p>

            <div class="erp-hww-slide-progress" aria-hidden="true">
              <span :style="{ width: progressWidth(idx) }"></span>
            </div>
          </div>

          <div class="erp-hww-slide-visual">
            <img
              v-if="useImage(step)"
              :src="step.step_image"
              :alt="step.step_title || `Implementation step ${idx + 1}`"
              loading="lazy"
              @error="markFailed(step.step_image)"
            />
            <div v-else class="erp-hww-art" aria-hidden="true" v-html="stepArt(idx)"></div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-hww-editorial {
  background: var(--erp-bg-alt);
  border-top: 1px solid var(--erp-border);
  border-bottom: 1px solid var(--erp-border);
  padding: var(--erp-section-pad);
  overflow-x: clip;
}

.erp-hww-editorial.is-pinned {
  z-index: 1;
}

.erp-hww-inner {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}

.erp-hww-head {
  margin-bottom: var(--space-12);
}

.erp-hww-stage {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-10);
}

.erp-hww-stage.is-motion {
  gap: 0;
  align-items: center;
}

.erp-hww-slide {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 1fr);
  gap: var(--space-12);
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 0;
  box-shadow: none;
}

.erp-hww-stage.is-motion .erp-hww-slide {
  grid-area: 1 / 1;
  min-height: 360px;
}

.erp-hww-slide-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  justify-content: center;
  text-align: left;
}

.erp-hww-slide-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  max-width: 46ch;
  margin-bottom: var(--space-5);
}

.erp-hww-slide-count {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-weight: 500;
}

.erp-hww-slide-title {
  margin: 0 0 var(--space-3);
  font-size: clamp(1.5rem, 2.5vw, 2rem);
  font-weight: 600;
  letter-spacing: -0.025em;
  color: var(--erp-text);
}

.erp-hww-slide-desc {
  margin: 0 0 var(--space-8);
  max-width: 46ch;
  color: var(--erp-text-soft);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.erp-hww-slide-progress {
  width: 100%;
  max-width: 46ch;
  height: 3px;
  border-radius: var(--erp-radius-pill);
  background: var(--erp-border);
  overflow: hidden;
}

.erp-hww-slide-progress span {
  display: block;
  height: 100%;
  background: var(--erp-accent-2);
}

.erp-hww-slide-visual {
  position: relative;
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: center;
  min-height: 320px;
  background: transparent;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  color: var(--erp-text);
}

.erp-hww-slide-visual img {
  display: block;
  width: 100%;
  max-height: 360px;
  object-fit: contain;
  border-radius: var(--erp-radius-md);
}

.erp-hww-art {
  width: 100%;
  max-width: 480px;
}

.erp-hww-art :deep(svg) {
  display: block;
  width: 100%;
  height: auto;
}

@media (max-width: 899.98px) {
  .erp-hww-stage {
    gap: 0;
  }

  .erp-hww-slide {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-6);
    padding: var(--space-8) 0;
    border-top: 1px solid var(--erp-border);
  }

  .erp-hww-slide:first-child {
    padding-top: 0;
    border-top: 0;
  }

  .erp-hww-slide-visual {
    min-height: 220px;
  }
}
</style>
