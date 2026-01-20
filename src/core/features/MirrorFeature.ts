import { BaseFeature, FeatureFactory } from './Feature'
import type { GeometryHandle, MirrorParameters } from '@/types/cad.d'

export class MirrorFeature extends BaseFeature {
  constructor(name: string, parameters: Partial<MirrorParameters> = {}) {
    super('mirror', name, {
      featureIds: [],
      planeType: 'origin',
      originPlane: 'yz',
      ...parameters,
    })
  }

  validate(): string[] {
    const errors: string[] = []
    const params = this.parameters as MirrorParameters

    if (!params.featureIds || params.featureIds.length === 0) {
      errors.push('No features selected for mirror')
    }

    if (params.planeType === 'face' && !params.planeId) {
      errors.push('Mirror plane face is required')
    }

    if (params.planeType === 'plane' && !params.planeId) {
      errors.push('Mirror plane is required')
    }

    return errors
  }

  async execute(): Promise<GeometryHandle | null> {
    const params = this.parameters as MirrorParameters

    console.log('Executing mirror:', params)

    return {
      shapeId: crypto.randomUUID(),
      boundingBox: {
        min: { x: -40, y: -20, z: -20 },
        max: { x: 40, y: 20, z: 20 },
      },
    }
  }

  setPlaneType(type: MirrorParameters['planeType']): void {
    this.setParameter('planeType', type)
  }

  setOriginPlane(plane: 'xy' | 'xz' | 'yz'): void {
    this.setParameter('planeType', 'origin')
    this.setParameter('originPlane', plane)
  }

  setMirrorPlane(planeId: string): void {
    this.setParameter('planeType', 'plane')
    this.setParameter('planeId', planeId)
  }

  setMirrorFace(faceId: string): void {
    this.setParameter('planeType', 'face')
    this.setParameter('planeId', faceId)
  }

  addFeature(featureId: string): void {
    const features = this.getParameter<string[]>('featureIds') ?? []
    if (!features.includes(featureId)) {
      this.setParameter('featureIds', [...features, featureId])
    }
  }

  removeFeature(featureId: string): void {
    const features = this.getParameter<string[]>('featureIds') ?? []
    this.setParameter('featureIds', features.filter(id => id !== featureId))
  }

  getFeatureCount(): number {
    return (this.getParameter<string[]>('featureIds') ?? []).length
  }
}

FeatureFactory.register('mirror', MirrorFeature as never)
