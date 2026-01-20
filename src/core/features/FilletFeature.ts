import { BaseFeature, FeatureFactory } from './Feature'
import type { GeometryHandle, FilletParameters } from '@/types/cad.d'

export class FilletFeature extends BaseFeature {
  constructor(name: string, parameters: Partial<FilletParameters> = {}) {
    super('fillet', name, {
      edgeIds: [],
      radius: 2,
      ...parameters,
    })
  }

  validate(): string[] {
    const errors: string[] = []
    const params = this.parameters as FilletParameters

    if (!params.edgeIds || params.edgeIds.length === 0) {
      errors.push('No edges selected for fillet')
    }

    if (params.radius <= 0) {
      errors.push('Fillet radius must be greater than 0')
    }

    if (params.variableRadius) {
      for (const vr of params.variableRadius) {
        if (vr.radius <= 0) {
          errors.push(`Variable radius for edge ${vr.edgeId} must be greater than 0`)
        }
      }
    }

    return errors
  }

  async execute(): Promise<GeometryHandle | null> {
    const params = this.parameters as FilletParameters

    console.log('Executing fillet:', params)

    // Placeholder implementation
    return {
      shapeId: crypto.randomUUID(),
      boundingBox: {
        min: { x: -20, y: -20, z: -20 },
        max: { x: 20, y: 20, z: 20 },
      },
    }
  }

  setRadius(radius: number): void {
    this.setParameter('radius', radius)
  }

  getRadius(): number {
    return this.getParameter<number>('radius') ?? 2
  }

  addEdge(edgeId: string): void {
    const edges = this.getParameter<string[]>('edgeIds') ?? []
    if (!edges.includes(edgeId)) {
      this.setParameter('edgeIds', [...edges, edgeId])
    }
  }

  removeEdge(edgeId: string): void {
    const edges = this.getParameter<string[]>('edgeIds') ?? []
    this.setParameter('edgeIds', edges.filter(id => id !== edgeId))

    // Also remove any variable radius for this edge
    const variableRadius = this.getParameter<FilletParameters['variableRadius']>('variableRadius')
    if (variableRadius) {
      this.setParameter('variableRadius', variableRadius.filter(vr => vr.edgeId !== edgeId))
    }
  }

  setVariableRadius(edgeId: string, radius: number): void {
    const variableRadius = this.getParameter<FilletParameters['variableRadius']>('variableRadius') ?? []
    const existing = variableRadius.find(vr => vr.edgeId === edgeId)

    if (existing) {
      existing.radius = radius
    } else {
      variableRadius.push({ edgeId, radius })
    }

    this.setParameter('variableRadius', variableRadius)
  }

  removeVariableRadius(edgeId: string): void {
    const variableRadius = this.getParameter<FilletParameters['variableRadius']>('variableRadius')
    if (variableRadius) {
      this.setParameter('variableRadius', variableRadius.filter(vr => vr.edgeId !== edgeId))
    }
  }

  getEdgeCount(): number {
    return (this.getParameter<string[]>('edgeIds') ?? []).length
  }
}

FeatureFactory.register('fillet', FilletFeature as never)
