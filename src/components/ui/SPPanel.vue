<script setup lang="ts">
  import { ref } from 'vue'

  export interface Props {
    title: string
    collapsible?: boolean
    defaultCollapsed?: boolean
    noPadding?: boolean
  }

  const props = withDefaults(defineProps<Props>(), {
    collapsible: true,
    defaultCollapsed: false,
    noPadding: false,
  })

  const isCollapsed = ref(props.defaultCollapsed)

  function toggleCollapsed() {
    if (props.collapsible) {
      isCollapsed.value = !isCollapsed.value
    }
  }
</script>

<template>
  <div class="sp-panel" :class="{ 'sp-panel--collapsed': isCollapsed }">
    <div
      class="sp-panel__header"
      :class="{ 'sp-panel__header--clickable': collapsible }"
      @click="toggleCollapsed"
    >
      <span v-if="collapsible" class="sp-panel__chevron">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
          <path d="M4 2L8 6L4 10" stroke="currentColor" stroke-width="2" fill="none" />
        </svg>
      </span>
      <span class="sp-panel__title">{{ title }}</span>
      <slot name="header-actions" />
    </div>
    <div v-show="!isCollapsed" class="sp-panel__content" :class="{ 'sp-panel__content--no-padding': noPadding }">
      <slot />
    </div>
  </div>
</template>

<style scoped>
  .sp-panel {
    display: flex;
    flex-direction: column;
    background-color: var(--sp-bg-secondary);
    border-bottom: var(--sp-border-width) solid var(--sp-border);
  }

  .sp-panel__header {
    display: flex;
    align-items: center;
    gap: var(--sp-space-2);
    padding: var(--sp-space-2) var(--sp-space-3);
    background-color: var(--sp-bg-surface);
    border-bottom: var(--sp-border-width-thin) solid var(--sp-border);
    user-select: none;
  }

  .sp-panel__header--clickable {
    cursor: pointer;
  }

  .sp-panel__header--clickable:hover {
    background-color: var(--sp-bg-hover);
  }

  .sp-panel__chevron {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    color: var(--sp-text-secondary);
    transition: transform var(--sp-transition-fast);
  }

  .sp-panel--collapsed .sp-panel__chevron {
    transform: rotate(0deg);
  }

  .sp-panel:not(.sp-panel--collapsed) .sp-panel__chevron {
    transform: rotate(90deg);
  }

  .sp-panel__title {
    flex: 1;
    font-size: var(--sp-font-size-xs);
    font-weight: var(--sp-font-weight-medium);
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--sp-text-secondary);
  }

  .sp-panel__content {
    padding: var(--sp-space-3);
    overflow-y: auto;
  }

  .sp-panel__content--no-padding {
    padding: 0;
  }
</style>
