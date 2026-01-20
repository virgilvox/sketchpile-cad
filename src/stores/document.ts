import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export type UnitSystem = 'mm' | 'cm' | 'in'

export interface DocumentMetadata {
  name: string
  description: string
  author: string
  created: string
  modified: string
}

export interface DocumentSettings {
  units: UnitSystem
  gridSize: number
  snapEnabled: boolean
  snapDistance: number
}

export const useDocumentStore = defineStore('document', () => {
  // State
  const id = ref<string>(crypto.randomUUID())
  const version = ref<string>('1.0')
  const isModified = ref(false)
  const filePath = ref<string | null>(null)

  const metadata = ref<DocumentMetadata>({
    name: 'Untitled',
    description: '',
    author: '',
    created: new Date().toISOString(),
    modified: new Date().toISOString(),
  })

  const settings = ref<DocumentSettings>({
    units: 'mm',
    gridSize: 10,
    snapEnabled: true,
    snapDistance: 5,
  })

  // Computed
  const displayName = computed(() => {
    const name = metadata.value.name
    return isModified.value ? `${name}*` : name
  })

  const unitLabel = computed(() => {
    const labels: Record<UnitSystem, string> = {
      mm: 'mm',
      cm: 'cm',
      in: 'in',
    }
    return labels[settings.value.units]
  })

  // Actions
  function setName(name: string) {
    metadata.value.name = name
    markModified()
  }

  function setUnits(units: UnitSystem) {
    settings.value.units = units
    markModified()
  }

  function setGridSize(size: number) {
    settings.value.gridSize = size
  }

  function toggleSnap() {
    settings.value.snapEnabled = !settings.value.snapEnabled
  }

  function markModified() {
    isModified.value = true
    metadata.value.modified = new Date().toISOString()
  }

  function markSaved() {
    isModified.value = false
  }

  function newDocument() {
    id.value = crypto.randomUUID()
    isModified.value = false
    filePath.value = null
    metadata.value = {
      name: 'Untitled',
      description: '',
      author: '',
      created: new Date().toISOString(),
      modified: new Date().toISOString(),
    }
    settings.value = {
      units: 'mm',
      gridSize: 10,
      snapEnabled: true,
      snapDistance: 5,
    }
  }

  function loadDocument(data: {
    id: string
    version: string
    metadata: DocumentMetadata
    settings: DocumentSettings
  }) {
    id.value = data.id
    version.value = data.version
    metadata.value = data.metadata
    settings.value = data.settings
    isModified.value = false
  }

  function exportDocument() {
    return {
      id: id.value,
      version: version.value,
      metadata: metadata.value,
      settings: settings.value,
    }
  }

  return {
    // State
    id,
    version,
    isModified,
    filePath,
    metadata,
    settings,

    // Computed
    displayName,
    unitLabel,

    // Actions
    setName,
    setUnits,
    setGridSize,
    toggleSnap,
    markModified,
    markSaved,
    newDocument,
    loadDocument,
    exportDocument,
  }
})
