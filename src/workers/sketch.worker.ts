import * as Comlink from 'comlink'

export interface Point2D {
  x: number
  y: number
}

export interface SketchEntity {
  id: string
  type: 'point' | 'line' | 'arc' | 'circle'
  params: Record<string, number>
}

export interface Constraint {
  id: string
  type: string
  entityIds: string[]
  value?: number
}

export interface SolverResult {
  success: boolean
  dof: number
  status: 'underconstrained' | 'fullyconstrained' | 'overconstrained'
  entities: Map<string, Record<string, number>>
  errors: string[]
}

export interface ProfileResult {
  id: string
  entityIds: string[]
  closed: boolean
  area: number
  centroid: Point2D
}

// Sketch Constraint Solver Worker
// This would integrate with planegcs WASM in production
class SketchWorker {
  private entities: Map<string, SketchEntity> = new Map()
  private constraints: Map<string, Constraint> = new Map()
  private initialized = false

  async initialize(): Promise<boolean> {
    if (this.initialized) return true

    try {
      // In production: load planegcs WASM
      console.log('Initializing constraint solver...')
      await new Promise((resolve) => setTimeout(resolve, 50))
      this.initialized = true
      console.log('Constraint solver initialized')
      return true
    } catch (error) {
      console.error('Failed to initialize constraint solver:', error)
      return false
    }
  }

  isInitialized(): boolean {
    return this.initialized
  }

  // Entity management
  addPoint(id: string, x: number, y: number): void {
    this.entities.set(id, {
      id,
      type: 'point',
      params: { x, y },
    })
  }

  addLine(id: string, x1: number, y1: number, x2: number, y2: number): void {
    this.entities.set(id, {
      id,
      type: 'line',
      params: { x1, y1, x2, y2 },
    })
  }

  addCircle(id: string, cx: number, cy: number, radius: number): void {
    this.entities.set(id, {
      id,
      type: 'circle',
      params: { cx, cy, radius },
    })
  }

  addArc(
    id: string,
    cx: number,
    cy: number,
    radius: number,
    startAngle: number,
    endAngle: number
  ): void {
    this.entities.set(id, {
      id,
      type: 'arc',
      params: { cx, cy, radius, startAngle, endAngle },
    })
  }

  removeEntity(id: string): void {
    this.entities.delete(id)
    // Remove constraints that reference this entity
    for (const [constraintId, constraint] of this.constraints) {
      if (constraint.entityIds.includes(id)) {
        this.constraints.delete(constraintId)
      }
    }
  }

  updateEntity(id: string, params: Record<string, number>): void {
    const entity = this.entities.get(id)
    if (entity) {
      entity.params = { ...entity.params, ...params }
    }
  }

  // Constraint management
  addConstraint(id: string, type: string, entityIds: string[], value?: number): void {
    this.constraints.set(id, { id, type, entityIds, value })
  }

  removeConstraint(id: string): void {
    this.constraints.delete(id)
  }

  updateConstraintValue(id: string, value: number): void {
    const constraint = this.constraints.get(id)
    if (constraint) {
      constraint.value = value
    }
  }

  // Solving
  async solve(): Promise<SolverResult> {
    // In production, this would call into planegcs
    // For now, return a placeholder result

    const dof = this.calculateDOF()

    let status: SolverResult['status'] = 'underconstrained'
    if (dof === 0) status = 'fullyconstrained'
    if (dof < 0) status = 'overconstrained'

    // Return current entity positions (no actual solving yet)
    const entityParams = new Map<string, Record<string, number>>()
    for (const [id, entity] of this.entities) {
      entityParams.set(id, { ...entity.params })
    }

    return {
      success: dof >= 0,
      dof: Math.max(0, dof),
      status,
      entities: entityParams,
      errors: dof < 0 ? ['Sketch is overconstrained'] : [],
    }
  }

  private calculateDOF(): number {
    let dof = 0

    // Calculate DOF from entities
    for (const entity of this.entities.values()) {
      switch (entity.type) {
        case 'point':
          dof += 2 // x, y
          break
        case 'line':
          dof += 4 // x1, y1, x2, y2
          break
        case 'circle':
          dof += 3 // cx, cy, radius
          break
        case 'arc':
          dof += 5 // cx, cy, radius, startAngle, endAngle
          break
      }
    }

    // Subtract DOF from constraints
    for (const constraint of this.constraints.values()) {
      switch (constraint.type) {
        case 'fixed':
          dof -= 2
          break
        case 'coincident':
          dof -= 2
          break
        case 'horizontal':
        case 'vertical':
          dof -= 1
          break
        case 'perpendicular':
        case 'parallel':
        case 'tangent':
          dof -= 1
          break
        case 'distance':
        case 'angle':
        case 'radius':
        case 'diameter':
          dof -= 1
          break
        case 'equal':
          dof -= 1
          break
        case 'symmetric':
          dof -= 2
          break
        case 'midpoint':
          dof -= 2
          break
        case 'collinear':
          dof -= 1
          break
      }
    }

    return dof
  }

