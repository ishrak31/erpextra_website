<script setup>
import { defineAsyncComponent, onMounted, provide, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { refreshScrollTrigger } from '@/lib/scrollTriggerRegistry'
import ErpextraNavbar from '@/components/navbar/ErpextraNavbar.vue'
import ErpextraFooter from '@/components/footer/ErpextraFooter.vue'
import { getWebsiteShell } from '@/api/frappe'
import { useTheme } from '@/composables/useTheme'
import { useMotion } from '@/composables/useMotion'

const ChatbotWidget = defineAsyncComponent(() => import('@/components/ChatbotWidget.vue'))
const route = useRoute()
const shell = ref({ navbar: {}, footer: {}, nav_links: [], footer_items: [] })
const loadingShell = ref(true)
const { applyTheme } = useTheme()
useMotion()

provide('websiteShell', shell)

async function loadShell() {
  try {
    shell.value = (await getWebsiteShell()) || shell.value
  } catch (err) {
    console.error('Failed to load website shell', err)
  } finally {
    loadingShell.value = false
  }
}

function syncHeroClass() {
  const hasHero =
    document.querySelector('.erp-enterprise-banner') ||
    document.querySelector('.erp-top-section')
  document.body.classList.toggle('erp-has-hero-banner', Boolean(hasHero))
}

onMounted(async () => {
  applyTheme(localStorage.getItem('erpextra-theme-v2') || 'light')
  await loadShell()
  syncHeroClass()
})

watch(
  () => route.path,
  async () => {
    await Promise.resolve()
    requestAnimationFrame(() => {
      syncHeroClass()
      refreshScrollTrigger()
    })
    if (!route.hash) {
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' })
    }
  }
)
</script>

<template>
  <div class="erp-website-app flex min-h-dvh w-full flex-col overflow-x-clip">
    <ErpextraNavbar :shell="shell" />
    <main id="main-content" tabindex="-1" class="erp-website-main page_content w-full flex-1 overflow-x-clip">
      <slot />
    </main>
    <ErpextraFooter :shell="shell" />
    <ChatbotWidget v-if="shell?.site_settings?.enable_chatbot !== false" />
  </div>
</template>
