import type { Feature, FeatureType, FeatureParameters, GeometryHandle } from '@/types/cad.d'

export abstract class BaseFeature implements Feature {
  public id: string
  public name: string
  public type: FeatureType
  public bodyId: string | null
  public parentId: string | null
  public parameters: FeatureParameters
  public suppressed: boolean
  public order: number

  protected geometry: GeometryHandle | null = null
  protected needsRegeneration = true
  protected errors: string[] = []

  constructor(type: FeatureType, name: string, parameters: FeatureParameters = {}) {
    this.id = crypto.randomUUID()
    this.name = name
    this.type = type
    this.bodyId = null
    this.parentId = null
    this.parameters = parameters
    this.suppressed = false
    this.order = 0
  }

  abstract execute(): Promise<GeometryHandle | null>

  abstract validate(): string[]

  async regenerate(): Promise<boolean> {
    if (this.suppressed) {
      return true
    }

    this.errors = this.validate()
    if (this.errors.length > 0) {
      return false
    }

    try {
      this.geometry = await this.execute()
      this.needsRegeneration = false
      return true
    } catch (error) {
      this.errors.push(error instanceof Error ? error.message : String(error))
      return false
    }
  }

  getGeometry(): GeometryHandle | null {
    return this.geometry
  }

  getErrors(): string[] {
    return [...this.errors]
  }

  setParameter(name: string, value: unknown): void {
    this.parameters[name] = value
    this.needsRegeneration = true
  }

  getParameter<T>(name: string): T | undefined {
    return this.parameters[name] as T
  }

  suppress(): void {
    this.suppressed = true
  }

  unsuppress(): void {
    this.suppressed = false
    this.needsRegeneration = true
  }

  clone(): BaseFeature {
    const cloned = Object.create(Object.getPrototypeOf(this))
    cloned.id = crypto.randomUUID()
    cloned.name = `${this.name} (Copy)`
    cloned.type = this.type
    cloned.bodyId = this.bodyId
    cloned.parentId = this.parentId
    cloned.parameters = { ...this.parameters }
    cloned.suppressed = this.suppressed
    cloned.order = this.order
    cloned.geometry = null
    cloned.needsRegeneration = true
    cloned.errors = []
    return cloned
  }

  serialize(): Feature {
    return {
      id: this.id,
      name: this.name,
      type: this.type,
      bodyId: this.bodyId,
      parentId: this.parentId,
      parameters: this.parameters,
      suppressed: this.suppressed,
      order: this.order,
    }
  }

  static deserialize(_data: Feature): BaseFeature {
    // This would be implemented by a factory
    throw new Error('Use FeatureFactory.create() instead')
  }
}

// Feature factory for creating features from serialized data
export class FeatureFactory {
  private static registry: Map<FeatureType, new (...args: never[]) => BaseFeature> = new Map()

  static register(type: FeatureType, featureClass: new (...args: never[]) => BaseFeature): void {
    this.registry.set(type, featureClass)
  }

  static create(data: Feature): BaseFeature | null {
    const FeatureClass = this.registry.get(data.type)
    if (!FeatureClass) {
      console.warn(`Unknown feature type: ${data.type}`)
      return null
    }

    // Create instance and restore state
    const feature = new (FeatureClass as new (type: FeatureType, name: string, params: FeatureParameters) => BaseFeature)(
      data.type,
      data.name,
      data.parameters
    )
    feature.id = data.id
    feature.bodyId = data.bodyId
    feature.parentId = data.parentId
    feature.suppressed = data.suppressed
    feature.order = data.order

    return feature
  }
}
