<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, ArrowUpRight, LayoutGrid, List } from 'lucide-vue-next'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import { industryHref, matchedSynonym } from '@/utils/industrySearch'

const props = defineProps({
  groups: { type: Array, default: () => [] },
  activeGroup: { type: String, default: '' },
  query: { type: String, default: '' },
  rankedResults: { type: Array, default: () => [] },
  groupMatchCounts: { type: Object, default: () => ({}) },
  totalCount: { type: Number, default: 0 },
})

const emit = defineEmits(['update:activeGroup', 'clear-filters'])

const viewMode = ref('detailed')

const isSearching = computed(() => Boolean(props.query.trim()))

const visibleGroups = computed(() => {
  if (!props.activeGroup) return props.groups
  return props.groups.filter((g) => g.slug === props.activeGroup)
})

function selectGroup(slug) {
  const next = props.activeGroup === slug ? '' : slug
  emit('update:activeGroup', next)
}

function countForGroup(group) {
  if (isSearching.value) {
    return props.groupMatchCounts[group.slug] || 0
  }
  return group.industries?.length || 0
}
</script>

<template>
  <div class="erp-ind-dir">
    <!-- Toolbar: Group Filter Strip + Density Toggle -->
    <div class="erp-ind-dir-toolbar">
      <div class="erp-ind-dir-tabs" role="region" aria-label="Filter industries by sector group">
        <button
          type="button"
          class="erp-ind-dir-tab"
          :class="{ 'is-active': !activeGroup }"
          :aria-pressed="!activeGroup ? 'true' : 'false'"
          @click="emit('update:activeGroup', '')"
        >
          <span>All Sectors</span>
          <span class="erp-ind-dir-tab-num erp-mono">
            {{ isSearching ? rankedResults.length : totalCount }}
          </span>
        </button>

        <button
          v-for="group in groups"
          :key="group.slug"
          type="button"
          class="erp-ind-dir-tab"
          :class="{
            'is-active': activeGroup === group.slug,
            'is-muted': isSearching && countForGroup(group) === 0,
          }"
          :style="{ '--ind-group-tone': `var(--ind-tone-${group.tone})` }"
          :aria-pressed="activeGroup === group.slug ? 'true' : 'false'"
          @click="selectGroup(group.slug)"
        >
          <span class="erp-ind-dir-tab-dot" aria-hidden="true"></span>
          <span>{{ group.title }}</span>
          <span class="erp-ind-dir-tab-num erp-mono">{{ countForGroup(group) }}</span>
        </button>
      </div>

      <div
        v-if="!isSearching"
        class="erp-ind-dir-density"
        role="group"
        aria-label="Directory layout density"
      >
        <button
          type="button"
          class="erp-ind-dir-density-btn"
          :class="{ 'is-active': viewMode === 'detailed' }"
          :aria-pressed="viewMode === 'detailed' ? 'true' : 'false'"
          title="Detailed cards with workflows"
          @click="viewMode = 'detailed'"
        >
          <LayoutGrid :size="15" aria-hidden="true" />
          <span>Detailed</span>
        </button>
        <button
          type="button"
          class="erp-ind-dir-density-btn"
          :class="{ 'is-active': viewMode === 'index' }"
          :aria-pressed="viewMode === 'index' ? 'true' : 'false'"
          title="Compact 4-column index"
          @click="viewMode = 'index'"
        >
          <List :size="15" aria-hidden="true" />
          <span>Index</span>
        </button>
      </div>
    </div>

    <!-- Empty Search State -->
    <UiEmptyState
      v-if="isSearching && !rankedResults.length"
      :title="`No industry matches “${query.trim()}”`"
      :description="`ERPExtra's data model adapts to specialized business verticals. Talk to our consultants about “${query.trim()}” or reset your filters to browse all sectors.`"
    >
      <template #actions>
        <UiButton
          variant="primary"
          :to="`/request-a-demo?industry=${encodeURIComponent(query.trim())}`"
        >
          <span>Talk to us about “{{ query.trim() }}”</span>
          <ArrowRight :size="16" aria-hidden="true" />
        </UiButton>
        <UiButton variant="secondary" @click="emit('clear-filters')">
          Clear search & filters
        </UiButton>
      </template>
    </UiEmptyState>

    <!-- Ranked Search Results Mode -->
    <div v-else-if="isSearching" class="erp-ind-search-grid">
      <RouterLink
        v-for="ind in rankedResults"
        :key="ind.slug"
        :to="industryHref(ind)"
        class="erp-ind-card"
        :style="{ '--ind-group-tone': `var(--ind-tone-${ind.groupTone || 'forest'})` }"
      >
        <div class="erp-ind-card-top">
          <span class="erp-ind-card-group">{{ ind.groupTitle }}</span>
          <UiBadge v-if="ind.coverage === 'Flagship'" tone="brand">Flagship</UiBadge>
        </div>

        <h3 class="erp-ind-card-title">{{ ind.title }}</h3>
        <p v-if="ind.tagline" class="erp-ind-card-tagline">{{ ind.tagline }}</p>

        <div class="erp-ind-card-foot">
          <span
            v-if="matchedSynonym(ind, query)"
            class="erp-ind-card-syn erp-mono"
          >
            Matched: {{ matchedSynonym(ind, query) }}
          </span>
          <span v-else class="erp-ind-card-cta">
            {{ ind.coverage === 'Flagship' ? 'Explore blueprint' : 'View sector details' }}
          </span>
          <ArrowUpRight :size="15" class="erp-ind-card-arr" aria-hidden="true" />
        </div>
      </RouterLink>
    </div>

    <!-- Compact 4-Column Odoo Index Mode -->
    <div v-else-if="viewMode === 'index'" class="erp-ind-index-grid">
      <section
        v-for="group in visibleGroups"
        :key="`idx-${group.slug}`"
        class="erp-ind-index-col"
        :style="{ '--ind-group-tone': `var(--ind-tone-${group.tone})` }"
      >
        <header class="erp-ind-index-head">
          <h3 class="erp-ind-index-title">{{ group.title }}</h3>
          <span class="erp-mono">{{ group.industries.length }}</span>
        </header>

        <ul class="erp-ind-index-list">
          <li v-for="ind in group.industries" :key="ind.slug">
            <RouterLink :to="industryHref(ind)" class="erp-ind-index-link">
              <span class="erp-ind-index-label">
                <span>{{ ind.title }}</span>
                <span
                  v-if="ind.coverage === 'Flagship'"
                  class="erp-ind-index-dot"
                  title="Flagship blueprint"
                  aria-hidden="true"
                ></span>
              </span>
              <ArrowUpRight :size="14" class="erp-ind-index-arr" aria-hidden="true" />
            </RouterLink>
          </li>
        </ul>
      </section>
    </div>

    <!-- Default Detailed Grouped Directory Mode -->
    <div v-else class="erp-ind-groups">
      <section
        v-for="group in visibleGroups"
        :key="group.slug"
        :id="`sector-${group.slug}`"
        class="erp-ind-group-block"
        :style="{ '--ind-group-tone': `var(--ind-tone-${group.tone})` }"
      >
        <header class="erp-ind-group-head">
          <div class="erp-ind-group-head-main">
            <span class="erp-ind-group-kicker">{{ group.title }}</span>
            <p v-if="group.description" class="erp-ind-group-desc">{{ group.description }}</p>
          </div>
          <span class="erp-ind-group-count erp-mono">
            {{ String(group.industries.length).padStart(2, '0') }} sectors
          </span>
        </header>

        <div class="erp-ind-group-grid">
          <RouterLink
            v-for="ind in group.industries"
            :key="ind.slug"
            :to="industryHref(ind)"
            class="erp-ind-card erp-ind-card--grouped"
          >
            <div class="erp-ind-card-head-row">
              <h3 class="erp-ind-card-title">{{ ind.title }}</h3>
              <UiBadge v-if="ind.coverage === 'Flagship'" tone="brand">Flagship</UiBadge>
            </div>

            <p v-if="ind.tagline" class="erp-ind-card-tagline">{{ ind.tagline }}</p>

            <div class="erp-ind-card-foot">
              <span class="erp-ind-card-cta">
                {{ ind.coverage === 'Flagship' ? 'View flagship blueprint' : 'View sector details' }}
              </span>
              <ArrowUpRight :size="15" class="erp-ind-card-arr" aria-hidden="true" />
            </div>
          </RouterLink>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.erp-ind-dir {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: var(--space-8);
}

