<script setup>
import { computed } from 'vue'
import { sectionComponents } from '@/components/sections'

const props = defineProps({
  blocks: { type: Array, default: () => [] },
})

const resolved = computed(() =>
  (props.blocks || []).map((block, index) => ({
    key: `${block.web_template || 'unknown'}-${index}`,
    component: sectionComponents[block.web_template] || null,
    block,
  }))
)

function blockClass(block) {
  const classes = []
  if (block.css_class) classes.push(block.css_class)
  if (block.add_shade) classes.push('section-bg-color')
  if (block.add_border_at_top) classes.push('section-border-top')
  if (block.add_border_at_bottom) classes.push('section-border-bottom')
  return classes.join(' ')
}
</script>

<template>
  <div class="erp-page-blocks">
    <template v-for="item in resolved" :key="item.key">
      <div
        v-if="item.component"
        :id="item.block.section_id || undefined"
        :class="blockClass(item.block)"
      >
        <component :is="item.component" :values="item.block.values || {}" />
      </div>
      <div v-else class="erp-missing-section" style="display: none" :data-template="item.block.web_template" />
    </template>
  </div>
</template>
