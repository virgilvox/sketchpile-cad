<script setup lang="ts">
  import { ref, onMounted, onUnmounted, watch } from 'vue'
  import { useSketchStore, type Point2D } from '@/stores/sketch'
  import { useUIStore } from '@/stores/ui'
  import { useSnapping } from '@/composables/useSnapping'
  import SketchToolbar from './SketchToolbar.vue'
  import ConstraintIndicators from './ConstraintIndicators.vue'
  import DimensionLabels from './DimensionLabels.vue'

  const sketchStore = useSketchStore()
  const uiStore = useUIStore()
  const snapping = useSnapping()

  const canvasRef = ref<HTMLCanvasElement | null>(null)
  const ctx = ref<CanvasRenderingContext2D | null>(null)

  // Canvas state
  const scale = ref(1)
  const panOffset = ref({ x: 0, y: 0 })
  const cursorPosition = ref<Point2D>({ x: 0, y: 0 })
  const snappedPosition = ref<Point2D | null>(null)
  const isPanning = ref(false)
  const lastPanPoint = ref<Point2D | null>(null)

  // Colors (resolved from CSS variables at mount)
  const colors = {
    bgPrimary: '#0a0a0a',
    geometry: '#ffffff',
    construction: '#888888',
    selected: '#00aaff',
    accent: '#00ff88',
    gridMinor: '#1a1a1a',
    gridMajor: '#333333',
    axisX: '#ff4444',
    axisY: '#44ff44',
  }

  // Convert screen to sketch coordinates
  function screenToSketch(screenX: number, screenY: number): Point2D {
    const canvas = canvasRef.value
    if (!canvas) return { x: 0, y: 0 }

    const rect = canvas.getBoundingClientRect()
    const centerX = rect.width / 2
    const centerY = rect.height / 2

    return {
      x: (screenX - rect.left - centerX - panOffset.value.x) / scale.value,
      y: -(screenY - rect.top - centerY - panOffset.value.y) / scale.value,
    }
  }

  // Convert sketch to screen coordinates
  function sketchToScreen(sketchX: number, sketchY: number): Point2D {
    const canvas = canvasRef.value
    if (!canvas) return { x: 0, y: 0 }

    const rect = canvas.getBoundingClientRect()
    const centerX = rect.width / 2
    const centerY = rect.height / 2

    return {
      x: sketchX * scale.value + centerX + panOffset.value.x,
      y: -sketchY * scale.value + centerY + panOffset.value.y,
    }
  }

  // Draw the sketch
  function draw() {
    const canvas = canvasRef.value
    if (!canvas || !ctx.value) return

    const c = ctx.value
    const width = canvas.width
    const height = canvas.height

    // Clear
    c.fillStyle = colors.bgPrimary
    c.fillRect(0, 0, width, height)

    // Draw grid
    if (uiStore.viewportSettings.showGrid) {
      drawGrid(c, width, height)
    }

    // Draw axes
    if (uiStore.viewportSettings.showAxes) {
      drawAxes(c, width, height)
    }

    // Draw entities
    for (const entity of sketchStore.entityList) {
      drawEntity(c, entity)
    }

    // Draw preview entity
    if (sketchStore.previewEntity) {
      drawEntity(c, sketchStore.previewEntity, true)
    }

    // Draw snap indicator
    if (snappedPosition.value) {
      drawSnapIndicator(c, snappedPosition.value)
    }
  }

  function drawGrid(c: CanvasRenderingContext2D, width: number, height: number) {
    const gridSize = 10 * scale.value
    const centerX = width / 2 + panOffset.value.x
    const centerY = height / 2 + panOffset.value.y

    c.strokeStyle = colors.gridMinor
    c.lineWidth = 1

    // Vertical lines
    for (let x = centerX % gridSize; x < width; x += gridSize) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x, height)
      c.stroke()
    }

    // Horizontal lines
    for (let y = centerY % gridSize; y < height; y += gridSize) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(width, y)
      c.stroke()
    }

    // Major grid (every 100mm)
    const majorGridSize = 100 * scale.value
    c.strokeStyle = colors.gridMajor

    for (let x = centerX % majorGridSize; x < width; x += majorGridSize) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x, height)
      c.stroke()
    }

    for (let y = centerY % majorGridSize; y < height; y += majorGridSize) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(width, y)
      c.stroke()
    }
  }

  function drawAxes(c: CanvasRenderingContext2D, width: number, height: number) {
    const centerX = width / 2 + panOffset.value.x
    const centerY = height / 2 + panOffset.value.y

    // X axis (red)
    c.strokeStyle = colors.axisX
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(0, centerY)
    c.lineTo(width, centerY)
    c.stroke()

    // Y axis (green)
    c.strokeStyle = colors.axisY
    c.beginPath()
    c.moveTo(centerX, 0)
    c.lineTo(centerX, height)
    c.stroke()

    // Origin marker
    c.fillStyle = colors.geometry
    c.beginPath()
    c.arc(centerX, centerY, 4, 0, Math.PI * 2)
    c.fill()
  }

  function drawEntity(c: CanvasRenderingContext2D, entity: { type: string; construction: boolean; selected: boolean; data: Record<string, unknown> }, isPreview = false) {
    const alpha = isPreview ? 0.5 : 1
    const color = entity.construction
      ? colors.construction
      : entity.selected
        ? colors.selected
        : colors.geometry

    c.strokeStyle = color
    c.fillStyle = color
    c.lineWidth = entity.selected ? 2 : 1.5
    c.globalAlpha = alpha

    switch (entity.type) {
      case 'line': {
        const { start, end } = entity.data as { start: Point2D; end: Point2D }
        const screenStart = sketchToScreen(start.x, start.y)
        const screenEnd = sketchToScreen(end.x, end.y)

        c.beginPath()
        c.moveTo(screenStart.x, screenStart.y)
        c.lineTo(screenEnd.x, screenEnd.y)
        c.stroke()

        // Draw endpoints
        c.beginPath()
        c.arc(screenStart.x, screenStart.y, 3, 0, Math.PI * 2)
        c.fill()
        c.beginPath()
        c.arc(screenEnd.x, screenEnd.y, 3, 0, Math.PI * 2)
        c.fill()
        break
      }

      case 'circle': {
        const { center, radius } = entity.data as { center: Point2D; radius: number }
        const screenCenter = sketchToScreen(center.x, center.y)
        const screenRadius = radius * scale.value

        c.beginPath()
        c.arc(screenCenter.x, screenCenter.y, screenRadius, 0, Math.PI * 2)
        c.stroke()

        // Draw center
        c.beginPath()
        c.arc(screenCenter.x, screenCenter.y, 3, 0, Math.PI * 2)
        c.fill()
        break
      }

      case 'arc': {
        const { center, radius, startAngle, endAngle } = entity.data as {
          center: Point2D
          radius: number
          startAngle: number
          endAngle: number
        }
        const screenCenter = sketchToScreen(center.x, center.y)
        const screenRadius = radius * scale.value

        c.beginPath()
        c.arc(screenCenter.x, screenCenter.y, screenRadius, -startAngle, -endAngle, true)
        c.stroke()
        break
      }
    }

    c.globalAlpha = 1
  }

  function drawSnapIndicator(c: CanvasRenderingContext2D, point: Point2D) {
    const screen = sketchToScreen(point.x, point.y)

    c.strokeStyle = colors.accent
    c.lineWidth = 2

    // Draw crosshair
    c.beginPath()
    c.moveTo(screen.x - 10, screen.y)
    c.lineTo(screen.x + 10, screen.y)
    c.moveTo(screen.x, screen.y - 10)
    c.lineTo(screen.x, screen.y + 10)
    c.stroke()

    // Draw circle
    c.beginPath()
    c.arc(screen.x, screen.y, 6, 0, Math.PI * 2)
    c.stroke()
  }

  // Event handlers
  function handleMouseMove(event: MouseEvent) {
    const sketchPos = screenToSketch(event.clientX, event.clientY)
    cursorPosition.value = sketchPos

    // Check for snap
    if (sketchStore.constraintSnap) {
      const snap = snapping.findSnap(sketchPos.x, sketchPos.y)
      snappedPosition.value = snap ? { x: snap.x, y: snap.y } : null
    }

    // Handle panning
    if (isPanning.value && lastPanPoint.value) {
      const deltaX = event.clientX - lastPanPoint.value.x
      const deltaY = event.clientY - lastPanPoint.value.y
      panOffset.value.x += deltaX
      panOffset.value.y += deltaY
      lastPanPoint.value = { x: event.clientX, y: event.clientY }
    }

    draw()
  }

  function handleMouseDown(event: MouseEvent) {
    if (event.button === 1 || (event.button === 0 && event.altKey)) {
      // Middle mouse or Alt+left for panning
      isPanning.value = true
      lastPanPoint.value = { x: event.clientX, y: event.clientY }
      return
    }

    const pos = snappedPosition.value || cursorPosition.value
    sketchStore.addDrawingPoint(pos)

    // Tool-specific handling
    const tool = sketchStore.currentTool
    if (tool === 'line') {
      if (sketchStore.drawingPoints.length >= 2) {
        const points = sketchStore.drawingPoints
        sketchStore.createLine(points[0], points[1])
        sketchStore.clearDrawingPoints()
      }
    } else if (tool === 'circle') {
      if (sketchStore.drawingPoints.length >= 2) {
        const [center, edge] = sketchStore.drawingPoints
        const radius = Math.sqrt((edge.x - center.x) ** 2 + (edge.y - center.y) ** 2)
        sketchStore.createCircle(center, radius)
        sketchStore.clearDrawingPoints()
      }
    } else if (tool === 'rectangle') {
      if (sketchStore.drawingPoints.length >= 2) {
        const [corner1, corner2] = sketchStore.drawingPoints
        sketchStore.createRectangle(corner1, corner2)
        sketchStore.clearDrawingPoints()
      }
    }

    draw()
  }

  function handleMouseUp() {
    isPanning.value = false
    lastPanPoint.value = null
  }

  function handleWheel(event: WheelEvent) {
    event.preventDefault()

    const zoomFactor = event.deltaY > 0 ? 0.9 : 1.1
    const newScale = Math.max(0.1, Math.min(10, scale.value * zoomFactor))

    // Zoom towards cursor
    const sketchPos = screenToSketch(event.clientX, event.clientY)
    scale.value = newScale

    // Adjust pan to keep cursor position stable
    const newScreen = sketchToScreen(sketchPos.x, sketchPos.y)
    const canvas = canvasRef.value
    if (canvas) {
      const rect = canvas.getBoundingClientRect()
      panOffset.value.x += event.clientX - rect.left - newScreen.x
      panOffset.value.y += event.clientY - rect.top - newScreen.y
    }

    draw()
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      sketchStore.clearDrawingPoints()
      sketchStore.setPreviewEntity(null)
      draw()
    }
  }

  function handleResize() {
    const canvas = canvasRef.value
    if (!canvas) return

    const container = canvas.parentElement
    if (!container) return

    canvas.width = container.clientWidth
    canvas.height = container.clientHeight
    draw()
  }

  // Lifecycle
  onMounted(() => {
    if (canvasRef.value) {
      ctx.value = canvasRef.value.getContext('2d')
      handleResize()
    }

    window.addEventListener('resize', handleResize)
    window.addEventListener('keydown', handleKeydown)

    const resizeObserver = new ResizeObserver(handleResize)
    if (canvasRef.value?.parentElement) {
      resizeObserver.observe(canvasRef.value.parentElement)
    }
  })

  onUnmounted(() => {
    window.removeEventListener('resize', handleResize)
    window.removeEventListener('keydown', handleKeydown)
  })

  // Watch for entity changes
  watch(
    () => sketchStore.entityList,
    () => draw(),
    { deep: true }
  )