/* Toolbar */
.erp-ind-dir-toolbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--erp-border);
}

.erp-ind-dir-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  min-width: 0;
  flex: 1;
}

.erp-ind-dir-tab {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 36px;
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-dir-tab:hover {
  border-color: var(--erp-border-2);
  color: var(--erp-text);
}

.erp-ind-dir-tab.is-active {
  border-color: var(--ind-group-tone, var(--erp-accent-2));
  background: var(--erp-bg-alt);
  color: var(--erp-text);
  font-weight: 600;
}

.erp-ind-dir-tab.is-muted {
  opacity: 0.5;
}

.erp-ind-dir-tab-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ind-group-tone);
}

.erp-ind-dir-tab-num {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

.erp-ind-dir-tab.is-active .erp-ind-dir-tab-num {
  color: var(--ind-group-tone, var(--erp-accent-2));
}

.erp-ind-dir-density {
  display: inline-flex;
  flex-shrink: 0;
  padding: 2px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-bg-alt);
}

.erp-ind-dir-density-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 30px;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-dir-density-btn.is-active {
  background: var(--erp-surface);
  color: var(--erp-text);
  box-shadow: var(--erp-shadow-sm);
}

/* Detailed Grouped Blocks */
.erp-ind-groups {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-12);
}

.erp-ind-group-block {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.erp-ind-group-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid color-mix(in srgb, var(--ind-group-tone) 30%, var(--erp-border));
}

