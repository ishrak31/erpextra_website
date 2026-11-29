import { onBeforeUnmount, onMounted } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'

/**
 * Guard against accidentally leaving a view with unsaved changes.
 */
export function useUnsavedGuard(isDirtyRef, message = 'You have unsaved changes. Leave without saving?') {
  function handleBeforeUnload(event) {
    if (!isDirtyRef.value) return
    event.preventDefault()
    event.returnValue = message
  }

  onMounted(() => window.addEventListener('beforeunload', handleBeforeUnload))
  onBeforeUnmount(() => window.removeEventListener('beforeunload', handleBeforeUnload))

  onBeforeRouteLeave(() => {
    if (!isDirtyRef.value) return true
    return window.confirm(message)
  })
}
