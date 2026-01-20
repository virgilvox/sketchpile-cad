import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export type ViewMode = '3d' | 'sketch'
export type CameraMode = 'perspective' | 'orthographic'
export type ViewOrientation = 'front' | 'back' | 'top' | 'bottom' | 'left' | 'right' | 'isometric'

export interface PanelState {
  visible: boolean
  width: number
}

export interface ViewportSettings {
  showGrid: boolean
  showAxes: boolean
  showOrigin: boolean
  gridSize: number
  backgroundColor: string
}

export const useUIStore = defineStore('ui', () => {
  // State
  const activeTool = ref<string | null>(null)
  const viewMode = ref<ViewMode>('3d')
  const cameraMode = ref<CameraMode>('perspective')
  const currentOrientation = ref<ViewOrientation>('isometric')

  const leftPanel = ref<PanelState>({
    visible: true,
    width: 280,
  })

  const rightPanel = ref<PanelState>({
    visible: true,
    width: 300,
  })

  const viewportSettings = ref<ViewportSettings>({
    showGrid: true,
    showAxes: true,
    showOrigin: true,
    gridSize: 10,
    backgroundColor: '#0a0a0a',
  })

  const isLoading = ref(false)
  const loadingMessage = ref<string | null>(null)
  const showWelcome = ref(true)

  // Modal states
  const activeModal = ref<string | null>(null)
  const modalData = ref<unknown>(null)

  // Computed
  const isSketchMode = computed(() => viewMode.value === 'sketch')
  const is3DMode = computed(() => viewMode.value === '3d')

  // Actions
  function setActiveTool(tool: string | null) {
    activeTool.value = tool
  }

  function setViewMode(mode: ViewMode) {
    viewMode.value = mode
  }

  function setCameraMode(mode: CameraMode) {
    cameraMode.value = mode
  }

  function setOrientation(orientation: ViewOrientation) {
    currentOrientation.value = orientation
  }

  function toggleLeftPanel() {
    leftPanel.value.visible = !leftPanel.value.visible
  }

  function toggleRightPanel() {
    rightPanel.value.visible = !rightPanel.value.visible
  }

  function setLeftPanelWidth(width: number) {
    leftPanel.value.width = Math.max(200, Math.min(500, width))
  }

  function setRightPanelWidth(width: number) {
    rightPanel.value.width = Math.max(200, Math.min(500, width))
  }

  function toggleGrid() {
    viewportSettings.value.showGrid = !viewportSettings.value.showGrid
  }

  function toggleAxes() {
    viewportSettings.value.showAxes = !viewportSettings.value.showAxes
  }

  function toggleOrigin() {
    viewportSettings.value.showOrigin = !viewportSettings.value.showOrigin
  }

  function setGridSize(size: number) {
    viewportSettings.value.gridSize = size
  }

  function showLoading(message = 'Loading...') {
    isLoading.value = true
    loadingMessage.value = message
  }

  function hideLoading() {
    isLoading.value = false
    loadingMessage.value = null
  }

  function openModal(modalId: string, data?: unknown) {
    activeModal.value = modalId
    modalData.value = data
  }

  function closeModal() {
    activeModal.value = null
    modalData.value = null
  }

  function dismissWelcome() {
    showWelcome.value = false
  }

  // Keyboard shortcuts state
  const keyboardShortcuts = ref<Map<string, () => void>>(new Map())

  function registerShortcut(key: string, handler: () => void) {
    keyboardShortcuts.value.set(key, handler)
  }

  function unregisterShortcut(key: string) {
    keyboardShortcuts.value.delete(key)
  }

  function handleKeydown(event: KeyboardEvent) {
    const key = [
      event.ctrlKey || event.metaKey ? 'Ctrl+' : '',
      event.shiftKey ? 'Shift+' : '',
      event.altKey ? 'Alt+' : '',
      event.key.toUpperCase(),
    ].join('')

    const handler = keyboardShortcuts.value.get(key)
    if (handler) {
      event.preventDefault()
      handler()
    }
  }

  return {
    // State
    activeTool,
    viewMode,
    cameraMode,
    currentOrientation,
    leftPanel,
    rightPanel,
    viewportSettings,
    isLoading,
    loadingMessage,
    showWelcome,
    activeModal,
    modalData,

    // Computed
    isSketchMode,
    is3DMode,

    // Actions
    setActiveTool,
    setViewMode,
    setCameraMode,
    setOrientation,
    toggleLeftPanel,
    toggleRightPanel,
    setLeftPanelWidth,
    setRightPanelWidth,
    toggleGrid,
    toggleAxes,
    toggleOrigin,
    setGridSize,
    showLoading,
    hideLoading,
    openModal,
    closeModal,
    dismissWelcome,
    registerShortcut,
    unregisterShortcut,
    handleKeydown,
  }
})
