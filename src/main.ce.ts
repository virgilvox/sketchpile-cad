import { defineCustomElement, type ComponentPublicInstance } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import App from './App.vue'
import styles from './styles/global.css?inline'
import variables from './styles/variables.css?inline'
import reset from './styles/reset.css?inline'

// Types for external communication
export interface SketchPileProps {
  projectUrl?: string
  initialProject?: ProjectData
  showToolbar?: boolean
  showFeatureTree?: boolean
  showPropertyPanel?: boolean
  readOnly?: boolean
  accentColor?: string
}

export interface ProjectData {
  version: string
  units: 'mm' | 'cm' | 'in'
  metadata: {
    name: string
    description?: string
    author?: string
  }
  features: unknown[]
  bodies: unknown[]
  sketches: Record<string, unknown>
}

export interface SketchPileEmits {
  'project-loaded': ProjectData
  'project-changed': ProjectData
  'selection-changed': { type: string; ids: string[] }
  'export-requested': { format: string }
  error: { message: string; code?: string }
}

// Create custom element
const SketchPileElement = defineCustomElement(App, {
  styles: [variables, reset, styles],
  configureApp(app) {
    // Set up Pinia
    const pinia = createPinia()
    setActivePinia(pinia)
    app.use(pinia)
  },
})

// Register the custom element
export function register(tagName = 'sketchpile-cad') {
  if (!customElements.get(tagName)) {
    customElements.define(tagName, SketchPileElement)
  }
}

// Auto-register with default name
register()

// Export for programmatic usage
export { SketchPileElement }

// Helper to create instance programmatically
export function createSketchPile(
  container: HTMLElement,
  props: SketchPileProps = {}
): ComponentPublicInstance {
  const element = document.createElement('sketchpile-cad')

  // Set properties
  if (props.projectUrl) {
    element.setAttribute('project-url', props.projectUrl)
  }
  if (props.initialProject) {
    ;(element as unknown as { initialProject: ProjectData }).initialProject = props.initialProject
  }
  if (props.showToolbar !== undefined) {
    element.setAttribute('show-toolbar', String(props.showToolbar))
  }
  if (props.showFeatureTree !== undefined) {
    element.setAttribute('show-feature-tree', String(props.showFeatureTree))
  }
  if (props.showPropertyPanel !== undefined) {
    element.setAttribute('show-property-panel', String(props.showPropertyPanel))
  }
  if (props.readOnly !== undefined) {
    element.setAttribute('read-only', String(props.readOnly))
  }
  if (props.accentColor) {
    element.style.setProperty('--sp-accent', props.accentColor)
  }

  container.appendChild(element)

  return element as unknown as ComponentPublicInstance
}

// Types already exported with interface declarations above
