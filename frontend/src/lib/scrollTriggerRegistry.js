// GSAP ScrollTrigger is only needed by a few sections. Those chunks register it
// here so the app shell can refresh measurements without bundling GSAP eagerly.
let trigger = null

export function registerScrollTrigger(instance) {
  trigger = instance
}

export function refreshScrollTrigger() {
  trigger?.refresh()
}
