import { BaseFeature, FeatureFactory } from './Feature'
import type { GeometryHandle, BooleanParameters, BooleanOperation } from '@/types/cad.d'

export class BooleanFeature extends BaseFeature {
  constructor(name: string, parameters: Partial<BooleanParameters> = {}) {
    super('boolean', name, {
      targetBodyId: '',
      toolBodyIds: [],
      operation: 'join',
      keepTools: false,
      ...parameters,
    })
  }

  validate(): string[] {
    const errors: string[] = []
    const params = this.parameters as BooleanParameters

    if (!params.targetBodyId) {
      errors.push('Target body is required')
    }

    if (!params.toolBodyIds || params.toolBodyIds.length === 0) {
      errors.push('At least one tool body is required')
    }

    if (params.targetBodyId && params.toolBodyIds.includes(params.targetBodyId)) {
      errors.push('Target body cannot be used as a tool body')
    }

    return errors
  }

  async execute(): Promise<GeometryHandle | null> {
    const params = this.parameters as BooleanParameters

    console.log('Executing boolean:', params)

    // Placeholder implementation
    return {
      shapeId: crypto.randomUUID(),
      boundingBox: {
        min: { x: -30, y: -30, z: -30 },
        max: { x: 30, y: 30, z: 30 },
      },
    }
  }

  setTargetBody(bodyId: string): void {
    this.setParameter('targetBodyId', bodyId)
  }

  getTargetBody(): string {
    return this.getParameter<string>('targetBodyId') ?? ''
  }

  setOperation(operation: BooleanOperation): void {
    this.setParameter('operation', operation)
  }

  getOperation(): BooleanOperation {
    return this.getParameter<BooleanOperation>('operation') ?? 'join'
  }

  addToolBody(bodyId: string): void {
    const tools = this.getParameter<string[]>('toolBodyIds') ?? []
    if (!tools.includes(bodyId)) {
      this.setParameter('toolBodyIds', [...tools, bodyId])
    }
  }

  removeToolBody(bodyId: string): void {
    const tools = this.getParameter<string[]>('toolBodyIds') ?? []
    this.setParameter('toolBodyIds', tools.filter(id => id !== bodyId))
  }

  setKeepTools(keep: boolean): void {
    this.setParameter('keepTools', keep)
  }

  static union(name: string, targetBodyId: string, toolBodyIds: string[]): BooleanFeature {
    return new BooleanFeature(name, {
      targetBodyId,
      toolBodyIds,
      operation: 'join',
    })
  }

  static subtract(name: string, targetBodyId: string, toolBodyIds: string[]): BooleanFeature {
    return new BooleanFeature(name, {
      targetBodyId,
      toolBodyIds,
      operation: 'cut',
    })
  }

  static intersect(name: string, targetBodyId: string, toolBodyIds: string[]): BooleanFeature {
    return new BooleanFeature(name, {
      targetBodyId,
      toolBodyIds,
      operation: 'intersect',
    })
  }
}

FeatureFactory.register('boolean', BooleanFeature as never)
