import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { produce } from 'immer'

export interface HistoryState {
  features: unknown[]
  bodies: unknown[]
  sketches: Record<string, unknown>
}

export interface HistoryEntry {
  id: string
  label: string
  timestamp: number
  state: HistoryState
}

const MAX_HISTORY_SIZE = 50

export const useHistoryStore = defineStore('history', () => {
  // State
  const entries = ref<HistoryEntry[]>([])
  const currentIndex = ref(-1)
  const isRecording = ref(true)
  const transactionStack = ref<string[]>([])

  // Computed
  const canUndo = computed(() => currentIndex.value > 0)

  const canRedo = computed(() => currentIndex.value < entries.value.length - 1)

  const currentEntry = computed(() => {
    if (currentIndex.value >= 0 && currentIndex.value < entries.value.length) {
      return entries.value[currentIndex.value]
    }
    return null
  })

  const undoLabel = computed(() => {
    if (!canUndo.value) return 'Undo'
    return `Undo ${entries.value[currentIndex.value]?.label ?? ''}`
  })

  const redoLabel = computed(() => {
    if (!canRedo.value) return 'Redo'
    return `Redo ${entries.value[currentIndex.value + 1]?.label ?? ''}`
  })

  // Actions
  function pushState(label: string, state: HistoryState) {
    if (!isRecording.value) return
    if (transactionStack.value.length > 0) return // Don't record during transaction

    // Remove any redo entries
    if (currentIndex.value < entries.value.length - 1) {
      entries.value = entries.value.slice(0, currentIndex.value + 1)
    }

    // Use immer to create an immutable snapshot
    const snapshot = produce(state, (draft) => draft)

    const entry: HistoryEntry = {
      id: crypto.randomUUID(),
      label,
      timestamp: Date.now(),
      state: snapshot,
    }

    entries.value.push(entry)
    currentIndex.value = entries.value.length - 1

    // Trim history if too large
    if (entries.value.length > MAX_HISTORY_SIZE) {
      entries.value = entries.value.slice(entries.value.length - MAX_HISTORY_SIZE)
      currentIndex.value = entries.value.length - 1
    }
  }

  function undo(): HistoryState | null {
    if (!canUndo.value) return null

    currentIndex.value--
    return entries.value[currentIndex.value].state
  }

  function redo(): HistoryState | null {
    if (!canRedo.value) return null

    currentIndex.value++
    return entries.value[currentIndex.value].state
  }

  function clear() {
    entries.value = []
    currentIndex.value = -1
  }

  function goToEntry(index: number): HistoryState | null {
    if (index < 0 || index >= entries.value.length) return null

    currentIndex.value = index
    return entries.value[currentIndex.value].state
  }

  // Transaction support for grouping multiple operations
  function beginTransaction(label: string) {
    transactionStack.value.push(label)
  }

  function commitTransaction(state: HistoryState) {
    const label = transactionStack.value.pop()
    if (transactionStack.value.length === 0 && label) {
      pushState(label, state)
    }
  }

  function rollbackTransaction() {
    transactionStack.value.pop()
    // Restore to current state
    if (currentEntry.value) {
      return currentEntry.value.state
    }
    return null
  }

  // Pause/resume recording
  function pauseRecording() {
    isRecording.value = false
  }

  function resumeRecording() {
    isRecording.value = true
  }

  // Get history for display
  function getHistoryList() {
    return entries.value.map((entry, index) => ({
      id: entry.id,
      label: entry.label,
      timestamp: entry.timestamp,
      isCurrent: index === currentIndex.value,
      isUndone: index > currentIndex.value,
    }))
  }

  return {
    // State
    entries,
    currentIndex,
    isRecording,

    // Computed
    canUndo,
    canRedo,
    currentEntry,
    undoLabel,
    redoLabel,

    // Actions
    pushState,
    undo,
    redo,
    clear,
    goToEntry,
    beginTransaction,
    commitTransaction,
    rollbackTransaction,
    pauseRecording,
    resumeRecording,
    getHistoryList,
  }
})
