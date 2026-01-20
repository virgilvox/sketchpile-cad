import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export type SelectionType = 'face' | 'edge' | 'vertex' | 'body' | 'feature' | 'sketch-entity'

export interface SelectionItem {
  id: string
  type: SelectionType
  bodyId?: string
  featureId?: string
  data?: unknown
}

export type SelectionMode = 'single' | 'multi' | 'chain' | 'loop'

export interface SelectionFilter {
  faces: boolean
  edges: boolean
  vertices: boolean
  bodies: boolean
}

export const useSelectionStore = defineStore('selection', () => {
  // State
  const items = ref<SelectionItem[]>([])
  const hoveredItem = ref<SelectionItem | null>(null)
  const mode = ref<SelectionMode>('single')
  const filter = ref<SelectionFilter>({
    faces: true,
    edges: true,
    vertices: false,
    bodies: true,
  })

  // Computed
  const hasSelection = computed(() => items.value.length > 0)

  const selectionCount = computed(() => items.value.length)

  const selectedFaces = computed(() => items.value.filter((i) => i.type === 'face'))

  const selectedEdges = computed(() => items.value.filter((i) => i.type === 'edge'))

  const selectedVertices = computed(() => items.value.filter((i) => i.type === 'vertex'))

  const selectedBodies = computed(() => items.value.filter((i) => i.type === 'body'))

  const selectedFeatureId = computed(() => {
    const featureSelection = items.value.find((i) => i.type === 'feature')
    return featureSelection?.id ?? null
  })

  const firstSelected = computed(() => (items.value.length > 0 ? items.value[0] : null))

  // Actions
  function select(item: SelectionItem, addToSelection = false) {
    if (!isFilteredType(item.type)) return

    if (mode.value === 'single' || !addToSelection) {
      items.value = [item]
    } else {
      // Check if already selected
      const existingIndex = items.value.findIndex((i) => i.id === item.id && i.type === item.type)
      if (existingIndex !== -1) {
        // Deselect if already selected
        items.value.splice(existingIndex, 1)
      } else {
        items.value.push(item)
      }
    }
  }

  function selectMultiple(newItems: SelectionItem[], addToSelection = false) {
    const filteredItems = newItems.filter((i) => isFilteredType(i.type))

    if (!addToSelection) {
      items.value = filteredItems
    } else {
      for (const item of filteredItems) {
        const existingIndex = items.value.findIndex((i) => i.id === item.id && i.type === item.type)
        if (existingIndex === -1) {
          items.value.push(item)
        }
      }
    }
  }

  function deselect(item: SelectionItem) {
    const index = items.value.findIndex((i) => i.id === item.id && i.type === item.type)
    if (index !== -1) {
      items.value.splice(index, 1)
    }
  }

  function clearSelection() {
    items.value = []
  }

  function setHovered(item: SelectionItem | null) {
    hoveredItem.value = item
  }

  function setMode(newMode: SelectionMode) {
    mode.value = newMode
  }

  function setFilter(newFilter: Partial<SelectionFilter>) {
    filter.value = { ...filter.value, ...newFilter }
  }

  function toggleFilterType(type: keyof SelectionFilter) {
    filter.value[type] = !filter.value[type]
  }

  function isFilteredType(type: SelectionType): boolean {
    switch (type) {
      case 'face':
        return filter.value.faces
      case 'edge':
        return filter.value.edges
      case 'vertex':
        return filter.value.vertices
      case 'body':
        return filter.value.bodies
      default:
        return true
    }
  }

  function isSelected(id: string, type: SelectionType): boolean {
    return items.value.some((i) => i.id === id && i.type === type)
  }

  function isHovered(id: string, type: SelectionType): boolean {
    return hoveredItem.value?.id === id && hoveredItem.value?.type === type
  }

  // Selection helpers for specific geometry types
  function selectFace(faceId: string, bodyId: string, addToSelection = false) {
    select({ id: faceId, type: 'face', bodyId }, addToSelection)
  }

  function selectEdge(edgeId: string, bodyId: string, addToSelection = false) {
    select({ id: edgeId, type: 'edge', bodyId }, addToSelection)
  }

  function selectVertex(vertexId: string, bodyId: string, addToSelection = false) {
    select({ id: vertexId, type: 'vertex', bodyId }, addToSelection)
  }

  function selectBody(bodyId: string, addToSelection = false) {
    select({ id: bodyId, type: 'body' }, addToSelection)
  }

  function selectFeature(featureId: string) {
    select({ id: featureId, type: 'feature' })
  }

  return {
    // State
    items,
    hoveredItem,
    mode,
    filter,

    // Computed
    hasSelection,
    selectionCount,
    selectedFaces,
    selectedEdges,
    selectedVertices,
    selectedBodies,
    selectedFeatureId,
    firstSelected,

    // Actions
    select,
    selectMultiple,
    deselect,
    clearSelection,
    setHovered,
    setMode,
    setFilter,
    toggleFilterType,
    isSelected,
    isHovered,
    selectFace,
    selectEdge,
    selectVertex,
    selectBody,
    selectFeature,
  }
})
