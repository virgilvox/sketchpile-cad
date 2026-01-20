<script setup lang="ts">
  import { ref, computed, type Component } from 'vue'
  import {
    ChevronRight,
    Grid3x3,
    Box,
    Cuboid,
    Circle,
    Crosshair,
    Layers,
    RefreshCw,
    Spline,
    Hexagon,
    FlipHorizontal,
    PenLine,
  } from 'lucide-vue-next'

  export interface TreeNode {
    id: string
    label: string
    icon?: string
    type?: string
    children?: TreeNode[]
    expanded?: boolean
    selected?: boolean
    disabled?: boolean
    data?: unknown
  }

  export interface Props {
    nodes: TreeNode[]
    selectedId?: string | null
  }

  defineProps<Props>()

  const emit = defineEmits<{
    'node-select': [node: TreeNode]
    'node-toggle': [node: TreeNode]
    'node-context': [event: MouseEvent, node: TreeNode]
  }>()

  const expandedNodes = ref<Set<string>>(new Set(['origin']))

  // Map node types to Lucide icons
  const iconMap: Record<string, Component> = {
    origin: Crosshair,
    plane: Grid3x3,
    body: Cuboid,
    sketch: PenLine,
    extrude: Box,
    revolve: RefreshCw,
    boolean: Layers,
    fillet: Spline,
    chamfer: Hexagon,
    mirror: FlipHorizontal,
    feature: Circle,
  }

  function isExpanded(nodeId: string): boolean {
    return expandedNodes.value.has(nodeId)
  }

  function toggleNode(node: TreeNode) {
    if (node.children && node.children.length > 0) {
      if (expandedNodes.value.has(node.id)) {
        expandedNodes.value.delete(node.id)
      } else {
        expandedNodes.value.add(node.id)
      }
      emit('node-toggle', node)
    }
  }

  function selectNode(node: TreeNode) {
    if (!node.disabled) {
      emit('node-select', node)
    }
  }

  function handleContextMenu(event: MouseEvent, node: TreeNode) {
    event.preventDefault()
    emit('node-context', event, node)
  }

  function getIconComponent(node: TreeNode): Component {
    if (node.type && iconMap[node.type]) {
      return iconMap[node.type]
    }
    return iconMap.feature
  }
</script>

<template>
  <div class="sp-tree-view">
    <template v-for="node in nodes" :key="node.id">
      <div
        class="sp-tree-node"
        :class="{
          'sp-tree-node--selected': selectedId === node.id,
          'sp-tree-node--disabled': node.disabled,
          'sp-tree-node--has-children': node.children && node.children.length > 0,
        }"
      >
        <div
          class="sp-tree-node__content"
          @click="selectNode(node)"
          @dblclick="toggleNode(node)"
          @contextmenu="handleContextMenu($event, node)"
        >
          <button
            v-if="node.children && node.children.length > 0"
            class="sp-tree-node__toggle"
            @click.stop="toggleNode(node)"
          >
            <ChevronRight
              :size="12"
              :class="{ 'sp-tree-node__toggle--expanded': isExpanded(node.id) }"
            />
          </button>
          <span v-else class="sp-tree-node__spacer" />

          <span class="sp-tree-node__icon">
            <component :is="getIconComponent(node)" :size="14" :stroke-width="2" />
          </span>

          <span class="sp-tree-node__label">{{ node.label }}</span>
        </div>

        <div v-if="node.children && isExpanded(node.id)" class="sp-tree-node__children">
          <SPTreeView
            :nodes="node.children"
            :selected-id="selectedId"
            @node-select="emit('node-select', $event)"
            @node-toggle="emit('node-toggle', $event)"
            @node-context="(event: MouseEvent, node: TreeNode) => emit('node-context', event, node)"
          />
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
  .sp-tree-view {
    display: flex;
    flex-direction: column;
  }

  .sp-tree-node {
    display: flex;
    flex-direction: column;
  }

  .sp-tree-node__content {
    display: flex;
    align-items: center;
    gap: var(--sp-space-1);
    padding: var(--sp-space-1) var(--sp-space-2);
    cursor: pointer;
    transition: background-color var(--sp-transition-fast);
    user-select: none;
  }

  .sp-tree-node__content:hover {
    background-color: var(--sp-bg-hover);
  }

  .sp-tree-node--selected > .sp-tree-node__content {
    background-color: var(--sp-accent-bg);
    border-left: 2px solid var(--sp-accent);
  }

  .sp-tree-node--disabled > .sp-tree-node__content {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .sp-tree-node__toggle {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    padding: 0;
    background: transparent;
    border: none;
    color: var(--sp-text-secondary);
    cursor: pointer;
  }

  .sp-tree-node__toggle svg {
    transition: transform var(--sp-transition-fast);
  }

  .sp-tree-node__toggle--expanded {
    transform: rotate(90deg);
  }

  .sp-tree-node__spacer {
    width: 16px;
  }

  .sp-tree-node__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    color: var(--sp-text-secondary);
  }

  .sp-tree-node--selected .sp-tree-node__icon {
    color: var(--sp-accent);
  }

  .sp-tree-node__label {
    flex: 1;
    font-size: var(--sp-font-size-sm);
    color: var(--sp-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sp-tree-node__children {
    padding-left: var(--sp-space-4);
  }
</style>