</script>

<template>
  <div class="sketch-editor">
    <SketchToolbar class="sketch-editor__toolbar" />

    <div class="sketch-editor__canvas-container">
      <canvas
        ref="canvasRef"
        class="sketch-editor__canvas"
        @mousemove="handleMouseMove"
        @mousedown="handleMouseDown"
        @mouseup="handleMouseUp"
        @wheel="handleWheel"
      />

      <ConstraintIndicators />
      <DimensionLabels />
    </div>

    <div class="sketch-editor__status">
      <span class="status-item">
        X: {{ cursorPosition.x.toFixed(2) }} Y: {{ cursorPosition.y.toFixed(2) }}
      </span>
      <span v-if="snappedPosition" class="status-item status-item--snap">
        SNAP
      </span>
      <span class="status-item">
        {{ sketchStore.constraintStatus.toUpperCase() }}
      </span>
    </div>
  </div>
</template>

<style scoped>
  .sketch-editor {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    background-color: var(--sp-bg-primary);
  }

  .sketch-editor__toolbar {
    flex-shrink: 0;
  }

  .sketch-editor__canvas-container {
    flex: 1;
    position: relative;
    overflow: hidden;
  }

  .sketch-editor__canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: crosshair;
  }

  .sketch-editor__status {
    display: flex;
    align-items: center;
    gap: var(--sp-space-4);
    padding: var(--sp-space-2) var(--sp-space-3);
    background-color: var(--sp-bg-secondary);
    border-top: var(--sp-border-width) solid var(--sp-border);
  }

  .status-item {
    font-size: var(--sp-font-size-xs);
    font-family: var(--sp-font-mono);
    color: var(--sp-text-secondary);
  }

  .status-item--snap {
    color: var(--sp-accent);
    font-weight: var(--sp-font-weight-bold);
  }
</style>
