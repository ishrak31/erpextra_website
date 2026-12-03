import { nextTick, onBeforeUnmount, watch } from 'vue'

function parseCounterTarget(el) {
  const raw = el.getAttribute('data-target') || '0'
  const cleaned = String(raw).replace(/[^0-9.]/g, '')
  const n = parseFloat(cleaned)
  return Number.isNaN(n) ? 0 : n
}

function animateCounter(el) {
  if (el.dataset.animated === '1') return
  el.dataset.animated = '1'

  const target = parseCounterTarget(el)
  if (!target) {
    el.textContent = '0'
    return
  }

  const suffix = el.getAttribute('data-suffix') || ''
  const prefix = el.getAttribute('data-prefix') || ''
  const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10)
  const format = (v) => prefix + (decimals > 0 ? v.toFixed(decimals) : String(Math.round(v))) + suffix
  const reduced =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduced) {
    el.textContent = format(target)
    return
  }
  // Short ease-out from 85% so the exact figure is readable almost immediately.
  const duration = 420
  const from = target * 0.85
  let start = null

  function tick(now) {
    if (!start) start = now
    const progress = Math.min((now - start) / duration, 1)
    const value = from + (target - from) * (1 - Math.pow(1 - progress, 3))
    el.textContent = progress >= 1 ? format(target) : format(value)
    if (progress < 1) requestAnimationFrame(tick)
  }

  requestAnimationFrame(tick)
}

export function useCounters(rootRef) {
  let observer = null

  function init() {
    const root = rootRef?.value || document
    const counters = root.querySelectorAll?.('.erp-counter') || []
    if (!counters.length) return

    if (observer) observer.disconnect()

    if (!('IntersectionObserver' in window)) {
      counters.forEach(animateCounter)
      return
    }

    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          animateCounter(entry.target)
          observer.unobserve(entry.target)
        })
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    )

    counters.forEach((counter) => {
      if (counter.dataset.animated === '1') return
      const rect = counter.getBoundingClientRect()
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        animateCounter(counter)
      } else {
        observer.observe(counter)
      }
    })
  }

  watch(
    rootRef,
    async () => {
      await nextTick()
      init()
    },
    { flush: 'post' }
  )

  onBeforeUnmount(() => {
    if (observer) observer.disconnect()
  })

  return { initCounters: init }
}
