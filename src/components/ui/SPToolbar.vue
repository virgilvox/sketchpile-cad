<script setup lang="ts">
  import SPToolbarButton from './SPToolbarButton.vue'

  export interface Props {
    activeTool: string | null
  }

  defineProps<Props>()

  const emit = defineEmits<{
    'tool-select': [tool: string | null]
  }>()

  interface ToolDef {
    id: string
    label: string
    icon: string
    shortcut?: string
    group: 'sketch' | 'model' | 'modify' | 'view'
  }

  const tools: ToolDef[] = [
    // Sketch tools
    { id: 'select', label: 'Select', icon: 'cursor', shortcut: 'V', group: 'sketch' },
    { id: 'line', label: 'Line', icon: 'line', shortcut: 'L', group: 'sketch' },
    { id: 'rectangle', label: 'Rectangle', icon: 'rectangle', shortcut: 'R', group: 'sketch' },
    { id: 'circle', label: 'Circle', icon: 'circle', shortcut: 'C', group: 'sketch' },
    { id: 'arc', label: 'Arc', icon: 'arc', shortcut: 'A', group: 'sketch' },
    // Model tools
    { id: 'extrude', label: 'Extrude', icon: 'extrude', shortcut: 'E', group: 'model' },
    { id: 'revolve', label: 'Revolve', icon: 'revolve', group: 'model' },
    { id: 'boolean', label: 'Boolean', icon: 'boolean', group: 'model' },
    // Modify tools
    { id: 'fillet', label: 'Fillet', icon: 'fillet', shortcut: 'F', group: 'modify' },
    { id: 'chamfer', label: 'Chamfer', icon: 'chamfer', group: 'modify' },
  ]

  function selectTool(toolId: string) {
    emit('tool-select', toolId)
  }

  function getToolsByGroup(group: string) {
    return tools.filter((t) => t.group === group)
  }
</script>

<template>
  <div class="sp-toolbar">
    <div class="sp-toolbar__group">
      <SPToolbarButton
        v-for="tool in getToolsByGroup('sketch')"
        :key="tool.id"
        :icon="tool.icon"
        :label="tool.label"
        :shortcut="tool.shortcut"
        :active="activeTool === tool.id"
        @click="selectTool(tool.id)"
      />
    </div>

    <div class="sp-toolbar__separator" />

    <div class="sp-toolbar__group">
      <SPToolbarButton
        v-for="tool in getToolsByGroup('model')"
        :key="tool.id"
        :icon="tool.icon"
        :label="tool.label"
        :shortcut="tool.shortcut"
        :active="activeTool === tool.id"
        @click="selectTool(tool.id)"
      />
    </div>

    <div class="sp-toolbar__separator" />

    <div class="sp-toolbar__group">
      <SPToolbarButton
        v-for="tool in getToolsByGroup('modify')"
        :key="tool.id"
        :icon="tool.icon"
        :label="tool.label"
        :shortcut="tool.shortcut"
        :active="activeTool === tool.id"
        @click="selectTool(tool.id)"
      />
    </div>
  </div>
</template>

<style scoped>
  .sp-toolbar {
    display: flex;
    align-items: center;
    gap: var(--sp-space-1);
    padding: var(--sp-space-1);
    background-color: var(--sp-bg-surface);
    border: var(--sp-border-width) solid var(--sp-border);
  }

  .sp-toolbar__group {
    display: flex;
    align-items: center;
    gap: var(--sp-space-1);
  }

  .sp-toolbar__separator {
    width: var(--sp-border-width);
    height: 24px;
    background-color: var(--sp-border);
    margin: 0 var(--sp-space-1);
  }
</style>
