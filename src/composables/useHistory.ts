import { computed } from 'vue'
import { useHistoryStore, type HistoryState } from '@/stores/history'
import { useFeatureTreeStore } from '@/stores/featureTree'
import { useSketchStore } from '@/stores/sketch'

export function useHistory() {
  const historyStore = useHistoryStore()
  const featureTreeStore = useFeatureTreeStore()
  const sketchStore = useSketchStore()

  // Get current state for snapshot
  function getCurrentState(): HistoryState {
    return {
      features: JSON.parse(JSON.stringify(featureTreeStore.features)),
      bodies: JSON.parse(JSON.stringify(featureTreeStore.bodies)),
      sketches: sketchStore.exportSketch(),
    }
  }

  // Apply state from snapshot
  function applyState(state: HistoryState) {
    historyStore.pauseRecording()

    try {
      featureTreeStore.importFeatures({
        features: state.features as never,
        bodies: state.bodies as never,
      })

      if (state.sketches) {
        sketchStore.importSketch(state.sketches as never)
      }
    } finally {
      historyStore.resumeRecording()
    }
  }

  // Record a state change
  function recordState(label: string) {
    const state = getCurrentState()
    historyStore.pushState(label, state)
  }

  // Undo
  function undo() {
    const state = historyStore.undo()
    if (state) {
      applyState(state)
      return true
    }
    return false
  }

  // Redo
  function redo() {
    const state = historyStore.redo()
    if (state) {
      applyState(state)
      return true
    }
    return false
  }

  // Begin transaction (group multiple operations)
  function beginTransaction(label: string) {
    historyStore.beginTransaction(label)
  }

  // Commit transaction
  function commitTransaction() {
    const state = getCurrentState()
    historyStore.commitTransaction(state)
  }

  // Rollback transaction
  function rollbackTransaction() {
    const state = historyStore.rollbackTransaction()
    if (state) {
      applyState(state)
    }
  }

  // Go to specific history entry
  function goToEntry(index: number) {
    const state = historyStore.goToEntry(index)
    if (state) {
      applyState(state)
      return true
    }
    return false
  }

  // Clear history
  function clear() {
    historyStore.clear()
  }

  // Computed properties
  const canUndo = computed(() => historyStore.canUndo)
  const canRedo = computed(() => historyStore.canRedo)
  const undoLabel = computed(() => historyStore.undoLabel)
  const redoLabel = computed(() => historyStore.redoLabel)
  const historyList = computed(() => historyStore.getHistoryList())

  // Keyboard shortcuts
  function setupKeyboardShortcuts() {
    function handleKeydown(event: KeyboardEvent) {
      const isMeta = event.metaKey || event.ctrlKey

      if (isMeta && event.key === 'z') {
        event.preventDefault()
        if (event.shiftKey) {
          redo()
        } else {
          undo()
        }
      }

      if (isMeta && event.key === 'y') {
        event.preventDefault()
        redo()
      }
    }

    document.addEventListener('keydown', handleKeydown)

    return () => {
      document.removeEventListener('keydown', handleKeydown)
    }
  }

  return {
    // State
    canUndo,
    canRedo,
    undoLabel,
    redoLabel,
    historyList,

    // Actions
    recordState,
    undo,
    redo,
    beginTransaction,
    commitTransaction,
    rollbackTransaction,
    goToEntry,
    clear,
    setupKeyboardShortcuts,
  }
}
