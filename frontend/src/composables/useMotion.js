import { onBeforeUnmount, onMounted } from 'vue'
import { refreshScrollTrigger } from '@/lib/scrollTriggerRegistry'

/**
 * Keeps ScrollTrigger measurements synchronized after route and DOM changes
 * without applying distracting scroll-reveal fades to standard page content.
 */
export function useMotion() {
  let mutationObserver
  let refreshFrame

  function scheduleRefresh() {
    cancelAnimationFrame(refreshFrame)
    refreshFrame = requestAnimationFrame(() => {
      refreshScrollTrigger()
    })
  }

  onMounted(() => {
    scheduleRefresh()
    mutationObserver = new MutationObserver(() => {
      scheduleRefresh()
    })
    mutationObserver.observe(document.body, { childList: true, subtree: false })
  })

  onBeforeUnmount(() => {
    cancelAnimationFrame(refreshFrame)
    mutationObserver?.disconnect()
  })
}
