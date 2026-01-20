import { BaseFeature, FeatureFactory } from './Feature'
import type { GeometryHandle, RevolveParameters, Point3D, Vector3D } from '@/types/cad.d'

export class RevolveFeature extends BaseFeature {
  constructor(name: string, parameters: Partial<RevolveParameters> = {}) {
    super('revolve', name, {
      profileIds: [],
      axisType: 'line',
      angle: 360,
      symmetric: false,
      operation: 'new',
      ...parameters,
    })
  }

  validate(): string[] {
    const errors: string[] = []
    const params = this.parameters as RevolveParameters

    if (!params.profileIds || params.profileIds.length === 0) {
      errors.push('No profiles selected for revolution')
    }

    if (params.angle === 0) {
      errors.push('Revolution angle cannot be 0')
    }

    if (params.angle < -360 || params.angle > 360) {
      errors.push('Revolution angle must be between -360 and 360 degrees')
    }

    if (params.axisType === 'edge' && !params.axisId) {
      errors.push('Axis edge is required')
    }

    if (params.axisType === 'line' && !params.axisLine) {
      errors.push('Axis line definition is required')
    }

    if (params.operation !== 'new' && !params.bodyId) {
      errors.push('Target body is required for join/cut/intersect operations')
    }

    return errors
  }

  async execute(): Promise<GeometryHandle | null> {
    const params = this.parameters as RevolveParameters

    console.log('Executing revolve:', params)

    // Placeholder implementation
    return {
      shapeId: crypto.randomUUID(),
      boundingBox: {
        min: { x: -50, y: -50, z: -50 },
        max: { x: 50, y: 50, z: 50 },
      },
    }
  }

  setAngle(angle: number): void {
    this.setParameter('angle', angle)
  }

  getAngle(): number {
    return this.getParameter<number>('angle') ?? 360
  }

  setAxisFromEdge(edgeId: string): void {
    this.setParameter('axisType', 'edge')
    this.setParameter('axisId', edgeId)
  }

  setAxisFromLine(point: Point3D, direction: Vector3D): void {
    this.setParameter('axisType', 'line')
    this.setParameter('axisLine', { point, direction })
  }

  setSymmetric(symmetric: boolean): void {
    this.setParameter('symmetric', symmetric)
  }

  setOperation(operation: RevolveParameters['operation']): void {
    this.setParameter('operation', operation)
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

FeatureFactory.register('revolve', RevolveFeature as never)
