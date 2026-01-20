import { ref } from 'vue'
import * as THREE from 'three'
import { STLExporter } from 'three/addons/exporters/STLExporter.js'
import { DxfWriter, Colors } from '@tarikjabiri/dxf'
import { useDocumentStore } from '@/stores/document'
import { useFeatureTreeStore } from '@/stores/featureTree'
import { useSketchStore, type SketchEntity } from '@/stores/sketch'

export interface ExportOptions {
  format: 'dxf' | 'stl'
  filename?: string
}

export interface DXFExportOptions extends ExportOptions {
  format: 'dxf'
  version?: 'R12' | 'R2000' | 'R2004'
  layerName?: string
  units?: 'mm' | 'in'
}

export interface STLExportOptions extends ExportOptions {
  format: 'stl'
  binary?: boolean
  meshQuality?: 'low' | 'medium' | 'high'
}

export function useExport() {
  const documentStore = useDocumentStore()
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const featureTreeStore = useFeatureTreeStore() // Reserved for body tessellation export
  const sketchStore = useSketchStore()

  const isExporting = ref(false)
  const exportProgress = ref(0)
  const exportError = ref<Error | null>(null)

  // Export sketch to DXF
  async function exportSketchToDXF(options: Partial<DXFExportOptions> = {}): Promise<Blob> {
    isExporting.value = true
    exportProgress.value = 0
    exportError.value = null

    try {
      const dxf = new DxfWriter()
      const layerName = options.layerName || 'SKETCH'

      // Add layer
      dxf.addLayer(layerName, Colors.White, 'CONTINUOUS')
      dxf.setCurrentLayerName(layerName)

      const entities = sketchStore.entityList
      const total = entities.length

      for (let i = 0; i < entities.length; i++) {
        const entity = entities[i]
        exportProgress.value = ((i + 1) / total) * 100

        await exportSketchEntityToDXF(dxf, entity)
      }

      const dxfString = dxf.stringify()
      return new Blob([dxfString], { type: 'application/dxf' })
    } catch (error) {
      exportError.value = error instanceof Error ? error : new Error(String(error))
      throw error
    } finally {
      isExporting.value = false
    }
  }

  // Export a single sketch entity to DXF
  async function exportSketchEntityToDXF(dxf: DxfWriter, entity: SketchEntity) {
    switch (entity.type) {
      case 'line': {
        const { start, end } = entity.data as { start: { x: number; y: number }; end: { x: number; y: number } }
        dxf.addLine(
          { x: start.x, y: start.y, z: 0 },
          { x: end.x, y: end.y, z: 0 }
        )
        break
      }

      case 'circle': {
        const { center, radius } = entity.data as { center: { x: number; y: number }; radius: number }
        dxf.addCircle({ x: center.x, y: center.y, z: 0 }, radius)
        break
      }

      case 'arc': {
        const { center, radius, startAngle, endAngle } = entity.data as {
          center: { x: number; y: number }
          radius: number
          startAngle: number
          endAngle: number
        }
        dxf.addArc(
          { x: center.x, y: center.y, z: 0 },
          radius,
          (startAngle * 180) / Math.PI,
          (endAngle * 180) / Math.PI
        )
        break
      }

      case 'rectangle': {
        // Rectangles are already decomposed into lines in the sketch store
        break
      }
    }
  }

  // Export face outline to DXF (for laser cutting)
  async function exportFaceToDXF(
    faceGeometry: THREE.BufferGeometry,
    options: Partial<DXFExportOptions> = {}
  ): Promise<Blob> {
    isExporting.value = true
    exportProgress.value = 0
    exportError.value = null

    try {
      const dxf = new DxfWriter()
      const layerName = options.layerName || 'FACE'

      dxf.addLayer(layerName, Colors.White, 'CONTINUOUS')
      dxf.setCurrentLayerName(layerName)

      // Extract boundary edges from face
      const edges = extractFaceEdges(faceGeometry)
      const total = edges.length

      for (let i = 0; i < edges.length; i++) {
        const edge = edges[i]
        exportProgress.value = ((i + 1) / total) * 100

        // Project to 2D (assuming face is on XY plane)
        dxf.addLine(
          { x: edge.start.x, y: edge.start.y, z: 0 },
          { x: edge.end.x, y: edge.end.y, z: 0 }
        )
      }

      const dxfString = dxf.stringify()
      return new Blob([dxfString], { type: 'application/dxf' })
    } catch (error) {
      exportError.value = error instanceof Error ? error : new Error(String(error))
      throw error
    } finally {
      isExporting.value = false
    }
  }

  // Extract boundary edges from face geometry
  function extractFaceEdges(geometry: THREE.BufferGeometry): Array<{
    start: THREE.Vector3
    end: THREE.Vector3
  }> {
    const edges: Array<{ start: THREE.Vector3; end: THREE.Vector3 }> = []
    const edgeMap = new Map<string, { start: THREE.Vector3; end: THREE.Vector3 }>()

    const positions = geometry.getAttribute('position')
    const index = geometry.getIndex()

    if (!positions) return edges

    const getKey = (v1: THREE.Vector3, v2: THREE.Vector3): string => {
      const p1 = `${v1.x.toFixed(6)},${v1.y.toFixed(6)},${v1.z.toFixed(6)}`
      const p2 = `${v2.x.toFixed(6)},${v2.y.toFixed(6)},${v2.z.toFixed(6)}`
      return p1 < p2 ? `${p1}|${p2}` : `${p2}|${p1}`
    }

    const triangleCount = index ? index.count / 3 : positions.count / 9

    for (let i = 0; i < triangleCount; i++) {
      const indices = index
        ? [index.getX(i * 3), index.getX(i * 3 + 1), index.getX(i * 3 + 2)]
        : [i * 3, i * 3 + 1, i * 3 + 2]

      const vertices = indices.map((idx) => new THREE.Vector3(
        positions.getX(idx),
        positions.getY(idx),
        positions.getZ(idx)
      ))

      for (let j = 0; j < 3; j++) {
        const v1 = vertices[j]
        const v2 = vertices[(j + 1) % 3]
        const key = getKey(v1, v2)

        if (edgeMap.has(key)) {
          // Edge is shared by two triangles, not a boundary
          edgeMap.delete(key)
        } else {
          edgeMap.set(key, { start: v1, end: v2 })
        }
      }
    }

    return Array.from(edgeMap.values())
  }

  // Export mesh to STL
  async function exportToSTL(
    mesh: THREE.Mesh | THREE.Group,
    options: Partial<STLExportOptions> = {}
  ): Promise<Blob> {
    isExporting.value = true
    exportProgress.value = 0
    exportError.value = null

    try {
      const exporter = new STLExporter()
      const binary = options.binary ?? true

      exportProgress.value = 50

      const result = exporter.parse(mesh, { binary })

      exportProgress.value = 100

      if (binary) {
        const dataView = result as DataView
        return new Blob([dataView.buffer as ArrayBuffer], { type: 'application/octet-stream' })
      } else {
        return new Blob([result as string], { type: 'text/plain' })
      }
    } catch (error) {
      exportError.value = error instanceof Error ? error : new Error(String(error))
      throw error
    } finally {
      isExporting.value = false
    }
  }

  // Export all bodies to STL
  async function exportAllBodiesToSTL(
    meshes: THREE.Mesh[],
    options: Partial<STLExportOptions> = {}
  ): Promise<Blob> {
    const group = new THREE.Group()
    for (const mesh of meshes) {
      group.add(mesh.clone())
    }
    return exportToSTL(group, options)
  }

  // Download file helper
  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Export and download sketch as DXF
  async function downloadSketchAsDXF(filename?: string) {
    const name = filename || `${documentStore.metadata.name}-sketch.dxf`
    const blob = await exportSketchToDXF()
    downloadBlob(blob, name)
  }

  // Export and download face as DXF
  async function downloadFaceAsDXF(faceGeometry: THREE.BufferGeometry, filename?: string) {
    const name = filename || `${documentStore.metadata.name}-face.dxf`
    const blob = await exportFaceToDXF(faceGeometry)
    downloadBlob(blob, name)
  }

  // Export and download mesh as STL
  async function downloadAsSTL(
    mesh: THREE.Mesh | THREE.Group,
    options: Partial<STLExportOptions> = {},
    filename?: string
  ) {
    const name = filename || `${documentStore.metadata.name}.stl`
    const blob = await exportToSTL(mesh, options)
    downloadBlob(blob, name)
  }

  return {
    // State
    isExporting,
    exportProgress,
    exportError,

    // DXF Export
    exportSketchToDXF,
    exportFaceToDXF,
    downloadSketchAsDXF,
    downloadFaceAsDXF,

    // STL Export
    exportToSTL,
    exportAllBodiesToSTL,
    downloadAsSTL,

    // Helpers
    downloadBlob,
  }
}
