import { ref } from 'vue'

const toasts = ref([])
const liveAnnouncement = ref('')
let nextId = 1
const timers = new Map()

function announce(text) {
  if (typeof document !== 'undefined' && typeof document.ariaNotify === 'function') {
    try {
      document.ariaNotify(text)
      return
    } catch (_) {
      /* fall through to live region */
    }
  }
  liveAnnouncement.value = ''
  window.setTimeout(() => {
    liveAnnouncement.value = text
  }, 40)
}

export function dismissToast(id) {
  const timer = timers.get(id)
  if (timer) {
    window.clearTimeout(timer)
    timers.delete(id)
  }
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

export function pauseToastTimer(id) {
  const timer = timers.get(id)
  if (timer) {
    window.clearTimeout(timer)
    timers.delete(id)
  }
}

export function resumeToastTimer(id, duration = 4000) {
  const target = toasts.value.find((t) => t.id === id)
  if (!target || target.persistent) return
  pauseToastTimer(id)
  timers.set(
    id,
    window.setTimeout(() => dismissToast(id), duration)
  )
}

export function pushToast({ title, description = '', tone = 'success', persistent = false, duration = 4500 }) {
  const id = nextId++
  const item = { id, title, description, tone, persistent }
  toasts.value = [...toasts.value, item]
  announce(description ? `${title}. ${description}` : title)
  if (!persistent && tone !== 'error') {
    timers.set(
      id,
      window.setTimeout(() => dismissToast(id), duration)
    )
  }
  return id
}

export function useAdminToast() {
  return {
    toasts,
    liveAnnouncement,
    success: (title, description = '') => pushToast({ title, description, tone: 'success' }),
    error: (title, description = '') => pushToast({ title, description, tone: 'error', persistent: true }),
    info: (title, description = '') => pushToast({ title, description, tone: 'info' }),
    warning: (title, description = '') => pushToast({ title, description, tone: 'warning', duration: 6000 }),
    dismiss: dismissToast,
    pause: pauseToastTimer,
    resume: resumeToastTimer,
  }
}
