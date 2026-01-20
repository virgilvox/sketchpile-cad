import { BaseFeature, FeatureFactory } from './Feature'
import type { GeometryHandle, ExtrudeParameters, Vector3D } from '@/types/cad.d'

export class ExtrudeFeature extends BaseFeature {
  constructor(name: string, parameters: Partial<ExtrudeParameters> = {}) {
    super('extrude', name, {
      profileIds: [],
      distance: 10,
      direction: 'normal',
      symmetric: false,
      draft: 0,
      operation: 'new',
      ...parameters,
    })
  }

  validate(): string[] {
    const errors: string[] = []
    const params = this.parameters as ExtrudeParameters

    if (!params.profileIds || params.profileIds.length === 0) {
      errors.push('No profiles selected for extrusion')
    }

    if (params.distance <= 0) {
      errors.push('Extrusion distance must be greater than 0')
    }

    if (params.draft < -89 || params.draft > 89) {
      errors.push('Draft angle must be between -89 and 89 degrees')
    }

    if (params.direction === 'custom' && !params.customDirection) {
      errors.push('Custom direction vector is required')
    }

    if (params.operation !== 'new' && !params.bodyId) {
      errors.push('Target body is required for join/cut/intersect operations')
    }

    return errors
  }

  async execute(): Promise<GeometryHandle | null> {
    const params = this.parameters as ExtrudeParameters

    // In production, this would call the CAD kernel
    // const kernel = useCADKernel().getWorker()
    // const result = await kernel.extrude(params)

    // Placeholder implementation
    console.log('Executing extrude:', params)

    return {
      shapeId: crypto.randomUUID(),
      boundingBox: {
        min: { x: -10, y: -10, z: 0 },
        max: { x: 10, y: 10, z: params.distance },
      },
    }
  }

  setDistance(distance: number): void {
    this.setParameter('distance', distance)
  }

  getDistance(): number {
    return this.getParameter<number>('distance') ?? 10
  }

  setDirection(direction: 'normal' | 'custom', customDirection?: Vector3D): void {
    this.setParameter('direction', direction)
    if (customDirection) {
      this.setParameter('customDirection', customDirection)
    }
  }

  setSymmetric(symmetric: boolean): void {
    this.setParameter('symmetric', symmetric)
  }

  setDraft(draft: number): void {
    this.setParameter('draft', draft)
  }

  setOperation(operation: ExtrudeParameters['operation']): void {
    this.setParameter('operation', operation)
  }

  setTargetBody(bodyId: string): void {
    this.setParameter('bodyId', bodyId)
  }

  addProfile(profileId: string): void {
    const profiles = this.getParameter<string[]>('profileIds') ?? []
    if (!profiles.includes(profileId)) {
      this.setParameter('profileIds', [...profiles, profileId])
    }
  }

  removeProfile(profileId: string): void {
    const profiles = this.getParameter<string[]>('profileIds') ?? []
    this.setParameter('profileIds', profiles.filter(id => id !== profileId))
  }
}

// Register with factory
FeatureFactory.register('extrude', ExtrudeFeature as never)
