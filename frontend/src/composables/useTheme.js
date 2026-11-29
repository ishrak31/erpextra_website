import { onMounted, ref } from 'vue'

const theme = ref('light')

function applyTheme(value) {
  const next = value === 'dark' ? 'dark' : 'light'
  theme.value = next
  document.documentElement.setAttribute('data-erp-theme', next)
  if (document.body) {
    document.body.setAttribute('data-erp-theme', next)
  }
  try {
    localStorage.setItem('erpextra-theme-v2', next)
  } catch (_) {
    /* ignore */
  }
  document.dispatchEvent(new CustomEvent('erpextra-theme-change', { detail: { theme: next } }))
}

export function useTheme() {
  onMounted(() => {
    let saved = 'light'
    try {
      saved = localStorage.getItem('erpextra-theme-v2') || 'light'
    } catch (_) {
      saved = 'light'
    }
    applyTheme(saved)
  })

  function toggleTheme() {
    applyTheme(theme.value === 'dark' ? 'light' : 'dark')
  }

  return { theme, applyTheme, toggleTheme }
}
