<script setup lang="ts">
  import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
  import { ListTree, Settings2 } from 'lucide-vue-next'
  import Viewport from '@/components/viewport/Viewport.vue'
  import FeatureTree from '@/components/panels/FeatureTree.vue'
  import PropertyPanel from '@/components/panels/PropertyPanel.vue'
  import ToolPanel from '@/components/panels/ToolPanel.vue'
  import SPToolbar from '@/components/ui/SPToolbar.vue'
  import SketchEditor from '@/components/sketch/SketchEditor.vue'
  import ExtrudeDialog from '@/components/dialogs/ExtrudeDialog.vue'
  import { useSketchStore } from '@/stores/sketch'
  import { useFeatureTreeStore } from '@/stores/featureTree'

  const sketchStore = useSketchStore()
  const featureTreeStore = useFeatureTreeStore()

  // Panel visibility state
  const leftPanelVisible = ref(true)
  const rightPanelVisible = ref(true)
  const leftPanelWidth = ref(280)
  const rightPanelWidth = ref(300)

  // Active tool state
  const activeTool = ref<string | null>(null)

  // Document info
  const documentName = ref('Untitled')
  const isModified = ref(false)

  const documentTitle = computed(() => {
    return isModified.value ? `${documentName.value}*` : documentName.value
  })

  // Sketch mode
  const isSketchMode = computed(() => sketchStore.isEditing)

  // Resizing state
  const isResizingLeft = ref(false)
  const isResizingRight = ref(false)

  function startResizeLeft(e: MouseEvent) {
    isResizingLeft.value = true
    const startX = e.clientX
    const startWidth = leftPanelWidth.value

    function onMouseMove(moveEvent: MouseEvent) {
      const delta = moveEvent.clientX - startX
      leftPanelWidth.value = Math.max(200, Math.min(500, startWidth + delta))
    }

    function onMouseUp() {
      isResizingLeft.value = false
      document.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseup', onMouseUp)
    }

    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseup', onMouseUp)
  }

  function startResizeRight(e: MouseEvent) {
    isResizingRight.value = true
    const startX = e.clientX
    const startWidth = rightPanelWidth.value

    function onMouseMove(moveEvent: MouseEvent) {
      const delta = startX - moveEvent.clientX
      rightPanelWidth.value = Math.max(200, Math.min(500, startWidth + delta))
    }

    function onMouseUp() {
      isResizingRight.value = false
      document.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseup', onMouseUp)
    }

    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseup', onMouseUp)
  }

  function toggleLeftPanel() {
    leftPanelVisible.value = !leftPanelVisible.value
  }

  function toggleRightPanel() {
    rightPanelVisible.value = !rightPanelVisible.value
  }

  // Extrude dialog state
  const showExtrudeDialog = ref(false)
  const extrudeSketchId = ref<string | undefined>(undefined)

  function setActiveTool(tool: string | null) {
    activeTool.value = tool

    // Handle model tools that open dialogs
    if (tool === 'extrude') {
      // Check if there are sketches available
      const sketches = featureTreeStore.features.filter((f) => f.type === 'sketch')
      if (sketches.length > 0) {
        // If we have a selected sketch, use it
        const selectedId = featureTreeStore.selectedFeatureId
        const selectedFeature = selectedId ? featureTreeStore.getFeatureById(selectedId) : null
        if (selectedFeature?.type === 'sketch') {
          extrudeSketchId.value = selectedFeature.id
        } else {
          extrudeSketchId.value = sketches[sketches.length - 1].id // Use most recent sketch
        }
        showExtrudeDialog.value = true
      }
      // Reset tool after opening dialog
      activeTool.value = null
    }
  }

  function handleExtrude(params: {
    sketchId: string
    distance: number
    direction: 'normal' | 'symmetric' | 'two-sides'
    operation: 'new' | 'join' | 'cut' | 'intersect'
    draftAngle: number
  }) {
    featureTreeStore.createExtrude(params.sketchId, params.distance, {
      direction: params.direction,
      operation: params.operation,
      draftAngle: params.draftAngle,
    })
    showExtrudeDialog.value = false
  }

  // Keyboard shortcuts
  function handleKeydown(event: KeyboardEvent) {
    // Don't trigger shortcuts when typing in inputs
    if (
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLTextAreaElement
    ) {
      return
    }

    // Sketch mode shortcuts
    if (isSketchMode.value) {
      switch (event.key.toLowerCase()) {
        case 'l':
          sketchStore.setTool('line')
          break
        case 'r':
          sketchStore.setTool('rectangle')
          break
        case 'c':
          sketchStore.setTool('circle')
          break
        case 'a':
          sketchStore.setTool('arc')
          break
        case 'escape':
          sketchStore.setTool(null)
          sketchStore.clearDrawingPoints()
          break
      }
      return
    }

    // 3D mode shortcuts
    switch (event.key.toLowerCase()) {
      case 'e':
        setActiveTool('extrude')
        break
      case '1':
        if (event.ctrlKey || event.metaKey) {
          event.preventDefault()
          toggleLeftPanel()
        }
        break
      case '2':
        if (event.ctrlKey || event.metaKey) {
          event.preventDefault()
          toggleRightPanel()
        }
        break
    }
  }

  // Add keyboard listener on mount
  onMounted(() => {
    window.addEventListener('keydown', handleKeydown)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeydown)
  })
