import { ref, shallowRef, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { useUIStore } from '@/stores/ui'

export type CameraPosition = 'front' | 'back' | 'top' | 'bottom' | 'left' | 'right' | 'isometric'

export function useViewport() {
  const uiStore = useUIStore()

  // Three.js objects
  const scene = shallowRef<THREE.Scene | null>(null)
  const camera = shallowRef<THREE.PerspectiveCamera | THREE.OrthographicCamera | null>(null)
  const renderer = shallowRef<THREE.WebGLRenderer | null>(null)
  const controls = shallowRef<OrbitControls | null>(null)

  // State
  const isInitialized = ref(false)
  const isPerspective = ref(true)
  const cameraDistance = ref(200)
  const needsRender = ref(false)

  // Camera positions for standard views
  const cameraPositions: Record<CameraPosition, THREE.Vector3> = {
    front: new THREE.Vector3(0, 0, 1),
    back: new THREE.Vector3(0, 0, -1),
    top: new THREE.Vector3(0, 1, 0),
    bottom: new THREE.Vector3(0, -1, 0),
    left: new THREE.Vector3(-1, 0, 0),
    right: new THREE.Vector3(1, 0, 0),
    isometric: new THREE.Vector3(1, 1, 1).normalize(),
  }

  // Initialize Three.js scene
  function initScene(canvas: HTMLCanvasElement, container: HTMLElement) {
    // Create scene
    scene.value = new THREE.Scene()
    scene.value.background = new THREE.Color(uiStore.viewportSettings.backgroundColor)

    // Create camera
    const aspect = container.clientWidth / container.clientHeight
    camera.value = new THREE.PerspectiveCamera(45, aspect, 0.1, 10000)
    camera.value.position.set(150, 150, 150)

    // Create renderer
    renderer.value = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
    })
    renderer.value.setSize(container.clientWidth, container.clientHeight)
    renderer.value.setPixelRatio(Math.min(window.devicePixelRatio, 2))

    // Create controls
    controls.value = new OrbitControls(camera.value, canvas)
    controls.value.enableDamping = true
    controls.value.dampingFactor = 0.05
    controls.value.screenSpacePanning = true
    controls.value.minDistance = 10
    controls.value.maxDistance = 2000

    // Setup lighting
    setupLighting()

    isInitialized.value = true
    requestRender()

    return {
      scene: scene.value,
      camera: camera.value,
      renderer: renderer.value,
      controls: controls.value,
    }
  }

  function setupLighting() {
    if (!scene.value) return

    // Ambient light
    const ambient = new THREE.AmbientLight(0xffffff, 0.5)
    scene.value.add(ambient)

    // Key light
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.8)
    keyLight.position.set(100, 100, 100)
    scene.value.add(keyLight)

    // Fill light
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.3)
    fillLight.position.set(-100, 50, -100)
    scene.value.add(fillLight)

    // Rim light
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.2)
    rimLight.position.set(0, -100, 0)
    scene.value.add(rimLight)
  }

  // Request a render (debounced)
  function requestRender() {
    needsRender.value = true
  }

  // Perform render
  function render() {
    if (!renderer.value || !scene.value || !camera.value || !controls.value) return

    controls.value.update()
    renderer.value.render(scene.value, camera.value)
    needsRender.value = false
  }

  // Resize handler
  function handleResize(container: HTMLElement) {
    if (!renderer.value || !camera.value) return

    const width = container.clientWidth
    const height = container.clientHeight

    if (camera.value instanceof THREE.PerspectiveCamera) {
      camera.value.aspect = width / height
      camera.value.updateProjectionMatrix()
    }

    renderer.value.setSize(width, height)
    requestRender()
  }

  // Set camera to standard view
  function setCameraPosition(position: CameraPosition) {
    if (!camera.value || !controls.value) return

    const direction = cameraPositions[position].clone()
    const distance = cameraDistance.value

    camera.value.position.copy(direction.multiplyScalar(distance))
    camera.value.lookAt(controls.value.target)

    uiStore.setOrientation(position)
    requestRender()
  }

  // Zoom to fit
  function zoomToFit(boundingBox: THREE.Box3, padding = 1.5) {
    if (!camera.value || !controls.value) return

    const center = new THREE.Vector3()
    const size = new THREE.Vector3()

    boundingBox.getCenter(center)
    boundingBox.getSize(size)

    const maxDim = Math.max(size.x, size.y, size.z)
    const fov = camera.value instanceof THREE.PerspectiveCamera ? camera.value.fov : 50
    const distance = (maxDim * padding) / (2 * Math.tan((fov * Math.PI) / 360))

    cameraDistance.value = distance

    // Update controls target
    controls.value.target.copy(center)

    // Update camera position
    const direction = camera.value.position.clone().sub(controls.value.target).normalize()
    camera.value.position.copy(center).add(direction.multiplyScalar(distance))

    controls.value.update()
    requestRender()
  }

  // Toggle perspective/orthographic
  function toggleProjection() {
    if (!camera.value || !controls.value || !renderer.value) return

    const position = camera.value.position.clone()
    const target = controls.value.target.clone()

    isPerspective.value = !isPerspective.value

    if (isPerspective.value) {
      const aspect = renderer.value.domElement.width / renderer.value.domElement.height
      camera.value = new THREE.PerspectiveCamera(45, aspect, 0.1, 10000)
    } else {
      const frustumSize = cameraDistance.value
      const aspect = renderer.value.domElement.width / renderer.value.domElement.height
      camera.value = new THREE.OrthographicCamera(
        (-frustumSize * aspect) / 2,
        (frustumSize * aspect) / 2,
        frustumSize / 2,
        -frustumSize / 2,
        0.1,
        10000
      )
    }

    camera.value.position.copy(position)
    camera.value.lookAt(target)

    controls.value.object = camera.value
    controls.value.update()

    uiStore.setCameraMode(isPerspective.value ? 'perspective' : 'orthographic')
    requestRender()
  }

  // Add object to scene
  function addToScene(object: THREE.Object3D) {
    if (!scene.value) return
    scene.value.add(object)
    requestRender()
  }

  // Remove object from scene
  function removeFromScene(object: THREE.Object3D) {
    if (!scene.value) return
    scene.value.remove(object)
    requestRender()
  }

  // Get scene
  function getScene() {
    return scene.value
  }

  // Get camera
  function getCamera() {
    return camera.value
  }

  // Dispose
  function dispose() {
    if (controls.value) {
      controls.value.dispose()
    }

    if (renderer.value) {
      renderer.value.dispose()
    }

    scene.value = null
    camera.value = null
    renderer.value = null
    controls.value = null
    isInitialized.value = false
  }

  // Watch for render requests
  watch(needsRender, (needs) => {
    if (needs) {
      requestAnimationFrame(render)
    }
  })

  return {
    // State
    isInitialized,
    isPerspective,
    cameraDistance,
    needsRender,

    // Core
    initScene,
    render,
    requestRender,
    handleResize,
    dispose,

    // Camera
    setCameraPosition,
    zoomToFit,
    toggleProjection,

    // Scene management
    addToScene,
    removeFromScene,
    getScene,
    getCamera,
  }
}
