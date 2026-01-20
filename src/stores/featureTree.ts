import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useDocumentStore } from './document'
import { useSketchStore } from './sketch'

export type FeatureType =
  | 'sketch'
  | 'extrude'
  | 'revolve'
  | 'boolean'
  | 'fillet'
  | 'chamfer'
  | 'mirror'
  | 'pattern'

export interface FeatureParameters {
  [key: string]: unknown
}

export interface Feature {
  id: string
  name: string
  type: FeatureType
  bodyId: string | null
  parentId: string | null
  parameters: FeatureParameters
  suppressed: boolean
  order: number
  sketchId?: string
}

export interface Body {
  id: string
  name: string
  visible: boolean
  featureIds: string[]
}

export const useFeatureTreeStore = defineStore('featureTree', () => {
  const documentStore = useDocumentStore()

  // State
  const features = ref<Feature[]>([])
  const bodies = ref<Body[]>([])
  const selectedFeatureId = ref<string | null>(null)
  const editingFeatureId = ref<string | null>(null)

  // Computed
  const featureCount = computed(() => features.value.length)

  const sortedFeatures = computed(() => {
    return [...features.value].sort((a, b) => a.order - b.order)
  })

  const activeFeatures = computed(() => {
    return features.value.filter((f) => !f.suppressed)
  })

  // Actions
  function getFeatureById(id: string): Feature | undefined {
    return features.value.find((f) => f.id === id)
  }

  function getBodyById(id: string): Body | undefined {
    return bodies.value.find((b) => b.id === id)
  }

  function addFeature(
    type: FeatureType,
    name: string,
    parameters: FeatureParameters = {},
    bodyId: string | null = null
  ): Feature {
    const feature: Feature = {
      id: crypto.randomUUID(),
      name,
      type,
      bodyId,
      parentId: null,
      parameters,
      suppressed: false,
      order: features.value.length,
    }

    features.value.push(feature)
    documentStore.markModified()
    return feature
  }

  function updateFeature(id: string, updates: Partial<Feature>) {
    const index = features.value.findIndex((f) => f.id === id)
    if (index !== -1) {
      features.value[index] = { ...features.value[index], ...updates }
      documentStore.markModified()
    }
  }

  function updateFeatureParameter(id: string, paramName: string, value: unknown) {
    const feature = getFeatureById(id)
    if (feature) {
      feature.parameters[paramName] = value
      documentStore.markModified()
    }
  }

  function deleteFeature(id: string) {
    const index = features.value.findIndex((f) => f.id === id)
    if (index !== -1) {
      features.value.splice(index, 1)
      // Update order of remaining features
      features.value.forEach((f, i) => {
        f.order = i
      })
      if (selectedFeatureId.value === id) {
        selectedFeatureId.value = null
      }
      documentStore.markModified()
    }
  }

  function toggleSuppression(id: string) {
    const feature = getFeatureById(id)
    if (feature) {
      feature.suppressed = !feature.suppressed
      documentStore.markModified()
    }
  }

  function selectFeature(id: string | null) {
    selectedFeatureId.value = id
  }

  function editFeature(id: string) {
    editingFeatureId.value = id
  }

  function finishEditing() {
    editingFeatureId.value = null
  }

  function reorderFeature(id: string, newOrder: number) {
    const feature = getFeatureById(id)
    if (!feature) return

    const oldOrder = feature.order
    if (oldOrder === newOrder) return

    features.value.forEach((f) => {
      if (f.id === id) {
        f.order = newOrder
      } else if (oldOrder < newOrder) {
        // Moving down: decrease order of features between old and new position
        if (f.order > oldOrder && f.order <= newOrder) {
          f.order--
        }
      } else {
        // Moving up: increase order of features between new and old position
        if (f.order >= newOrder && f.order < oldOrder) {
          f.order++
        }
      }
    })

    documentStore.markModified()
  }

  // Body management
  function addBody(name: string): Body {
    const body: Body = {
      id: crypto.randomUUID(),
      name,
      visible: true,
      featureIds: [],
    }
    bodies.value.push(body)
    documentStore.markModified()
    return body
  }

  function deleteBody(id: string) {
    const index = bodies.value.findIndex((b) => b.id === id)
    if (index !== -1) {
      // Remove features associated with this body
      features.value = features.value.filter((f) => f.bodyId !== id)
      bodies.value.splice(index, 1)
      documentStore.markModified()
    }
  }

  function toggleBodyVisibility(id: string) {
    const body = getBodyById(id)
    if (body) {
      body.visible = !body.visible
    }
  }

  // Sketch operations
  function createSketchOnPlane(planeId: string): Feature {
    const sketchStore = useSketchStore()
    const sketchName = `Sketch${features.value.filter((f) => f.type === 'sketch').length + 1}`
    const feature = addFeature('sketch', sketchName, {
      plane: planeId,
      entityCount: 0,
      constraintCount: 0,
    })

    // Enter sketch editing mode
    const plane = planeId.replace('plane-', '').toUpperCase()
    sketchStore.startSketch(feature.id, plane)

    return feature
  }

  function editSketch(featureId: string) {
    const sketchStore = useSketchStore()
    const feature = getFeatureById(featureId)
    if (feature && feature.type === 'sketch') {
      const plane = (feature.parameters.plane as string).replace('plane-', '').toUpperCase()
      sketchStore.startSketch(feature.id, plane)
    }
  }

  // Extrude operations
  function createExtrude(
    sketchId: string,
    distance: number,
    options: {
      direction?: 'normal' | 'symmetric' | 'two-sides'
      operation?: 'new' | 'join' | 'cut' | 'intersect'
      draftAngle?: number
    } = {}
  ): Feature {
    const sketch = getFeatureById(sketchId)
    const extrudeName = `Extrude${features.value.filter((f) => f.type === 'extrude').length + 1}`

    // Create body if this is a "new" operation
    let bodyId: string | null = null
    if (options.operation === 'new' || !options.operation) {
      const body = addBody(`Body${bodies.value.length + 1}`)
      bodyId = body.id
    }

    const feature = addFeature(
      'extrude',
      extrudeName,
      {
        sketchId,
        sketchName: sketch?.name || 'Unknown Sketch',
        distance,
        direction: options.direction || 'normal',
        operation: options.operation || 'new',
        draftAngle: options.draftAngle || 0,
      },
      bodyId
    )

    return feature
  }

  // Regeneration
  async function regenerate() {
    // This will be called when parameters change
    // It will re-execute all features in order
    console.log('Regenerating feature tree...')
    // TODO: Implement actual regeneration with CAD kernel
  }

  // Import/Export
  function exportFeatures() {
    return {
      features: features.value,
      bodies: bodies.value,
    }
  }

  function importFeatures(data: { features: Feature[]; bodies: Body[] }) {
    features.value = data.features
    bodies.value = data.bodies
  }

  function clear() {
    features.value = []
    bodies.value = []
    selectedFeatureId.value = null
    editingFeatureId.value = null
  }

  return {
    // State
    features,
    bodies,
    selectedFeatureId,
    editingFeatureId,

    // Computed
    featureCount,
    sortedFeatures,
    activeFeatures,

    // Actions
    getFeatureById,
    getBodyById,
    addFeature,
    updateFeature,
    updateFeatureParameter,
    deleteFeature,
    toggleSuppression,
    selectFeature,
    editFeature,
    finishEditing,
    reorderFeature,
    addBody,
    deleteBody,
    toggleBodyVisibility,
    createSketchOnPlane,
    editSketch,
    createExtrude,
    regenerate,
    exportFeatures,
    importFeatures,
    clear,
  }
})
