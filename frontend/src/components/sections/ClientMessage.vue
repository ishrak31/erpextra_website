<script setup>
import { computed } from 'vue'
import UiSectionHeader from '@/components/ui/UiSectionHeader.vue'
import { personInitials } from './sectionHelpers.js'

const props = defineProps({
  values: { type: Object, default: () => ({}) },
})

const DEFAULT_CARDS = [
  {
    client_name: 'Rafiq Khan',
    client_designation: 'Chief Operating Officer',
    company_name: 'GlobalTex Ltd.',
    client_message: 'Consolidating procurement and multi-warehouse inventory onto ERPExtra reduced month-end stock reconciliation from five days to four hours.',
    client_profile_picture: '',
  },
  {
    client_name: 'Sarah Mahmud',
    client_designation: 'Chief Financial Officer',
    company_name: 'BuildRight Properties',
    client_message: 'We replaced twelve disconnected spreadsheets and accounting tools with one audit-ready ledger across every operating entity.',
    client_profile_picture: '',
  },
  {
    client_name: 'Amit Patel',
    client_designation: 'IT Director',
    company_name: 'UrbanMall Group',
    client_message: 'Our operations leads configure new approval chains and print templates in-house without waiting on external custom development.',
    client_profile_picture: '',
  },
]

const v = computed(() => props.values || {})
const cards = computed(() => {
  const list = v.value.card
  return Array.isArray(list) && list.length ? list : DEFAULT_CARDS
})

function meta(item) {
  const parts = []
  if (item.client_designation) parts.push(item.client_designation)
  if (item.company_name) parts.push(item.company_name)
  return parts.join(', ')
}
</script>

<template>
  <section id="erpClientMessage" class="erp-ct-msg-section">
    <div class="erp-ct-msg-container">
      <div class="erp-ct-msg-header">
        <UiSectionHeader
          eyebrow="Customer outcomes"
          :title="v.title || 'What operations leaders say'"
        />
      </div>

      <div v-if="cards.length === 1" class="erp-ct-msg-spotlight">
        <blockquote class="erp-ct-msg-spotlight-quote">
          “{{ cards[0].client_message || 'Client outcome statement.' }}”
        </blockquote>
        <div class="erp-ct-msg-author">
          <div class="erp-ct-msg-avatar">
            <img
              v-if="cards[0].client_profile_picture"
              :src="cards[0].client_profile_picture"
              :alt="cards[0].client_name || 'Client'"
            />
            <template v-else>{{ personInitials(cards[0].client_name) }}</template>
          </div>
          <div>
            <span class="erp-ct-msg-name">{{ cards[0].client_name || 'Client' }}</span>
            <span v-if="meta(cards[0])" class="erp-ct-msg-role">{{ meta(cards[0]) }}</span>
          </div>
        </div>
      </div>

      <div v-else class="erp-ct-msg-list" :class="{ 'is-two-col': cards.length === 2 }">
        <article
          v-for="(item, idx) in cards"
          :key="idx"
          class="erp-ct-msg-col"
        >
          <blockquote class="erp-ct-msg-quote">
            “{{ item.client_message || 'Client outcome statement.' }}”
          </blockquote>

          <div class="erp-ct-msg-author">
            <div class="erp-ct-msg-avatar">
              <img
                v-if="item.client_profile_picture"
                :src="item.client_profile_picture"
                :alt="item.client_name || 'Client'"
              />
              <template v-else>{{ personInitials(item.client_name) }}</template>
            </div>
            <div>
              <span class="erp-ct-msg-name">{{ item.client_name || 'Client' }}</span>
              <span v-if="meta(item)" class="erp-ct-msg-role">{{ meta(item) }}</span>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.erp-ct-msg-section {
  background: var(--erp-bg-alt);
  border-top: 1px solid var(--erp-border);
  padding: var(--erp-section-pad);
}

.erp-ct-msg-container {
  max-width: var(--erp-container-max);
  margin: 0 auto;
  padding: var(--erp-container-pad);
}

.erp-ct-msg-header {
  margin-bottom: var(--space-10);
}

.erp-ct-msg-spotlight {
  padding: var(--space-8) 0;
  border-top: 1px solid var(--erp-border);
  border-bottom: 1px solid var(--erp-border);
  text-align: left;
}

.erp-ct-msg-spotlight-quote {
  margin: 0 0 var(--space-6);
  max-width: 44ch;
  font-size: var(--text-xl);
  font-weight: 500;
  letter-spacing: -0.02em;
  line-height: var(--leading-snug);
  color: var(--erp-text);
}

.erp-ct-msg-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--erp-border);
}

.erp-ct-msg-list.is-two-col {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.erp-ct-msg-col {
  display: flex;
  min-width: 0;
  flex-direction: column;
  justify-content: space-between;
  padding: var(--space-8) var(--space-6);
  border-right: 1px solid var(--erp-border);
  border-bottom: 1px solid var(--erp-border);
  text-align: left;
}

.erp-ct-msg-list:not(.is-two-col) .erp-ct-msg-col:nth-child(3n + 1),
.erp-ct-msg-list.is-two-col .erp-ct-msg-col:nth-child(2n + 1) {
  padding-left: 0;
}

.erp-ct-msg-list:not(.is-two-col) .erp-ct-msg-col:nth-child(3n),
.erp-ct-msg-list.is-two-col .erp-ct-msg-col:nth-child(2n),
.erp-ct-msg-col:last-child {
  padding-right: 0;
  border-right: 0;
}

.erp-ct-msg-quote {
  margin: 0 0 var(--space-6);
  color: var(--erp-text);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.erp-ct-msg-author {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.erp-ct-msg-author > div:not(.erp-ct-msg-avatar) {
  min-width: 0;
}

.erp-ct-msg-avatar {
  display: grid;
  width: 40px;
  height: 40px;
  flex: none;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-accent-2);
  font-size: var(--text-xs);
  font-weight: 600;
}

.erp-ct-msg-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.erp-ct-msg-name {
  display: block;
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
}

.erp-ct-msg-role {
  display: block;
  margin-top: 2px;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
}

@media (max-width: 960px) {
  .erp-ct-msg-list,
  .erp-ct-msg-list.is-two-col {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-ct-msg-list .erp-ct-msg-col,
  .erp-ct-msg-list:not(.is-two-col) .erp-ct-msg-col:nth-child(3n + 1),
  .erp-ct-msg-list:not(.is-two-col) .erp-ct-msg-col:nth-child(3n),
  .erp-ct-msg-list.is-two-col .erp-ct-msg-col:nth-child(2n + 1),
  .erp-ct-msg-list.is-two-col .erp-ct-msg-col:nth-child(2n),
  .erp-ct-msg-col:last-child {
    padding: var(--space-6) 0;
    border-right: 0;
    border-bottom: 1px solid var(--erp-border);
  }
}
</style>
