<script setup lang="ts">
  import { ref, onMounted, onUnmounted, watch } from 'vue'
  import * as THREE from 'three'
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
  import { useUIStore } from '@/stores/ui'
  import { useSelectionStore } from '@/stores/selection'
  import { useFeatureTreeStore } from '@/stores/featureTree'
  import { useSketchStore } from '@/stores/sketch'
  import ViewCube from './ViewCube.vue'

  export interface Props {
    activeTool: string | null
  }

  defineProps<Props>()

  const uiStore = useUIStore()
  const selectionStore = useSelectionStore()
  const featureTreeStore = useFeatureTreeStore()
  const sketchStore = useSketchStore()

  // Refs
  const containerRef = ref<HTMLDivElement | null>(null)
  const canvasRef = ref<HTMLCanvasElement | null>(null)

  // Three.js objects
  let renderer: THREE.WebGLRenderer | null = null
  let scene: THREE.Scene | null = null
  let camera: THREE.PerspectiveCamera | null = null
  let controls: OrbitControls | null = null
  let raycaster: THREE.Raycaster | null = null
  let mouse: THREE.Vector2 | null = null
  let animationFrameId: number | null = null

  // Grid helpers
  let gridHelper: THREE.GridHelper | null = null
  let axesHelper: THREE.AxesHelper | null = null

  // Selection highlight materials (used in raycast/selection logic below)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const highlightMaterial = new THREE.MeshBasicMaterial({
    color: 0x00ff88,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
  })

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const hoverMaterial = new THREE.MeshBasicMaterial({
    color: 0x00ff88,
    transparent: true,
    opacity: 0.15,
    side: THREE.DoubleSide,
  })

  // Meshes in scene for picking
  const pickableMeshes: THREE.Mesh[] = []

  function initThree() {
    if (!containerRef.value || !canvasRef.value) return

    const width = containerRef.value.clientWidth
    const height = containerRef.value.clientHeight

    // Renderer
    renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.value,
      antialias: true,
      alpha: false,
    })
    renderer.setSize(width, height)
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.setClearColor(0x0a0a0a)

    // Scene
    scene = new THREE.Scene()

    // Camera
    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 10000)
    camera.position.set(100, 100, 100)
    camera.lookAt(0, 0, 0)

    // Controls
    controls = new OrbitControls(camera, canvasRef.value)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.screenSpacePanning = true
    controls.minDistance = 10
    controls.maxDistance = 2000
    controls.addEventListener('change', requestRender)

    // Raycaster for picking
    raycaster = new THREE.Raycaster()
    mouse = new THREE.Vector2()

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
    scene.add(ambientLight)

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
    directionalLight.position.set(100, 100, 100)
    scene.add(directionalLight)

    const backLight = new THREE.DirectionalLight(0xffffff, 0.3)
    backLight.position.set(-100, -100, -100)
    scene.add(backLight)

    // Grid
    gridHelper = new THREE.GridHelper(1000, 100, 0x333333, 0x1a1a1a)
    gridHelper.position.y = 0
    scene.add(gridHelper)

    // Axes
    axesHelper = new THREE.AxesHelper(50)
    scene.add(axesHelper)

    // Add origin planes
    addOriginPlanes()

    // Initial render
    render()
  }

  function addOriginPlanes() {
    if (!scene) return

    const planeSize = 50
    const planeGeometry = new THREE.PlaneGeometry(planeSize, planeSize)

    // XY Plane (Blue tint)
    const xyMaterial = new THREE.MeshBasicMaterial({
      color: 0x4444ff,
      transparent: true,
      opacity: 0.05,
      side: THREE.DoubleSide,
    })
    const xyPlane = new THREE.Mesh(planeGeometry, xyMaterial)
    xyPlane.name = 'plane-xy'
    scene.add(xyPlane)

    // XZ Plane (Green tint)
    const xzMaterial = new THREE.MeshBasicMaterial({
      color: 0x44ff44,
      transparent: true,
      opacity: 0.05,
      side: THREE.DoubleSide,
    })
    const xzPlane = new THREE.Mesh(planeGeometry, xzMaterial)
    xzPlane.rotation.x = Math.PI / 2
    xzPlane.name = 'plane-xz'
    scene.add(xzPlane)

    // YZ Plane (Red tint)
    const yzMaterial = new THREE.MeshBasicMaterial({
      color: 0xff4444,
      transparent: true,
      opacity: 0.05,
      side: THREE.DoubleSide,
    })
    const yzPlane = new THREE.Mesh(planeGeometry, yzMaterial)
    yzPlane.rotation.y = Math.PI / 2
    yzPlane.name = 'plane-yz'
    scene.add(yzPlane)
  }

  function requestRender() {
    if (animationFrameId !== null) return
    animationFrameId = requestAnimationFrame(() => {
      animationFrameId = null
      render()
    })
  }

  function render() {
    if (!renderer || !scene || !camera || !controls) return

    controls.update()
    renderer.render(scene, camera)
  }

  function handleResize() {
    if (!containerRef.value || !renderer || !camera) return

    const width = containerRef.value.clientWidth
    const height = containerRef.value.clientHeight

    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height)

    requestRender()
  }

  function handleMouseMove(event: MouseEvent) {
    if (!containerRef.value || !raycaster || !camera || !scene || !mouse) return

    const rect = containerRef.value.getBoundingClientRect()
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

    raycaster.setFromCamera(mouse, camera)

    const intersects = raycaster.intersectObjects(pickableMeshes, false)

    if (intersects.length > 0) {
      const firstHit = intersects[0]
      const mesh = firstHit.object as THREE.Mesh

      selectionStore.setHovered({
        id: mesh.uuid,
        type: 'face',
        data: { faceIndex: firstHit.faceIndex },
      })
    } else {
      selectionStore.setHovered(null)
    }

    requestRender()
  }

  function handleClick(event: MouseEvent) {
    if (!containerRef.value || !raycaster || !camera || !scene || !mouse) return

    const rect = containerRef.value.getBoundingClientRect()
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

    raycaster.setFromCamera(mouse, camera)

    const intersects = raycaster.intersectObjects(pickableMeshes, false)

    if (intersects.length > 0) {
      const firstHit = intersects[0]
      const mesh = firstHit.object as THREE.Mesh

      selectionStore.select(
        {
          id: mesh.uuid,
          type: 'face',
          data: { faceIndex: firstHit.faceIndex },
        },
        event.shiftKey || event.ctrlKey || event.metaKey
      )
    } else if (!event.shiftKey && !event.ctrlKey && !event.metaKey) {
      selectionStore.clearSelection()
    }

    requestRender()
  }

  function setViewOrientation(orientation: string) {
    if (!camera || !controls) return

    const distance = camera.position.distanceTo(controls.target)

    switch (orientation) {
      case 'front':
        camera.position.set(0, 0, distance)
        break
      case 'back':
        camera.position.set(0, 0, -distance)
        break
      case 'top':
        camera.position.set(0, distance, 0)
        break
      case 'bottom':
        camera.position.set(0, -distance, 0)
        break
      case 'left':
        camera.position.set(-distance, 0, 0)
        break
      case 'right':
        camera.position.set(distance, 0, 0)
        break
      case 'isometric':
        camera.position.set(distance * 0.577, distance * 0.577, distance * 0.577)
        break
    }

    camera.lookAt(controls.target)
    requestRender()
  }

  // Map to track generated meshes by feature ID
  const featureMeshes = new Map<string, THREE.Object3D>()

  // Generate geometry from sketch profiles for extrusion
  function generateExtrudeGeometry(feature: { id: string; parameters: Record<string, unknown> }) {
    if (!scene) return

    const params = feature.parameters
    const sketchId = params.sketchId as string
    const distance = params.distance as number
    const direction = params.direction as string

    // Find the sketch feature to get its plane
    const sketchFeature = featureTreeStore.getFeatureById(sketchId)
    if (!sketchFeature) return

    const plane = sketchFeature.parameters.plane as string

    // For now, create a simple extruded box as placeholder
    // In production, this would use the actual sketch profiles
    const width = 40
    const height = distance
    const depth = 40

    const geometry = new THREE.BoxGeometry(width, height, depth)
    const material = new THREE.MeshStandardMaterial({
      color: 0x666666,
      metalness: 0.3,
      roughness: 0.7,
    })

    const mesh = new THREE.Mesh(geometry, material)

    // Position based on plane and direction
    if (plane === 'plane-xy') {
      if (direction === 'symmetric') {
        mesh.position.set(0, 0, 0)
      } else {
        mesh.position.set(0, 0, height / 2)
      }
      mesh.rotation.x = Math.PI / 2
    } else if (plane === 'plane-xz') {
      if (direction === 'symmetric') {
        mesh.position.set(0, 0, 0)
      } else {
        mesh.position.set(0, height / 2, 0)
      }
    } else if (plane === 'plane-yz') {
      if (direction === 'symmetric') {
        mesh.position.set(0, 0, 0)
      } else {
        mesh.position.set(height / 2, 0, 0)
      }
      mesh.rotation.z = Math.PI / 2
    }

    mesh.name = `extrude-${feature.id}`

    // Add edges
    const edges = new THREE.EdgesGeometry(geometry)
    const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x00ff88 })
    const wireframe = new THREE.LineSegments(edges, edgeMaterial)
    mesh.add(wireframe)

    scene.add(mesh)
    pickableMeshes.push(mesh)
    featureMeshes.set(feature.id, mesh)

    requestRender()
  }

  // Remove geometry for a feature
  function removeFeatureGeometry(featureId: string) {
    if (!scene) return

    const mesh = featureMeshes.get(featureId)
    if (mesh) {
      scene.remove(mesh)
      const index = pickableMeshes.indexOf(mesh as THREE.Mesh)
      if (index > -1) {
        pickableMeshes.splice(index, 1)
      }
      featureMeshes.delete(featureId)
      requestRender()
    }
  }

  // Rebuild all geometry from feature tree
  function rebuildGeometry() {
    if (!scene) return

    // Clear existing feature meshes
    for (const [featureId, mesh] of featureMeshes) {
      scene.remove(mesh)
      const index = pickableMeshes.indexOf(mesh as THREE.Mesh)
      if (index > -1) {
        pickableMeshes.splice(index, 1)
      }
    }
    featureMeshes.clear()

    // Generate geometry for each extrude feature
    for (const feature of featureTreeStore.features) {
      if (feature.type === 'extrude' && !feature.suppressed) {
        generateExtrudeGeometry(feature)
      }
    }

    requestRender()
  }

  // Watch for viewport settings changes
  watch(
    () => uiStore.viewportSettings.showGrid,
    (show) => {
      if (gridHelper) {
        gridHelper.visible = show
        requestRender()
      }
    }
  )

  watch(
    () => uiStore.viewportSettings.showAxes,
    (show) => {
      if (axesHelper) {
        axesHelper.visible = show
        requestRender()
      }
    }
  )

  // Watch for feature tree changes
  watch(
    () => featureTreeStore.features,
    () => {
      rebuildGeometry()
    },
    { deep: true }
  )

  onMounted(() => {
    initThree()
    // Build initial geometry from feature tree (if any)
    rebuildGeometry()

    window.addEventListener('resize', handleResize)

    // Set up resize observer for container
    const resizeObserver = new ResizeObserver(handleResize)
    if (containerRef.value) {
      resizeObserver.observe(containerRef.value)
    }
  })

  onUnmounted(() => {
    window.removeEventListener('resize', handleResize)

    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId)
    }

    if (renderer) {
      renderer.dispose()
    }

    if (controls) {
      controls.dispose()
    }
  })

  // Expose methods for external use
  defineExpose({
    setViewOrientation,
    requestRender,
  })
</script>

<template>
  <div ref="containerRef" class="viewport" @mousemove="handleMouseMove" @click="handleClick">
    <canvas ref="canvasRef" class="viewport__canvas" />

    <ViewCube class="viewport__view-cube" @orientation-change="setViewOrientation" />

    <div class="viewport__info">
      <span class="viewport__label">3D View</span>
    </div>
  </div>
</template>

<style scoped>
  .viewport {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background-color: var(--sp-bg-primary);
  }

  .viewport__canvas {
    display: block;
    width: 100%;
    height: 100%;
  }

  .viewport__view-cube {
    position: absolute;
    top: var(--sp-space-3);
    right: var(--sp-space-3);
  }

  .viewport__info {
    position: absolute;
    bottom: var(--sp-space-2);
    left: var(--sp-space-3);
    display: flex;
    align-items: center;
    gap: var(--sp-space-2);
  }

  .viewport__label {
    font-size: var(--sp-font-size-xs);
    color: var(--sp-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
</style>