</script>

<template>
  <div class="app-container">
    <!-- Header Bar -->
    <header class="app-header">
      <div class="header-left">
        <div class="app-logo">
          <span class="logo-text">SKETCHPILE</span>
          <span class="logo-version">v0.1</span>
        </div>
        <div class="document-name">{{ documentTitle }}</div>
      </div>
      <div class="header-center">
        <SPToolbar :active-tool="activeTool" @tool-select="setActiveTool" />
      </div>
      <div class="header-right">
        <button
          class="header-button"
          :class="{ active: leftPanelVisible }"
          title="Toggle Feature Tree (Ctrl+1)"
          @click="toggleLeftPanel"
        >
          <ListTree :size="16" />
          <span>TREE</span>
        </button>
        <button
          class="header-button"
          :class="{ active: rightPanelVisible }"
          title="Toggle Properties (Ctrl+2)"
          @click="toggleRightPanel"
        >
          <Settings2 :size="16" />
          <span>PROPS</span>
        </button>
      </div>
    </header>

    <!-- Main Content Area -->
    <main class="app-main">
      <!-- Left Panel (Feature Tree) -->
      <aside
        v-if="leftPanelVisible"
        class="panel panel-left"
        :style="{ width: `${leftPanelWidth}px` }"
      >
        <FeatureTree />
        <div class="resize-handle resize-handle-right" @mousedown.prevent="startResizeLeft" />
      </aside>

      <!-- Viewport Container -->
      <div class="viewport-container">
        <Viewport v-show="!isSketchMode" :active-tool="activeTool" />
        <SketchEditor v-if="isSketchMode" />
        <ToolPanel v-if="activeTool && !isSketchMode" :tool="activeTool" class="tool-panel-overlay" />
      </div>

      <!-- Right Panel (Properties) -->
      <aside
        v-if="rightPanelVisible"
        class="panel panel-right"
        :style="{ width: `${rightPanelWidth}px` }"
      >
        <div class="resize-handle resize-handle-left" @mousedown.prevent="startResizeRight" />
        <PropertyPanel />
      </aside>
    </main>

    <!-- Status Bar -->
    <footer class="app-footer">
      <div class="status-left">
        <span class="status-item">Units: mm</span>
        <span class="status-separator">|</span>
        <span class="status-item">Grid: 10mm</span>
      </div>
      <div class="status-center">
        <span v-if="activeTool" class="status-item">Tool: {{ activeTool }}</span>
        <span v-else-if="isSketchMode" class="status-item status-item--sketch">SKETCH MODE</span>
      </div>
      <div class="status-right">
        <span class="status-item">Ready</span>
      </div>
    </footer>

    <!-- Dialogs -->
    <ExtrudeDialog
      v-model="showExtrudeDialog"
      :sketch-id="extrudeSketchId"
      @extrude="handleExtrude"
    />
  </div>
