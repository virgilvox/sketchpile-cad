<script setup lang="ts">
  import { useSketchStore } from '@/stores/sketch'
  import SPToolbarButton from '@/components/ui/SPToolbarButton.vue'

  const sketchStore = useSketchStore()

  interface ToolDef {
    id: string
    label: string
    icon: string
    shortcut?: string
  }

  const drawTools: ToolDef[] = [
    { id: 'line', label: 'Line', icon: 'line', shortcut: 'L' },
    { id: 'rectangle', label: 'Rectangle', icon: 'rectangle', shortcut: 'R' },
    { id: 'circle', label: 'Circle', icon: 'circle', shortcut: 'C' },
    { id: 'arc', label: 'Arc', icon: 'arc', shortcut: 'A' },
    { id: 'spline', label: 'Spline', icon: 'spline', shortcut: 'S' },
  ]

  const modifyTools: ToolDef[] = [
    { id: 'trim', label: 'Trim', icon: 'trim', shortcut: 'T' },
    { id: 'extend', label: 'Extend', icon: 'extend', shortcut: 'X' },
    { id: 'offset', label: 'Offset', icon: 'offset', shortcut: 'O' },
    { id: 'mirror', label: 'Mirror', icon: 'mirror-sketch' },
  ]

  const constraintTools: ToolDef[] = [
    { id: 'dimension', label: 'Dimension', icon: 'dimension', shortcut: 'D' },
    { id: 'coincident', label: 'Coincident', icon: 'coincident' },
    { id: 'perpendicular', label: 'Perpendicular', icon: 'perpendicular' },
    { id: 'parallel', label: 'Parallel', icon: 'parallel' },
  ]

  function selectTool(toolId: string) {
    if (sketchStore.currentTool === toolId) {
      sketchStore.setTool(null)
    } else {
      sketchStore.setTool(toolId)
    }
  }

  function finishSketch() {
    sketchStore.finishSketch()
  }

  function cancelSketch() {
    sketchStore.cancelSketch()
  }
</script>

<template>
  <div class="sketch-toolbar">
    <div class="sketch-toolbar__group">
      <span class="sketch-toolbar__label">DRAW</span>
      <SPToolbarButton
        v-for="tool in drawTools"
        :key="tool.id"
        :icon="tool.icon"
        :label="tool.label"
        :shortcut="tool.shortcut"
        :active="sketchStore.currentTool === tool.id"
        @click="selectTool(tool.id)"
      />
    </div>

    <div class="sketch-toolbar__separator" />

    <div class="sketch-toolbar__group">
      <span class="sketch-toolbar__label">MODIFY</span>
      <SPToolbarButton
        v-for="tool in modifyTools"
        :key="tool.id"
        :icon="tool.icon"
        :label="tool.label"
        :shortcut="tool.shortcut"
        :active="sketchStore.currentTool === tool.id"
        @click="selectTool(tool.id)"
      />
    </div>

    <div class="sketch-toolbar__separator" />

    <div class="sketch-toolbar__group">
      <span class="sketch-toolbar__label">CONSTRAIN</span>
      <SPToolbarButton
        v-for="tool in constraintTools"
        :key="tool.id"
        :icon="tool.icon"
        :label="tool.label"
        :shortcut="tool.shortcut"
        :active="sketchStore.currentTool === tool.id"
        @click="selectTool(tool.id)"
      />
    </div>

    <div class="sketch-toolbar__spacer" />

    <div class="sketch-toolbar__actions">
      <button class="sketch-toolbar__action sketch-toolbar__action--cancel" @click="cancelSketch">
        CANCEL
      </button>
      <button class="sketch-toolbar__action sketch-toolbar__action--finish" @click="finishSketch">
        FINISH SKETCH
      </button>
    </div>
  </div>
</template>

<style scoped>
  .sketch-toolbar {
    display: flex;
    align-items: center;
    gap: var(--sp-space-2);
    padding: var(--sp-space-2) var(--sp-space-3);
    background-color: var(--sp-bg-surface);
    border-bottom: var(--sp-border-width) solid var(--sp-border);
  }

  .sketch-toolbar__group {
    display: flex;
    align-items: center;
    gap: var(--sp-space-1);
  }

  .sketch-toolbar__label {
    font-size: var(--sp-font-size-xs);
    font-weight: var(--sp-font-weight-medium);
    color: var(--sp-text-muted);
    margin-right: var(--sp-space-2);
    letter-spacing: 0.05em;
  }

  .sketch-toolbar__separator {
    width: var(--sp-border-width);
    height: 28px;
    background-color: var(--sp-border);
    margin: 0 var(--sp-space-2);
  }

  .sketch-toolbar__spacer {
    flex: 1;
  }

  .sketch-toolbar__actions {
    display: flex;
    gap: var(--sp-space-2);
  }

  .sketch-toolbar__action {
    padding: var(--sp-space-1) var(--sp-space-3);
    font-family: var(--sp-font-mono);
    font-size: var(--sp-font-size-xs);
    font-weight: var(--sp-font-weight-medium);
    letter-spacing: 0.05em;
    border: var(--sp-border-width) solid var(--sp-border);
    cursor: pointer;
    transition: all var(--sp-transition-fast);
  }

  .sketch-toolbar__action--cancel {
    background-color: transparent;
    color: var(--sp-text-secondary);
  }

  .sketch-toolbar__action--cancel:hover {
    background-color: var(--sp-bg-hover);
    color: var(--sp-text);
  }

  .sketch-toolbar__action--finish {
    background-color: var(--sp-accent);
    color: var(--sp-text-inverse);
    border-color: var(--sp-accent);
  }

  .sketch-toolbar__action--finish:hover {
    background-color: var(--sp-accent-bright);
  }
</style>
