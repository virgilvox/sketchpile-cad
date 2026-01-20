<script setup lang="ts">
  // This component is a placeholder for additional grid controls
  // The actual grid is rendered in Three.js in the Viewport component

  import { useUIStore } from '@/stores/ui'

  const uiStore = useUIStore()
</script>

<template>
  <div class="grid-controls">
    <button
      class="grid-control"
      :class="{ active: uiStore.viewportSettings.showGrid }"
      title="Toggle Grid"
      @click="uiStore.toggleGrid()"
    >
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <line x1="0" y1="7" x2="14" y2="7" stroke="currentColor" stroke-width="1" />
        <line x1="7" y1="0" x2="7" y2="14" stroke="currentColor" stroke-width="1" />
        <line x1="0" y1="3.5" x2="14" y2="3.5" stroke="currentColor" stroke-width="0.5" opacity="0.5" />
        <line x1="0" y1="10.5" x2="14" y2="10.5" stroke="currentColor" stroke-width="0.5" opacity="0.5" />
        <line x1="3.5" y1="0" x2="3.5" y2="14" stroke="currentColor" stroke-width="0.5" opacity="0.5" />
        <line x1="10.5" y1="0" x2="10.5" y2="14" stroke="currentColor" stroke-width="0.5" opacity="0.5" />
      </svg>
    </button>
    <button
      class="grid-control"
      :class="{ active: uiStore.viewportSettings.showAxes }"
      title="Toggle Axes"
      @click="uiStore.toggleAxes()"
    >
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <line x1="7" y1="7" x2="14" y2="7" stroke="#ff4444" stroke-width="2" />
        <line x1="7" y1="7" x2="7" y2="0" stroke="#44ff44" stroke-width="2" />
        <line x1="7" y1="7" x2="2" y2="12" stroke="#4444ff" stroke-width="2" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
  .grid-controls {
    display: flex;
    gap: var(--sp-space-1);
  }

  .grid-control {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    background-color: var(--sp-bg-surface);
    border: var(--sp-border-width) solid var(--sp-border);
    color: var(--sp-text-secondary);
    cursor: pointer;
    transition: all var(--sp-transition-fast);
  }

  .grid-control:hover {
    background-color: var(--sp-bg-hover);
    color: var(--sp-text);
    border-color: var(--sp-accent);
  }

  .grid-control.active {
    background-color: var(--sp-accent);
    color: var(--sp-text-inverse);
    border-color: var(--sp-accent);
  }
</style>
