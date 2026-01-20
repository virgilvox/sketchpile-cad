import { ref, shallowRef, onMounted, onUnmounted } from 'vue'
import * as Comlink from 'comlink'
import type { CADWorkerType } from '@/workers/cad.worker'

// Wrap worker with Comlink
let workerInstance: Worker | null = null
let cadWorker: Comlink.Remote<CADWorkerType> | null = null

export function useCADKernel() {
  const isInitialized = ref(false)
  const isLoading = ref(false)
  const error = shallowRef<Error | null>(null)

  async function initialize() {
    if (isInitialized.value) return true
    if (isLoading.value) return false

    isLoading.value = true
    error.value = null

    try {
      // Create worker if not exists
      if (!workerInstance) {
        workerInstance = new Worker(new URL('@/workers/cad.worker.ts', import.meta.url), {
          type: 'module',
        })
        cadWorker = Comlink.wrap<CADWorkerType>(workerInstance)
      }

      // Initialize the CAD kernel
      const success = await cadWorker!.initialize()
      if (!success) {
        throw new Error('Failed to initialize CAD kernel')
      }

      isInitialized.value = true
      return true
    } catch (err) {
      error.value = err instanceof Error ? err : new Error(String(err))
      console.error('CAD kernel initialization failed:', err)
      return false
    } finally {
      isLoading.value = false
    }
  }

  function getWorker(): Comlink.Remote<CADWorkerType> | null {
    return cadWorker
  }

  // Shape creation
  async function createBox(width: number, height: number, depth: number) {
    if (!cadWorker) throw new Error('CAD kernel not initialized')
    return cadWorker.createBox(width, height, depth)
  }

  async function createCylinder(radius: number, height: number) {
    if (!cadWorker) throw new Error('CAD kernel not initialized')
    return cadWorker.createCylinder(radius, height)
  }

  async function createSphere(radius: number) {
    if (!cadWorker) throw new Error('CAD kernel not initialized')
    return cadWorker.createSphere(radius)
  }

  // Operations
  async function extrude(params: Parameters<CADWorkerType['extrude']>[0]) {
    if (!cadWorker) throw new Error('CAD kernel not initialized')
    return cadWorker.extrude(params)
  }

  async function revolve(params: Parameters<CADWorkerType['revolve']>[0]) {
    if (!cadWorker) throw new Error('CAD kernel not initialized')
    return cadWorker.revolve(params)
  }

  async function boolean(params: Parameters<CADWorkerType['boolean']>[0]) {
    if (!cadWorker) throw new Error('CAD kernel not initialized')
    return cadWorker.boolean(params)
  }

  async function fillet(params: Parameters<CADWorkerType['fillet']>[0]) {
    if (!cadWorker) throw new Error('CAD kernel not initialized')
    return cadWorker.fillet(params)
  }

  async function chamfer(params: Parameters<CADWorkerType['chamfer']>[0]) {
    if (!cadWorker) throw new Error('CAD kernel not initialized')
    return cadWorker.chamfer(params)
  }

  // Tessellation
  async function tessellate(shapeId: string, deflection?: number) {
    if (!cadWorker) throw new Error('CAD kernel not initialized')
    return cadWorker.tessellate(shapeId, deflection)
  }

  // Queries
  async function getBoundingBox(shapeId: string) {
    if (!cadWorker) throw new Error('CAD kernel not initialized')
    return cadWorker.getBoundingBox(shapeId)
  }

  async function getVolume(shapeId: string) {
    if (!cadWorker) throw new Error('CAD kernel not initialized')
    return cadWorker.getVolume(shapeId)
  }

  async function getSurfaceArea(shapeId: string) {
    if (!cadWorker) throw new Error('CAD kernel not initialized')
    return cadWorker.getSurfaceArea(shapeId)
  }

  // Cleanup
  async function deleteShape(shapeId: string) {
    if (!cadWorker) throw new Error('CAD kernel not initialized')
    return cadWorker.deleteShape(shapeId)
  }

  async function clearAll() {
    if (!cadWorker) throw new Error('CAD kernel not initialized')
    return cadWorker.clearAll()
  }

  // Terminate worker
  function terminate() {
    if (workerInstance) {
      workerInstance.terminate()
      workerInstance = null
      cadWorker = null
      isInitialized.value = false
    }
  }

  // Auto-initialize on mount (optional)
  onMounted(() => {
    // Can auto-initialize here if desired
  })

  onUnmounted(() => {
    // Don't terminate on unmount as worker should persist
  })

  return {
    // State
    isInitialized,
    isLoading,
    error,

    // Core
    initialize,
    getWorker,
    terminate,

    // Shape creation
    createBox,
    createCylinder,
    createSphere,

    // Operations
    extrude,
    revolve,
    boolean,
    fillet,
    chamfer,

    // Tessellation
    tessellate,

    // Queries
    getBoundingBox,
    getVolume,
    getSurfaceArea,

    // Cleanup
    deleteShape,
    clearAll,
  }
}
