import { ref, shallowRef } from 'vue'
import * as Comlink from 'comlink'
import type { SketchWorkerType, SolverResult, ProfileResult } from '@/workers/sketch.worker'

let workerInstance: Worker | null = null
let sketchWorker: Comlink.Remote<SketchWorkerType> | null = null

export function useSketchSolver() {
  const isInitialized = ref(false)
  const isLoading = ref(false)
  const isSolving = ref(false)
  const error = shallowRef<Error | null>(null)
  const lastResult = shallowRef<SolverResult | null>(null)

  async function initialize() {
    if (isInitialized.value) return true
    if (isLoading.value) return false

    isLoading.value = true
    error.value = null

    try {
      if (!workerInstance) {
        workerInstance = new Worker(new URL('@/workers/sketch.worker.ts', import.meta.url), {
          type: 'module',
        })
        sketchWorker = Comlink.wrap<SketchWorkerType>(workerInstance)
      }

      const success = await sketchWorker!.initialize()
      if (!success) {
        throw new Error('Failed to initialize sketch solver')
      }

      isInitialized.value = true
      return true
    } catch (err) {
      error.value = err instanceof Error ? err : new Error(String(err))
      console.error('Sketch solver initialization failed:', err)
      return false
    } finally {
      isLoading.value = false
    }
  }

  // Entity management
  async function addPoint(id: string, x: number, y: number) {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    await sketchWorker.addPoint(id, x, y)
  }

  async function addLine(id: string, x1: number, y1: number, x2: number, y2: number) {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    await sketchWorker.addLine(id, x1, y1, x2, y2)
  }

  async function addCircle(id: string, cx: number, cy: number, radius: number) {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    await sketchWorker.addCircle(id, cx, cy, radius)
  }

  async function addArc(
    id: string,
    cx: number,
    cy: number,
    radius: number,
    startAngle: number,
    endAngle: number
  ) {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    await sketchWorker.addArc(id, cx, cy, radius, startAngle, endAngle)
  }

  async function removeEntity(id: string) {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    await sketchWorker.removeEntity(id)
  }

  async function updateEntity(id: string, params: Record<string, number>) {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    await sketchWorker.updateEntity(id, params)
  }

  // Constraint management
  async function addConstraint(id: string, type: string, entityIds: string[], value?: number) {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    await sketchWorker.addConstraint(id, type, entityIds, value)
  }

  async function removeConstraint(id: string) {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    await sketchWorker.removeConstraint(id)
  }

  async function updateConstraintValue(id: string, value: number) {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    await sketchWorker.updateConstraintValue(id, value)
  }

  // Solving
  async function solve(): Promise<SolverResult> {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')

    isSolving.value = true
    try {
      const result = await sketchWorker.solve()
      lastResult.value = result
      return result
    } finally {
      isSolving.value = false
    }
  }

  // Profile detection
  async function detectProfiles(): Promise<ProfileResult[]> {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    return sketchWorker.detectProfiles()
  }

  // Snap detection
  async function findSnapPoints(x: number, y: number, threshold: number) {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    return sketchWorker.findSnapPoints(x, y, threshold)
  }

  // Find connected entities
  async function findConnectedEntities(startId: string) {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    return sketchWorker.findConnectedEntities(startId)
  }

  // Clear
  async function clear() {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    await sketchWorker.clear()
    lastResult.value = null
  }

  // Export/Import
  async function exportData() {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    return sketchWorker.exportData()
  }

  async function importData(data: { entities: unknown[]; constraints: unknown[] }) {
    if (!sketchWorker) throw new Error('Sketch solver not initialized')
    await sketchWorker.importData(data as Parameters<SketchWorkerType['importData']>[0])
  }

  function terminate() {
    if (workerInstance) {
      workerInstance.terminate()
      workerInstance = null
      sketchWorker = null
      isInitialized.value = false
    }
  }

  return {
    // State
    isInitialized,
    isLoading,
    isSolving,
    error,
    lastResult,

    // Core
    initialize,
    terminate,

    // Entities
    addPoint,
    addLine,
    addCircle,
    addArc,
    removeEntity,
    updateEntity,

    // Constraints
    addConstraint,
    removeConstraint,
    updateConstraintValue,

    // Solving
    solve,
    detectProfiles,
    findSnapPoints,
    findConnectedEntities,
    clear,
    exportData,
    importData,
  }
}
