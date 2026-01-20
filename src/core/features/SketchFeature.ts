import { BaseFeature, FeatureFactory } from './Feature'
import type { GeometryHandle, Plane, Vector3D, SketchData, SketchEntity, SketchConstraint } from '@/types/cad.d'

export interface SketchParameters {
  plane: Plane
  planeType: 'origin' | 'face' | 'plane'
  planeId?: string
  originPlane?: 'xy' | 'xz' | 'yz'
  entities: SketchEntity[]
  constraints: SketchConstraint[]
}

export class SketchFeature extends BaseFeature {
  constructor(name: string, parameters: Partial<SketchParameters> = {}) {
    const defaultPlane: Plane = {
      origin: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
      xAxis: { x: 1, y: 0, z: 0 },
      yAxis: { x: 0, y: 1, z: 0 },
    }

    super('sketch', name, {
      plane: defaultPlane,
      planeType: 'origin',
      originPlane: 'xy',
      entities: [],
      constraints: [],
      ...parameters,
    })
  }

  validate(): string[] {
    const errors: string[] = []
    const params = this.parameters as unknown as SketchParameters

    if (params.planeType === 'face' && !params.planeId) {
      errors.push('Sketch plane face is required')
    }

    if (params.planeType === 'plane' && !params.planeId) {
      errors.push('Sketch plane is required')
    }

    return errors
  }

  async execute(): Promise<GeometryHandle | null> {
    // Sketches don't produce direct geometry
    // They contain 2D entities that are used by other features (extrude, revolve)
    return null
  }

  // Plane management
  setOriginPlane(plane: 'xy' | 'xz' | 'yz'): void {
    let normal: Vector3D
    let xAxis: Vector3D
    let yAxis: Vector3D

    switch (plane) {
      case 'xy':
        normal = { x: 0, y: 0, z: 1 }
        xAxis = { x: 1, y: 0, z: 0 }
        yAxis = { x: 0, y: 1, z: 0 }
        break
      case 'xz':
        normal = { x: 0, y: 1, z: 0 }
        xAxis = { x: 1, y: 0, z: 0 }
        yAxis = { x: 0, y: 0, z: 1 }
        break
      case 'yz':
        normal = { x: 1, y: 0, z: 0 }
        xAxis = { x: 0, y: 1, z: 0 }
        yAxis = { x: 0, y: 0, z: 1 }
        break
    }

    this.setParameter('planeType', 'origin')
    this.setParameter('originPlane', plane)
    this.setParameter('plane', {
      origin: { x: 0, y: 0, z: 0 },
      normal,
      xAxis,
      yAxis,
    })
  }

  getPlane(): Plane {
    return this.getParameter<Plane>('plane')!
  }

  // Entity management
  getEntities(): SketchEntity[] {
    return this.getParameter<SketchEntity[]>('entities') ?? []
  }

  addEntity(entity: SketchEntity): void {
    const entities = this.getEntities()
    entities.push(entity)
    this.setParameter('entities', entities)
  }

  updateEntity(id: string, updates: Partial<SketchEntity>): void {
    const entities = this.getEntities()
    const index = entities.findIndex(e => e.id === id)
    if (index !== -1) {
      entities[index] = { ...entities[index], ...updates }
      this.setParameter('entities', entities)
    }
  }

  removeEntity(id: string): void {
    const entities = this.getEntities().filter(e => e.id !== id)
    this.setParameter('entities', entities)

    // Also remove constraints referencing this entity
    const constraints = this.getConstraints().filter(c => !c.entityIds.includes(id))
    this.setParameter('constraints', constraints)
  }

  // Constraint management
  getConstraints(): SketchConstraint[] {
    return this.getParameter<SketchConstraint[]>('constraints') ?? []
  }

  addConstraint(constraint: SketchConstraint): void {
    const constraints = this.getConstraints()
    constraints.push(constraint)
    this.setParameter('constraints', constraints)
  }

  removeConstraint(id: string): void {
    const constraints = this.getConstraints().filter(c => c.id !== id)
    this.setParameter('constraints', constraints)
  }

  updateConstraintValue(id: string, value: number): void {
    const constraints = this.getConstraints()
    const constraint = constraints.find(c => c.id === id)
    if (constraint) {
      constraint.value = value
      this.setParameter('constraints', constraints)
    }
  }

  // Export sketch data
  exportSketchData(): SketchData {
    return {
      entities: this.getEntities(),
      constraints: this.getConstraints(),
      plane: this.getPlane(),
    }
  }

  // Import sketch data
  importSketchData(data: SketchData): void {
    this.setParameter('entities', data.entities)
    this.setParameter('constraints', data.constraints)
    this.setParameter('plane', data.plane)
  }

  // Statistics
  getEntityCount(): number {
    return this.getEntities().length
  }

  getConstraintCount(): number {
    return this.getConstraints().length
  }

  // Check if sketch has closed profiles
  hasClosedProfiles(): boolean {
    // This would need proper profile detection algorithm
    return this.getEntities().length >= 3
  }
}

FeatureFactory.register('sketch', SketchFeature as never)
