import { computed } from 'vue'
import * as THREE from 'three'
import { useSelectionStore } from '@/stores/selection'

export interface RaycastResult {
  object: THREE.Object3D
  point: THREE.Vector3
  faceIndex: number | null
  distance: number
}

export function useSelection() {
  const selectionStore = useSelectionStore()

  // Raycaster for picking
  const raycaster = new THREE.Raycaster()
  const mouse = new THREE.Vector2()

  // Selection materials
  const highlightMaterial = new THREE.MeshBasicMaterial({
    color: 0x00ff88,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    depthTest: false,
  })

  const hoverMaterial = new THREE.MeshBasicMaterial({
    color: 0x00ff88,
    transparent: true,
    opacity: 0.15,
    side: THREE.DoubleSide,
    depthTest: false,
  })

  const edgeHighlightMaterial = new THREE.LineBasicMaterial({
    color: 0x00ff88,
    linewidth: 2,
  })

  // Convert screen coordinates to normalized device coordinates
  function updateMousePosition(event: MouseEvent, element: HTMLElement) {
    const rect = element.getBoundingClientRect()
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  }

  // Perform raycast
  function raycast(
    camera: THREE.Camera,
    objects: THREE.Object3D[],
    recursive = true
  ): RaycastResult[] {
    raycaster.setFromCamera(mouse, camera)

    const intersects = raycaster.intersectObjects(objects, recursive)

    return intersects.map((intersect) => ({
      object: intersect.object,
      point: intersect.point,
      faceIndex: intersect.faceIndex ?? null,
      distance: intersect.distance,
    }))
  }

  // Handle mouse move for hover
  function handleMouseMove(
    event: MouseEvent,
    element: HTMLElement,
    camera: THREE.Camera,
    objects: THREE.Object3D[]
  ) {
    updateMousePosition(event, element)
    const results = raycast(camera, objects)

    if (results.length > 0) {
      const first = results[0]
      selectionStore.setHovered({
        id: first.object.uuid,
        type: 'face',
        data: { faceIndex: first.faceIndex, point: first.point },
      })
    } else {
      selectionStore.setHovered(null)
    }

    return results
  }

  // Handle click for selection
  function handleClick(
    event: MouseEvent,
    element: HTMLElement,
    camera: THREE.Camera,
    objects: THREE.Object3D[]
  ) {
    updateMousePosition(event, element)
    const results = raycast(camera, objects)

    const addToSelection = event.shiftKey || event.ctrlKey || event.metaKey

    if (results.length > 0) {
      const first = results[0]

      // Determine selection type based on what was clicked
      const mesh = first.object as THREE.Mesh
      const selectionType = getSelectionType(mesh, first.faceIndex)

      selectionStore.select(
        {
          id: first.object.uuid,
          type: selectionType,
          data: { faceIndex: first.faceIndex, point: first.point },
        },
        addToSelection
      )
    } else if (!addToSelection) {
      selectionStore.clearSelection()
    }

    return results
  }

  // Determine selection type based on object and context
  function getSelectionType(
    mesh: THREE.Mesh,
    faceIndex: number | null
  ): 'face' | 'edge' | 'vertex' | 'body' {
    // For now, default to face selection
    // In a full implementation, this would check selection filter and context
    if (selectionStore.filter.faces && faceIndex !== null) {
      return 'face'
    }
    if (selectionStore.filter.bodies) {
      return 'body'
    }
    return 'face'
  }

  // Create highlight mesh for selected face
  function createFaceHighlight(
    geometry: THREE.BufferGeometry,
    faceIndex: number
  ): THREE.Mesh | null {
    // Extract the triangle at faceIndex
    const positions = geometry.getAttribute('position')
    if (!positions) return null

    const index = geometry.getIndex()
    let i0: number, i1: number, i2: number

    if (index) {
      i0 = index.getX(faceIndex * 3)
      i1 = index.getX(faceIndex * 3 + 1)
      i2 = index.getX(faceIndex * 3 + 2)
    } else {
      i0 = faceIndex * 3
      i1 = faceIndex * 3 + 1
      i2 = faceIndex * 3 + 2
    }

    const vertices = new Float32Array([
      positions.getX(i0),
      positions.getY(i0),
      positions.getZ(i0),
      positions.getX(i1),
      positions.getY(i1),
      positions.getZ(i1),
      positions.getX(i2),
      positions.getY(i2),
      positions.getZ(i2),
    ])

    const highlightGeometry = new THREE.BufferGeometry()
    highlightGeometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3))

    return new THREE.Mesh(highlightGeometry, highlightMaterial.clone())
  }

  // Create edge highlight
  function createEdgeHighlight(
    startPoint: THREE.Vector3,
    endPoint: THREE.Vector3
  ): THREE.Line {
    const geometry = new THREE.BufferGeometry().setFromPoints([startPoint, endPoint])
    return new THREE.Line(geometry, edgeHighlightMaterial.clone())
  }

  // Get selected objects
  const selectedObjects = computed(() => {
    return selectionStore.items
  })

  const hasSelection = computed(() => {
    return selectionStore.hasSelection
  })

  const selectionCount = computed(() => {
    return selectionStore.selectionCount
  })

  return {
    // State
    selectedObjects,
    hasSelection,
    selectionCount,

    // Methods
    updateMousePosition,
    raycast,
    handleMouseMove,
    handleClick,
    getSelectionType,

    // Highlight creation
    createFaceHighlight,
    createEdgeHighlight,

    // Materials
    highlightMaterial,
    hoverMaterial,
    edgeHighlightMaterial,

    // Store access
    store: selectionStore,
  }
}
