<script setup lang="ts">
  import { computed } from 'vue'
  import { useSketchStore } from '@/stores/sketch'

  const sketchStore = useSketchStore()

  interface ConstraintIndicator {
    id: string
    type: string
    x: number
    y: number
    symbol: string
  }

  const indicators = computed<ConstraintIndicator[]>(() => {
    const result: ConstraintIndicator[] = []

    for (const constraint of sketchStore.constraintList) {
      // Get position from first entity
      const entityId = constraint.entityIds[0]
      const entity = sketchStore.entities.get(entityId)

      if (!entity) continue

      let x = 0
      let y = 0

      // Get entity center position
      switch (entity.type) {
        case 'line': {
          const { start, end } = entity.data as { start: { x: number; y: number }; end: { x: number; y: number } }
          x = (start.x + end.x) / 2
          y = (start.y + end.y) / 2
          break
        }
        case 'circle': {
          const { center } = entity.data as { center: { x: number; y: number } }
          x = center.x
          y = center.y
          break
        }
      }

      // Get symbol for constraint type
      let symbol = '?'
      switch (constraint.type) {
        case 'horizontal':
          symbol = 'H'
          break
        case 'vertical':
          symbol = 'V'
          break
        case 'perpendicular':
          symbol = '\u27c2' // Perpendicular symbol
          break
        case 'parallel':
          symbol = '\u2225' // Parallel symbol
          break
        case 'coincident':
          symbol = '\u25cf' // Filled circle
          break
        case 'tangent':
          symbol = 'T'
          break
        case 'equal':
          symbol = '='
          break
        case 'fixed':
          symbol = '\u2693' // Anchor
          break
        case 'concentric':
          symbol = '\u25ce' // Bullseye
          break
      }

      result.push({
        id: constraint.id,
        type: constraint.type,
        x,
        y,
        symbol,
      })
    }

    return result
  })
</script>

<template>
  <div class="constraint-indicators">
    <div
      v-for="indicator in indicators"
      :key="indicator.id"
      class="constraint-indicator"
      :style="{
        left: `${indicator.x}px`,
        top: `${indicator.y}px`,
      }"
      :title="indicator.type"
    >
      {{ indicator.symbol }}
    </div>
  </div>
</template>

<style scoped>
  .constraint-indicators {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
  }

  .constraint-indicator {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    margin-left: -8px;
    margin-top: -8px;
    font-size: 10px;
    font-weight: var(--sp-font-weight-bold);
    color: var(--sp-accent);
    background-color: var(--sp-bg-surface);
    border: 1px solid var(--sp-accent);
    pointer-events: auto;
    cursor: help;
  }
</style>
