<script setup lang="ts">
  import {
    MousePointer2,
    Minus,
    Square,
    Circle,
    RotateCcw,
    Box,
    RefreshCw,
    Layers,
    Spline,
    Hexagon,
    Scissors,
    ArrowRight,
    Copy,
    FlipHorizontal,
    Ruler,
    Target,
    CornerDownRight,
    AlignVerticalSpaceAround,
    PenTool,
    Move,
    ZoomIn,
    Home,
    RotateCw,
    Maximize2,
    Eye,
    EyeOff,
    Trash2,
    Plus,
    Settings,
  } from 'lucide-vue-next'
  import { computed, type Component } from 'vue'

  export interface Props {
    icon: string
    label: string
    shortcut?: string
    active?: boolean
    disabled?: boolean
  }

  const props = withDefaults(defineProps<Props>(), {
    active: false,
    disabled: false,
  })

  defineEmits<{
    click: [event: MouseEvent]
  }>()

  // Map icon names to Lucide components
  const iconMap: Record<string, Component> = {
    // Select/navigate
    cursor: MousePointer2,
    select: MousePointer2,
    move: Move,
    pan: Move,
    zoom: ZoomIn,
    home: Home,
    fit: Maximize2,

    // Sketch draw tools
    line: Minus,
    rectangle: Square,
    circle: Circle,
    arc: RotateCcw,
    spline: PenTool,

    // Sketch modify tools
    trim: Scissors,
    extend: ArrowRight,
    offset: Copy,
    'mirror-sketch': FlipHorizontal,
    mirror: FlipHorizontal,

    // Constraint tools
    dimension: Ruler,
    coincident: Target,
    perpendicular: CornerDownRight,
    parallel: AlignVerticalSpaceAround,

    // 3D model tools
    extrude: Box,
    revolve: RefreshCw,
    boolean: Layers,
    fillet: Spline,
    chamfer: Hexagon,
    rotate: RotateCw,

    // General
    visible: Eye,
    hidden: EyeOff,
    delete: Trash2,
    add: Plus,
    settings: Settings,
  }

  const IconComponent = computed(() => iconMap[props.icon] || Square)
</script>

<template>
  <button
    class="sp-toolbar-button"
    :class="{ 'sp-toolbar-button--active': active, 'sp-toolbar-button--disabled': disabled }"
    :disabled="disabled"
    :title="`${label}${shortcut ? ` (${shortcut})` : ''}`"
    @click="$emit('click', $event)"
  >
    <span class="sp-toolbar-button__icon">
      <component :is="IconComponent" :size="18" :stroke-width="2" />
    </span>
  </button>
</template>

<style scoped>
  .sp-toolbar-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    background-color: transparent;
    border: var(--sp-border-width) solid transparent;
    color: var(--sp-text-secondary);
    transition: all var(--sp-transition-fast);
  }

  .sp-toolbar-button:hover:not(:disabled) {
    background-color: var(--sp-bg-hover);
    color: var(--sp-text);
    border-color: var(--sp-border);
  }

  .sp-toolbar-button--active {
    background-color: var(--sp-accent);
    color: var(--sp-text-inverse);
    border-color: var(--sp-accent);
  }

  .sp-toolbar-button--active:hover:not(:disabled) {
    background-color: var(--sp-accent-bright);
    border-color: var(--sp-accent-bright);
    color: var(--sp-text-inverse);
  }

  .sp-toolbar-button--disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .sp-toolbar-button__icon {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .sp-toolbar-button:focus-visible {
    outline: var(--sp-border-width) solid var(--sp-border-focus);
    outline-offset: 2px;
  }
</style>