</template>

<style scoped>
  .app-container {
    display: flex;
    flex-direction: column;
    height: 100vh;
    width: 100vw;
    background-color: var(--sp-bg-primary);
    color: var(--sp-text);
    overflow: hidden;
  }

  /* Header */
  .app-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: var(--sp-header-height);
    padding: 0 var(--sp-space-3);
    background-color: var(--sp-bg-secondary);
    border-bottom: var(--sp-border-width) solid var(--sp-border);
    flex-shrink: 0;
  }

  .header-left,
  .header-right {
    display: flex;
    align-items: center;
    gap: var(--sp-space-3);
  }

  .header-center {
    flex: 1;
    display: flex;
    justify-content: center;
  }

  .app-logo {
    display: flex;
    align-items: baseline;
    gap: var(--sp-space-2);
  }

  .logo-text {
    font-size: var(--sp-font-size-lg);
    font-weight: var(--sp-font-weight-bold);
    color: var(--sp-accent);
    letter-spacing: 0.1em;
  }

  .logo-version {
    font-size: var(--sp-font-size-xs);
    color: var(--sp-text-muted);
  }

  .document-name {
    font-size: var(--sp-font-size-sm);
    color: var(--sp-text-secondary);
    padding-left: var(--sp-space-3);
    border-left: var(--sp-border-width-thin) solid var(--sp-border);
  }

  .header-button {
    display: flex;
    align-items: center;
    gap: var(--sp-space-1);
    padding: var(--sp-space-1) var(--sp-space-3);
    font-size: var(--sp-font-size-xs);
    font-weight: var(--sp-font-weight-medium);
    color: var(--sp-text-secondary);
    background-color: transparent;
    border: var(--sp-border-width) solid var(--sp-border);
    transition: all var(--sp-transition-fast);
    letter-spacing: 0.05em;
    cursor: pointer;
  }

  .header-button:hover {
    background-color: var(--sp-bg-hover);
    color: var(--sp-text);
  }

  .header-button.active {
    background-color: var(--sp-accent);
    color: var(--sp-text-inverse);
    border-color: var(--sp-accent);
  }

  /* Main Content */
  .app-main {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  /* Panels */
  .panel {
    display: flex;
    flex-direction: column;
    background-color: var(--sp-bg-secondary);
    border-color: var(--sp-border);
    flex-shrink: 0;
    position: relative;
  }

  .panel-left {
    border-right: var(--sp-border-width) solid var(--sp-border);
  }

  .panel-right {
    border-left: var(--sp-border-width) solid var(--sp-border);
  }

  /* Resize Handles */
  .resize-handle {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 6px;
    cursor: col-resize;
    z-index: 10;
  }

  .resize-handle:hover {
    background-color: var(--sp-accent);
    opacity: 0.3;
  }

  .resize-handle-right {
    right: -3px;
  }

  .resize-handle-left {
    left: -3px;
  }

  /* Viewport */
  .viewport-container {
    flex: 1;
    min-width: 0;
    position: relative;
    background-color: var(--sp-bg-primary);
  }

  .tool-panel-overlay {
    position: absolute;
    top: var(--sp-space-3);
    left: var(--sp-space-3);
    z-index: var(--sp-z-overlay);
  }

  /* Footer / Status Bar */
  .app-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: var(--sp-footer-height);
    padding: 0 var(--sp-space-3);
    background-color: var(--sp-bg-secondary);
    border-top: var(--sp-border-width) solid var(--sp-border);
    flex-shrink: 0;
  }

  .status-left,
  .status-center,
  .status-right {
    display: flex;
    align-items: center;
    gap: var(--sp-space-2);
  }

  .status-item {
    font-size: var(--sp-font-size-xs);
    color: var(--sp-text-secondary);
  }

  .status-separator {
    color: var(--sp-text-muted);
  }

  .status-item--sketch {
    color: var(--sp-accent);
    font-weight: var(--sp-font-weight-bold);
  }
</style>