.erp-ind-group-head-main {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: var(--space-1);
}

.erp-ind-group-kicker {
  color: var(--ind-group-tone);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.erp-ind-group-desc {
  margin: 0;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
}

.erp-ind-group-count {
  flex-shrink: 0;
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

/* Ruled 3-column Cards */
.erp-ind-group-grid,
.erp-ind-search-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1px;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  overflow: hidden;
  background: var(--erp-border);
}

.erp-ind-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  padding: var(--space-5);
  background: var(--erp-surface);
  color: inherit;
  text-decoration: none;
  transition: background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-card:hover,
.erp-ind-card:focus-visible {
  background: var(--erp-bg-alt);
}

.erp-ind-card-top,
.erp-ind-card-head-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-2);
}

.erp-ind-card-group {
  color: var(--ind-group-tone);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.erp-ind-card-title {
  margin: 0;
  color: var(--erp-text);
  font-size: var(--text-base);
  font-weight: 600;
  line-height: var(--leading-snug);
}

.erp-ind-card:not(.erp-ind-card--grouped) .erp-ind-card-title {
  margin-bottom: var(--space-2);
}

.erp-ind-card-tagline {
  margin: 0 0 var(--space-5);
  flex: 1;
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.erp-ind-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-top: auto;
  padding-top: var(--space-3);
  border-top: 1px solid var(--erp-border);
}

.erp-ind-card-cta {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  font-weight: 500;
  transition: color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-card:hover .erp-ind-card-cta {
  color: var(--erp-text);
}

.erp-ind-card-syn {
  padding: 2px var(--space-2);
  border: 1px solid var(--erp-tag-border);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-tag-bg);
  color: var(--erp-accent-2);
  font-size: var(--text-xs);
}

.erp-ind-card-arr {
  flex-shrink: 0;
  color: var(--erp-text-faint);
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-card:hover .erp-ind-card-arr,
.erp-ind-card:focus-visible .erp-ind-card-arr {
  color: var(--erp-accent-2);
  transform: translate(2px, -2px);
}

/* Compact 4x2 Index Mode */
.erp-ind-index-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  column-gap: var(--space-10);
  row-gap: var(--space-10);
  padding: var(--space-8);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-surface);
}

.erp-ind-index-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding-bottom: var(--space-2);
  margin-bottom: var(--space-3);
  border-bottom: 1px solid color-mix(in srgb, var(--ind-group-tone) 30%, var(--erp-border));
}

.erp-ind-index-title {
  margin: 0;
  color: var(--ind-group-tone);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.erp-ind-index-head span {
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
}

.erp-ind-index-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.erp-ind-index-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: 6px var(--space-2);
  margin: 0 calc(var(--space-2) * -1);
  border-radius: var(--erp-radius-sm);
  color: var(--erp-text-soft);
  font-size: var(--text-sm);
  text-decoration: none;
  transition:
    color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-index-link:hover,
.erp-ind-index-link:focus-visible {
  background: var(--erp-bg-alt);
  color: var(--erp-text);
}

.erp-ind-index-label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.erp-ind-index-dot {
  width: 5px;
  height: 5px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--erp-accent-2);
}

.erp-ind-index-arr {
  flex-shrink: 0;
  color: var(--erp-accent-2);
  opacity: 0;
  transition: opacity var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-ind-index-link:hover .erp-ind-index-arr,
.erp-ind-index-link:focus-visible .erp-ind-index-arr {
  opacity: 1;
}

@media (max-width: 1024px) {
  .erp-ind-group-grid,
  .erp-ind-search-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .erp-ind-index-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .erp-ind-dir-toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .erp-ind-dir-tabs {
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: var(--space-1);
    scrollbar-width: thin;
  }

  .erp-ind-dir-density {
    align-self: flex-start;
  }

  .erp-ind-group-grid,
  .erp-ind-search-grid,
  .erp-ind-index-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .erp-ind-index-grid {
    padding: var(--space-5);
  }
}

@media (prefers-reduced-motion: reduce) {
  .erp-ind-dir-tab,
  .erp-ind-dir-density-btn,
  .erp-ind-card,
  .erp-ind-card-cta,
  .erp-ind-card-arr,
  .erp-ind-index-link,
  .erp-ind-index-arr {
    transition: none;
  }
}
</style>