  // Profile detection
  async detectProfiles(): Promise<ProfileResult[]> {
    // In production, this would use graph algorithms to find closed loops
    // For now, return an empty array
    console.log('Detecting profiles...')

    const profiles: ProfileResult[] = []

    // Simple algorithm: find lines that form closed loops
    // This is a placeholder - real implementation would be more sophisticated

    return profiles
  }

  // Utility: find connected entities
  findConnectedEntities(startId: string): string[] {
    const connected: Set<string> = new Set([startId])
    const toVisit: string[] = [startId]

    while (toVisit.length > 0) {
      const currentId = toVisit.pop()!

      for (const constraint of this.constraints.values()) {
        if (constraint.entityIds.includes(currentId)) {
          for (const entityId of constraint.entityIds) {
            if (!connected.has(entityId)) {
              connected.add(entityId)
              toVisit.push(entityId)
            }
          }
        }
      }
    }

    return Array.from(connected)
  }

  // Snap detection
  findSnapPoints(
    x: number,
    y: number,
    threshold: number
  ): Array<{ type: string; x: number; y: number; entityId?: string }> {
    const snaps: Array<{ type: string; x: number; y: number; entityId?: string }> = []

    for (const entity of this.entities.values()) {
      switch (entity.type) {
        case 'point':
          if (this.distance(x, y, entity.params.x, entity.params.y) < threshold) {
            snaps.push({
              type: 'point',
              x: entity.params.x,
              y: entity.params.y,
              entityId: entity.id,
            })
          }
          break

        case 'line':
          // Endpoints
          if (this.distance(x, y, entity.params.x1, entity.params.y1) < threshold) {
            snaps.push({
              type: 'endpoint',
              x: entity.params.x1,
              y: entity.params.y1,
              entityId: entity.id,
            })
          }
          if (this.distance(x, y, entity.params.x2, entity.params.y2) < threshold) {
            snaps.push({
              type: 'endpoint',
              x: entity.params.x2,
              y: entity.params.y2,
              entityId: entity.id,
            })
          }

          // Midpoint
          {
            const midX = (entity.params.x1 + entity.params.x2) / 2
            const midY = (entity.params.y1 + entity.params.y2) / 2
            if (this.distance(x, y, midX, midY) < threshold) {
              snaps.push({
                type: 'midpoint',
                x: midX,
                y: midY,
                entityId: entity.id,
              })
            }
          }
          break

        case 'circle': {
          // Center
          if (this.distance(x, y, entity.params.cx, entity.params.cy) < threshold) {
            snaps.push({
              type: 'center',
              x: entity.params.cx,
              y: entity.params.cy,
              entityId: entity.id,
            })
          }

          // Quadrant points
          const r = entity.params.radius
          const cx = entity.params.cx
          const cy = entity.params.cy
          const quadrants = [
            { x: cx + r, y: cy },
            { x: cx - r, y: cy },
            { x: cx, y: cy + r },
            { x: cx, y: cy - r },
          ]
          for (const q of quadrants) {
            if (this.distance(x, y, q.x, q.y) < threshold) {
              snaps.push({
                type: 'quadrant',
                x: q.x,
                y: q.y,
                entityId: entity.id,
              })
            }
          }
          break
        }
      }
    }

    return snaps
  }

  private distance(x1: number, y1: number, x2: number, y2: number): number {
    return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)
  }

  // Clear all data
  clear(): void {
    this.entities.clear()
    this.constraints.clear()
  }

  // Export/Import
  exportData(): { entities: SketchEntity[]; constraints: Constraint[] } {
    return {
      entities: Array.from(this.entities.values()),
      constraints: Array.from(this.constraints.values()),
    }
  }

  importData(data: { entities: SketchEntity[]; constraints: Constraint[] }): void {
    this.entities.clear()
    this.constraints.clear()

    for (const entity of data.entities) {
      this.entities.set(entity.id, entity)
    }

    for (const constraint of data.constraints) {
      this.constraints.set(constraint.id, constraint)
    }
  }
}

const worker = new SketchWorker()
Comlink.expose(worker)

export type SketchWorkerType = typeof worker
