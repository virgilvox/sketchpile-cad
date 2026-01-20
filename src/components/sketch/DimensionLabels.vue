<script setup lang="ts">
  import { computed, ref } from 'vue'
  import { useSketchStore } from '@/stores/sketch'

  const sketchStore = useSketchStore()

  interface DimensionLabel {
    id: string
    type: 'distance' | 'angle' | 'radius' | 'diameter'
    value: number
    x: number
    y: number
    angle: number
    entityIds: string[]
  }

  const editingDimensionId = ref<string | null>(null)
  const editValue = ref('')

  const dimensions = computed<DimensionLabel[]>(() => {
    const result: DimensionLabel[] = []

    for (const constraint of sketchStore.constraintList) {
      if (!['distance', 'angle', 'radius', 'diameter'].includes(constraint.type)) {
        continue
      }

      if (constraint.value === undefined) continue

      // Calculate position and angle for the dimension label
      let x = 0
      let y = 0
      let angle = 0

      const entity = sketchStore.entities.get(constraint.entityIds[0])
      if (!entity) continue

      if (constraint.type === 'distance' && entity.type === 'line') {
        const { start, end } = entity.data as { start: { x: number; y: number }; end: { x: number; y: number } }
        x = (start.x + end.x) / 2
        y = (start.y + end.y) / 2 + 15
        angle = Math.atan2(end.y - start.y, end.x - start.x)
      } else if (constraint.type === 'radius' && entity.type === 'circle') {
        const { center, radius } = entity.data as { center: { x: number; y: number }; radius: number }
        x = center.x + radius / 2
        y = center.y + 15
      }

      result.push({
        id: constraint.id,
        type: constraint.type as DimensionLabel['type'],
        value: constraint.value,
        x,
        y,
        angle,
        entityIds: constraint.entityIds,
      })
    }

    return result
  })

  function startEditing(dimension: DimensionLabel) {
    editingDimensionId.value = dimension.id
    editValue.value = dimension.value.toString()
  }

  function finishEditing() {
    if (editingDimensionId.value) {
      const value = parseFloat(editValue.value)
      if (!isNaN(value) && value > 0) {
        sketchStore.constraints.get(editingDimensionId.value)!.value = value
      }
    }
    editingDimensionId.value = null
    editValue.value = ''
  }

  function cancelEditing() {
    editingDimensionId.value = null
    editValue.value = ''
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      finishEditing()
    } else if (event.key === 'Escape') {
      cancelEditing()
    }
  }

  function formatValue(dimension: DimensionLabel): string {
    if (dimension.type === 'angle') {
      return `${dimension.value.toFixed(1)}deg`
    }
    return `${dimension.value.toFixed(2)}`
  }
</script>

<template>
  <div class="dimension-labels">
    <div
      v-for="dimension in dimensions"
      :key="dimension.id"
      class="dimension-label"
      :class="`dimension-label--${dimension.type}`"
      :style="{
        left: `${dimension.x}px`,
        top: `${dimension.y}px`,
      }"
      @dblclick="startEditing(dimension)"
    >
      <template v-if="editingDimensionId === dimension.id">
        <input
          v-model="editValue"
          type="number"
          class="dimension-input"
          autofocus
          @blur="finishEditing"
          @keydown="handleKeydown"
        >
      </template>
      <template v-else>
        <span class="dimension-value">{{ formatValue(dimension) }}</span>
        <span v-if="dimension.type !== 'angle'" class="dimension-unit">mm</span>
      </template>
    </div>
  </div>
</template>

<style scoped>
  .dimension-labels {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
  }

  .dimension-label {
    position: absolute;
    display: flex;
    align-items: center;
    gap: var(--sp-space-1);
    padding: 2px 6px;
    font-size: var(--sp-font-size-xs);
    font-family: var(--sp-font-mono);
    background-color: var(--sp-bg-surface);
    border: 1px solid var(--sp-border);
    pointer-events: auto;
    cursor: pointer;
    transform: translate(-50%, -50%);
    white-space: nowrap;
  }

  .dimension-label:hover {
    border-color: var(--sp-accent);
  }

  .dimension-value {
    color: var(--sp-text);
    font-weight: var(--sp-font-weight-medium);
  }

  .dimension-unit {
    color: var(--sp-text-muted);
    font-size: 9px;
  }

  .dimension-label--distance {
    color: var(--sp-text);
  }

  .dimension-label--radius,
  .dimension-label--diameter {
    color: var(--sp-accent);
  }

  .dimension-label--angle {
    color: var(--sp-warning);
  }

  .dimension-input {
    width: 60px;
    padding: 2px 4px;
    font-family: var(--sp-font-mono);
    font-size: var(--sp-font-size-xs);
    color: var(--sp-text);
    background-color: var(--sp-bg-primary);
    border: 1px solid var(--sp-accent);
    text-align: right;
  }

  .dimension-input:focus {
    outline: none;
  }
</style>
