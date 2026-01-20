import { BaseFeature, FeatureFactory } from './Feature'
import type { GeometryHandle, ChamferParameters } from '@/types/cad.d'

export class ChamferFeature extends BaseFeature {
  constructor(name: string, parameters: Partial<ChamferParameters> = {}) {
    super('chamfer', name, {
      edgeIds: [],
      distance: 2,
      distanceType: 'equal',
      ...parameters,
    })
  }

  validate(): string[] {
    const errors: string[] = []
    const params = this.parameters as ChamferParameters

    if (!params.edgeIds || params.edgeIds.length === 0) {
      errors.push('No edges selected for chamfer')
    }

    if (params.distance <= 0) {
      errors.push('Chamfer distance must be greater than 0')
    }

    if (params.distanceType === 'two-distances' && (!params.distance2 || params.distance2 <= 0)) {
      errors.push('Second distance must be greater than 0')
    }

    if (params.distanceType === 'distance-angle') {
      if (!params.angle || params.angle <= 0 || params.angle >= 90) {
        errors.push('Chamfer angle must be between 0 and 90 degrees')
      }
    }

    return errors
  }

  async execute(): Promise<GeometryHandle | null> {
    const params = this.parameters as ChamferParameters

    console.log('Executing chamfer:', params)

    return {
      shapeId: crypto.randomUUID(),
      boundingBox: {
        min: { x: -20, y: -20, z: -20 },
        max: { x: 20, y: 20, z: 20 },
      },
    }
  }

  setDistance(distance: number): void {
    this.setParameter('distance', distance)
  }

  getDistance(): number {
    return this.getParameter<number>('distance') ?? 2
  }

  setDistanceType(type: ChamferParameters['distanceType']): void {
    this.setParameter('distanceType', type)
  }

  setSecondDistance(distance2: number): void {
    this.setParameter('distance2', distance2)
  }

  setAngle(angle: number): void {
    this.setParameter('angle', angle)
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
  }

  getEdgeCount(): number {
    return (this.getParameter<string[]>('edgeIds') ?? []).length
  }
}

FeatureFactory.register('chamfer', ChamferFeature as never)
