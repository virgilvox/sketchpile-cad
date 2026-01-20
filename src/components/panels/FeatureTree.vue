<script setup lang="ts">
  import { ref, computed } from 'vue'
  import SPPanel from '@/components/ui/SPPanel.vue'
  import SPTreeView, { type TreeNode } from '@/components/ui/SPTreeView.vue'
  import SPContextMenu, { type MenuItem } from '@/components/ui/SPContextMenu.vue'
  import { useFeatureTreeStore } from '@/stores/featureTree'

  const featureTreeStore = useFeatureTreeStore()

  const selectedNodeId = ref<string | null>(null)
  const contextMenuVisible = ref(false)
  const contextMenuX = ref(0)
  const contextMenuY = ref(0)
  const contextMenuNode = ref<TreeNode | null>(null)

  const treeNodes = computed<TreeNode[]>(() => {
    const bodies = featureTreeStore.bodies.map((body) => ({
      id: body.id,
      label: body.name,
      type: 'body',
      children: featureTreeStore.features
        .filter((f) => f.bodyId === body.id)
        .map((f) => ({
          id: f.id,
          label: f.name,
          type: f.type,
          disabled: f.suppressed,
        })),
    }))

    const ungroupedFeatures = featureTreeStore.features
      .filter((f) => !f.bodyId)
      .map((f) => ({
        id: f.id,
        label: f.name,
        type: f.type,
        disabled: f.suppressed,
      }))

    return [
      {
        id: 'origin',
        label: 'Origin',
        type: 'origin',
        children: [
          { id: 'plane-xy', label: 'XY Plane', type: 'plane' },
          { id: 'plane-xz', label: 'XZ Plane', type: 'plane' },
          { id: 'plane-yz', label: 'YZ Plane', type: 'plane' },
        ],
      },
      ...bodies,
      ...ungroupedFeatures,
    ]
  })

  const contextMenuItems = computed<MenuItem[]>(() => {
    if (!contextMenuNode.value) return []

    const items: MenuItem[] = []

    if (contextMenuNode.value.type === 'plane') {
      items.push({ id: 'create-sketch', label: 'Create Sketch' })
    }

    if (['sketch', 'extrude', 'revolve', 'fillet', 'chamfer'].includes(contextMenuNode.value.type || '')) {
      items.push(
        { id: 'edit', label: 'Edit Feature', shortcut: 'Enter' },
        { id: 'rename', label: 'Rename', shortcut: 'F2' },
        { id: 'separator-1', label: '', separator: true },
        { id: 'suppress', label: contextMenuNode.value.disabled ? 'Unsuppress' : 'Suppress' },
        { id: 'separator-2', label: '', separator: true },
        { id: 'delete', label: 'Delete', shortcut: 'Del' }
      )
    }

    if (contextMenuNode.value.type === 'body') {
      items.push(
        { id: 'rename', label: 'Rename', shortcut: 'F2' },
        { id: 'export-stl', label: 'Export as STL...' },
        { id: 'separator-1', label: '', separator: true },
        { id: 'delete', label: 'Delete Body', shortcut: 'Del' }
      )
    }

    return items
  })

  function handleNodeSelect(node: TreeNode) {
    selectedNodeId.value = node.id
    featureTreeStore.selectFeature(node.id)
  }

  function handleNodeContext(event: MouseEvent, node: TreeNode) {
    contextMenuNode.value = node
    contextMenuX.value = event.clientX
    contextMenuY.value = event.clientY
    contextMenuVisible.value = true
  }

  function handleContextMenuSelect(item: MenuItem) {
    if (!contextMenuNode.value) return

    switch (item.id) {
      case 'create-sketch':
        featureTreeStore.createSketchOnPlane(contextMenuNode.value.id)
        break
      case 'edit':
        // Check if this is a sketch feature
        if (contextMenuNode.value.type === 'sketch') {
          featureTreeStore.editSketch(contextMenuNode.value.id)
        } else {
          featureTreeStore.editFeature(contextMenuNode.value.id)
        }
        break
      case 'suppress':
        featureTreeStore.toggleSuppression(contextMenuNode.value.id)
        break
      case 'delete':
        featureTreeStore.deleteFeature(contextMenuNode.value.id)
        break
    }
  }
</script>

<template>
  <div class="feature-tree">
    <SPPanel title="Browser" :collapsible="false" no-padding>
      <SPTreeView
        :nodes="treeNodes"
        :selected-id="selectedNodeId"
        @node-select="handleNodeSelect"
        @node-context="handleNodeContext"
      />
    </SPPanel>

    <SPPanel title="Timeline" default-collapsed>
      <div class="timeline-placeholder">
        <span class="timeline-text">Feature history timeline</span>
      </div>
    </SPPanel>

    <SPContextMenu
      v-model="contextMenuVisible"
      :items="contextMenuItems"
      :x="contextMenuX"
      :y="contextMenuY"
      @select="handleContextMenuSelect"
    />
  </div>
</template>

<style scoped>
  .feature-tree {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
  }

  .timeline-placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 60px;
    color: var(--sp-text-muted);
  }

  .timeline-text {
    font-size: var(--sp-font-size-xs);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
</style>
