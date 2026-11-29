<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import WebsiteLayout from '@/layouts/WebsiteLayout.vue'

const route = useRoute()
const isAdminRoute = computed(() => Boolean(route.meta?.isAdmin))

function handleImageError(event) {
  const image = event.target
  if (!(image instanceof HTMLImageElement) || image.dataset.fallbackApplied) return

  const source = new URL(image.currentSrc || image.src, window.location.href)
  if (source.origin !== window.location.origin || !source.pathname.startsWith('/files/')) return

  image.dataset.fallbackApplied = 'true'
  image.src = '/assets/erpextra_website/frontend/images/image-placeholder.svg'
  console.warn(`CMS image is unavailable: ${source.pathname}`)
}

onMounted(() => document.addEventListener('error', handleImageError, true))
onBeforeUnmount(() => document.removeEventListener('error', handleImageError, true))
</script>

<template>
  <RouterView v-if="isAdminRoute" />
  <WebsiteLayout v-else>
    <RouterView v-slot="{ Component, route: currentRoute }">
      <Transition name="erp-page" mode="out-in">
        <component :is="Component" :key="currentRoute.fullPath" />
      </Transition>
    </RouterView>
  </WebsiteLayout>
</template>
