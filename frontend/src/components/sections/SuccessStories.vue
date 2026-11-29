<script setup>
import { computed, ref } from 'vue'
import { personInitials } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const DEFAULT_STORIES = [
  { client_profile_picture: '', client_message: 'ERPEXTRA transformed our entire supply chain. The real-time visibility alone saved us millions in inventory costs.', client_name: 'Rafiq Khan', client_designation: 'COO', company_name: 'GlobalTex Ltd.', industry: 'Textile' },
  { client_profile_picture: '', client_message: 'We went from 12 disconnected systems to one platform. Our team now works with confidence and our reporting is finally accurate.', client_name: 'Sarah Mahmud', client_designation: 'CFO', company_name: 'BuildRight Properties', industry: 'Real Estate' },
  { client_profile_picture: '', client_message: 'The customization capabilities are unmatched. We built our entire franchise management system on ERPEXTRA without hiring a developer.', client_name: 'Amit Patel', client_designation: 'IT Director', company_name: 'UrbanMall Group', industry: 'Retail' },
]

const v = computed(() => props.values || {})
const stories = computed(() => {
  const list = v.value.client_message_card
  return Array.isArray(list) && list.length ? list : DEFAULT_STORIES
})

function authorMeta(story) {
  if (story.client_designation && story.company_name) return `${story.client_designation}, ${story.company_name}`
  return story.client_designation || story.company_name || ''
}

const failedPhotos = ref(new Set())

function usePhoto(src) {
  return src && !failedPhotos.value.has(src)
}

function markPhoto(src) {
  if (!src || failedPhotos.value.has(src)) return
  const next = new Set(failedPhotos.value)
  next.add(src)
  failedPhotos.value = next
}
</script>

<template>
  <section class="erp-ss-section" id="erpSuccessStories">
    <div class="erp-ss-container">
      <div class="erp-ss-header" id="erpSsHeader">
        <div>
          <span class="erp-ss-kicker">// {{ (v.section_tag || 'Success Stories').toUpperCase() }}</span>
          <h2>{{ v.title || 'What Our Clients Say' }}</h2>
        </div>
        <p>{{ v.description || 'Trusted by growing businesses that need clarity, control, and a platform that can scale with them.' }}</p>
      </div>

      <div class="erp-ss-grid" :class="{ 'erp-ss-grid--single': stories.length === 1 }">
        <article v-for="(story, idx) in stories" :key="idx" class="erp-ss-card">
          <div class="erp-ss-card-top">
            <span class="erp-ss-idx">CASE {{ String(idx + 1).padStart(2, '0') }}</span>
            <span v-if="story.industry" class="erp-ss-industry">{{ story.industry }}</span>
          </div>

          <blockquote class="erp-ss-quote">
            “{{ story.client_message || 'Add a short client success quote here.' }}”
          </blockquote>

          <div class="erp-ss-author">
            <div class="erp-ss-avatar">
              <img
                v-if="usePhoto(story.client_profile_picture)"
                :src="story.client_profile_picture"
                :alt="story.client_name || 'Client'"
                @error="markPhoto(story.client_profile_picture)"
              />
              <template v-else>{{ personInitials(story.client_name, 'L') }}</template>
            </div>
            <div>
              <strong>{{ story.client_name || 'Client Name' }}</strong>
              <span v-if="authorMeta(story)" class="erp-ss-author-meta">{{ authorMeta(story) }}</span>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-ss-section {
  background: var(--erp-bg) !important;
  padding: clamp(64px, 8vw, 108px) 0 !important;
}

.erp-ss-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: 0 clamp(20px, 3.5vw, 48px);
}

.erp-ss-header {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: 20px 48px;
  align-items: end;
  margin-bottom: clamp(28px, 4vw, 44px);
  text-align: left !important;
}

.erp-ss-kicker {
  display: block;
  margin-bottom: 10px;
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.erp-ss-header h2 {
  margin: 0 !important;
  font-family: var(--erp-font-display) !important;
  font-size: clamp(1.9rem, 3.4vw, 2.9rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.04em !important;
}

.erp-ss-header p {
  margin: 0 !important;
  color: var(--erp-text-soft) !important;
  font-size: 0.95rem;
  line-height: 1.68;
}

.erp-ss-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  gap: 1px !important;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  overflow: hidden;
  background: var(--erp-border);
}

.erp-ss-grid--single {
  grid-template-columns: 1fr !important;
}

.erp-ss-card {
  display: flex;
  flex-direction: column;
  padding: clamp(24px, 3vw, 38px) !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: var(--erp-bg-alt) !important;
  box-shadow: none !important;
}

.erp-ss-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.erp-ss-idx {
  color: var(--erp-text-faint);
  font-family: var(--erp-font-mono);
  font-size: 0.7rem;
  font-weight: 600;
}

.erp-ss-industry {
  padding: 3px 9px;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-tag-bg);
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.66rem;
  font-weight: 700;
  text-transform: uppercase;
}

.erp-ss-quote {
  margin: 0 0 26px !important;
  flex: 1;
  color: var(--erp-text) !important;
  font-family: var(--erp-font-display);
  font-size: clamp(1.06rem, 1.5vw, 1.35rem);
  font-weight: 500;
  line-height: 1.5;
}

.erp-ss-author {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-top: 16px;
  border-top: 1px solid var(--erp-border);
}

.erp-ss-avatar {
  display: grid;
  width: 40px;
  height: 40px;
  flex: none;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
  color: var(--erp-accent);
  font-family: var(--erp-font-mono);
  font-size: 0.76rem;
  font-weight: 700;
}

.erp-ss-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.erp-ss-author strong {
  display: block;
  color: var(--erp-text);
  font-size: 0.9rem;
}

.erp-ss-author-meta {
  display: block;
  color: var(--erp-text-soft);
  font-size: 0.78rem;
}

@media (max-width: 900px) {
  .erp-ss-header,
  .erp-ss-grid {
    grid-template-columns: 1fr !important;
  }
}
</style>
