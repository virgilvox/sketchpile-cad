import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export type SketchEntityType = 'point' | 'line' | 'arc' | 'circle' | 'ellipse' | 'spline' | 'rectangle'

export type ConstraintType =
  | 'coincident'
  | 'horizontal'
  | 'vertical'
  | 'perpendicular'
  | 'parallel'
  | 'tangent'
  | 'equal'
  | 'concentric'
  | 'symmetric'
  | 'fixed'
  | 'midpoint'
  | 'collinear'
  | 'distance'
  | 'angle'
  | 'radius'
  | 'diameter'

export interface Point2D {
  x: number
  y: number
}

export interface SketchEntity {
  id: string
  type: SketchEntityType
  construction: boolean
  selected: boolean
  data: Record<string, unknown>
}

export interface LineEntity extends SketchEntity {
  type: 'line'
  data: {
    start: Point2D
    end: Point2D
  }
}

export interface CircleEntity extends SketchEntity {
  type: 'circle'
  data: {
    center: Point2D
    radius: number
  }
}

export interface ArcEntity extends SketchEntity {
  type: 'arc'
  data: {
    center: Point2D
    radius: number
    startAngle: number
    endAngle: number
  }
}

export interface Constraint {
  id: string
  type: ConstraintType
  entityIds: string[]
  value?: number
  driven: boolean
}

export interface SketchProfile {
  id: string
  entityIds: string[]
  closed: boolean
  area: number
}

export type ConstraintStatus = 'underconstrained' | 'fullyconstrained' | 'overconstrained'

export const useSketchStore = defineStore('sketch', () => {
  // State
  const activeSketchId = ref<string | null>(null)
  const entities = ref<Map<string, SketchEntity>>(new Map())
  const constraints = ref<Map<string, Constraint>>(new Map())
  const profiles = ref<SketchProfile[]>([])

  const isEditing = ref(false)
  const workPlane = ref<string>('XY')
  const gridSnap = ref(true)
  const constraintSnap = ref(true)

  // Current drawing state
  const currentTool = ref<string | null>(null)
  const drawingPoints = ref<Point2D[]>([])
  const previewEntity = ref<SketchEntity | null>(null)

  // Computed
  const entityList = computed(() => Array.from(entities.value.values()))

  const constraintList = computed(() => Array.from(constraints.value.values()))

  const selectedEntities = computed(() => entityList.value.filter((e) => e.selected))

  const constraintStatus = computed<ConstraintStatus>(() => {
    // This would be determined by the constraint solver
    // For now, return underconstrained as default
    const totalDOF = calculateDegreesOfFreedom()
    if (totalDOF > 0) return 'underconstrained'
    if (totalDOF < 0) return 'overconstrained'
    return 'fullyconstrained'
  })

  const hasUnsavedChanges = computed(() => {
    return entities.value.size > 0 || constraints.value.size > 0
  })

  // Helper functions
  function calculateDegreesOfFreedom(): number {
    // Each point has 2 DOF (x, y)
    // Each constraint removes DOF based on its type
    let dof = 0

    for (const entity of entities.value.values()) {
      switch (entity.type) {
        case 'point':
          dof += 2
          break
        case 'line':
          dof += 4 // 2 points
          break
        case 'circle':
          dof += 3 // center (2) + radius (1)
          break
        case 'arc':
          dof += 5 // center (2) + radius (1) + start/end angles (2)
          break
      }
    }

    for (const constraint of constraints.value.values()) {
      switch (constraint.type) {
        case 'fixed':
          dof -= 2
          break
        case 'coincident':
        case 'perpendicular':
        case 'parallel':
        case 'tangent':
        case 'horizontal':
        case 'vertical':
          dof -= 1
          break
        case 'distance':
        case 'angle':
        case 'radius':
          dof -= 1
          break
        case 'equal':
          dof -= 1
          break
      }
    }

    return dof
  }

  // Actions
  function startSketch(sketchId: string, plane: string) {
    activeSketchId.value = sketchId
    workPlane.value = plane
    isEditing.value = true
    entities.value.clear()
    constraints.value.clear()
    profiles.value = []
  }

  function finishSketch() {
    isEditing.value = false
    detectProfiles()
    activeSketchId.value = null
  }

  function cancelSketch() {
    isEditing.value = false
    entities.value.clear()
    constraints.value.clear()
    profiles.value = []
    activeSketchId.value = null
  }

  function addEntity(entity: Omit<SketchEntity, 'id'>): string {
    const id = crypto.randomUUID()
    entities.value.set(id, { ...entity, id } as SketchEntity)
    return id
  }

  function updateEntity(id: string, updates: Partial<SketchEntity>) {
    const entity = entities.value.get(id)
    if (entity) {
      entities.value.set(id, { ...entity, ...updates })
    }
  }

  function deleteEntity(id: string) {
    entities.value.delete(id)
    // Remove constraints that reference this entity
    for (const [constraintId, constraint] of constraints.value) {
      if (constraint.entityIds.includes(id)) {
        constraints.value.delete(constraintId)
      }
    }
  }

  function addConstraint(constraint: Omit<Constraint, 'id'>): string {
    const id = crypto.randomUUID()
    constraints.value.set(id, { ...constraint, id })
    return id
  }

  function deleteConstraint(id: string) {
    constraints.value.delete(id)
  }

  function selectEntity(id: string, addToSelection = false) {
    if (!addToSelection) {
      // Deselect all
      for (const entity of entities.value.values()) {
        entity.selected = false
      }
    }
    const entity = entities.value.get(id)
    if (entity) {
      entity.selected = !entity.selected
    }
  }

  function clearSelection() {
    for (const entity of entities.value.values()) {
      entity.selected = false
    }
  }

  function setTool(tool: string | null) {
    currentTool.value = tool
    drawingPoints.value = []
    previewEntity.value = null
  }

  function addDrawingPoint(point: Point2D) {
    drawingPoints.value.push(point)
  }

  function clearDrawingPoints() {
    drawingPoints.value = []
  }

  function setPreviewEntity(entity: SketchEntity | null) {
    previewEntity.value = entity
  }

  // Line creation helpers
  function createLine(start: Point2D, end: Point2D, construction = false): string {
    return addEntity({
      type: 'line',
      construction,
      selected: false,
      data: { start, end },
    })
  }

  function createCircle(center: Point2D, radius: number, construction = false): string {
    return addEntity({
      type: 'circle',
      construction,
      selected: false,
      data: { center, radius },
    })
  }

  function createArc(
    center: Point2D,
    radius: number,
    startAngle: number,
    endAngle: number,
    construction = false
  ): string {
    return addEntity({
      type: 'arc',
      construction,
      selected: false,
      data: { center, radius, startAngle, endAngle },
    })
  }

  function createRectangle(corner1: Point2D, corner2: Point2D, construction = false): string[] {
    const ids: string[] = []
    ids.push(createLine({ x: corner1.x, y: corner1.y }, { x: corner2.x, y: corner1.y }, construction))
    ids.push(createLine({ x: corner2.x, y: corner1.y }, { x: corner2.x, y: corner2.y }, construction))
    ids.push(createLine({ x: corner2.x, y: corner2.y }, { x: corner1.x, y: corner2.y }, construction))
    ids.push(createLine({ x: corner1.x, y: corner2.y }, { x: corner1.x, y: corner1.y }, construction))
    return ids
  }

  // Profile detection - find closed loops that can be extruded
  function detectProfiles() {
    profiles.value = []
    const entityArray = Array.from(entities.value.values())

    // 1. Circles are always closed profiles
    const circles = entityArray.filter((e) => e.type === 'circle')
    for (const circle of circles) {
      const data = circle.data as { center: Point2D; radius: number }
      profiles.value.push({
        id: crypto.randomUUID(),
        entityIds: [circle.id],
        closed: true,
        area: Math.PI * data.radius * data.radius,
      })
    }

    // 2. Find connected line loops
    const lines = entityArray.filter((e) => e.type === 'line') as LineEntity[]
    const usedLineIds = new Set<string>()

    for (const startLine of lines) {
      if (usedLineIds.has(startLine.id)) continue

      const loop = findClosedLoop(startLine, lines, usedLineIds)
      if (loop && loop.length >= 3) {
        const lineIds = loop.map((l) => l.id)
        lineIds.forEach((id) => usedLineIds.add(id))

        profiles.value.push({
          id: crypto.randomUUID(),
          entityIds: lineIds,
          closed: true,
          area: calculatePolygonArea(loop),
        })
      }
    }
  }

  // Helper to find a closed loop starting from a line
  function findClosedLoop(
    startLine: LineEntity,
    allLines: LineEntity[],
    usedIds: Set<string>
  ): LineEntity[] | null {
    const tolerance = 0.1 // mm tolerance for point matching

    function pointsMatch(p1: Point2D, p2: Point2D): boolean {
      return Math.abs(p1.x - p2.x) < tolerance && Math.abs(p1.y - p2.y) < tolerance
    }

    function findConnectedLine(
      currentEnd: Point2D,
      visited: Set<string>
    ): { line: LineEntity; end: Point2D } | null {
      for (const line of allLines) {
        if (visited.has(line.id) || usedIds.has(line.id)) continue
        const data = line.data as { start: Point2D; end: Point2D }

        if (pointsMatch(currentEnd, data.start)) {
          return { line, end: data.end }
        }
        if (pointsMatch(currentEnd, data.end)) {
          return { line, end: data.start }
        }
      }
      return null
    }

    const startData = startLine.data as { start: Point2D; end: Point2D }
    const loop: LineEntity[] = [startLine]
    const visited = new Set<string>([startLine.id])
    let currentEnd = startData.end
    const targetStart = startData.start

    // Try to find a path back to the start
    for (let i = 0; i < 100; i++) {
      // Max 100 segments
      // Check if we've closed the loop
      if (loop.length >= 3 && pointsMatch(currentEnd, targetStart)) {
        return loop
      }

      const next = findConnectedLine(currentEnd, visited)
      if (!next) break

      loop.push(next.line)
      visited.add(next.line.id)
      currentEnd = next.end
    }

    return null
  }

  // Calculate area of a polygon formed by lines using shoelace formula
  function calculatePolygonArea(lines: LineEntity[]): number {
    if (lines.length < 3) return 0

    // Extract ordered vertices from the lines
    const vertices: Point2D[] = []
    const firstData = lines[0].data as { start: Point2D; end: Point2D }
    vertices.push(firstData.start)

    let currentEnd = firstData.end
    vertices.push(currentEnd)

    for (let i = 1; i < lines.length; i++) {
      const data = lines[i].data as { start: Point2D; end: Point2D }
      const tolerance = 0.1

      if (
        Math.abs(currentEnd.x - data.start.x) < tolerance &&
        Math.abs(currentEnd.y - data.start.y) < tolerance
      ) {
        currentEnd = data.end
      } else {
        currentEnd = data.start
      }
      if (i < lines.length - 1) {
        vertices.push(currentEnd)
      }
    }

    // Shoelace formula
    let area = 0
    for (let i = 0; i < vertices.length; i++) {
      const j = (i + 1) % vertices.length
      area += vertices[i].x * vertices[j].y
      area -= vertices[j].x * vertices[i].y
    }

    return Math.abs(area) / 2
  }

  // Constraint helpers
  function addCoincidentConstraint(entity1Id: string, entity2Id: string) {
    return addConstraint({
      type: 'coincident',
      entityIds: [entity1Id, entity2Id],
      driven: false,
    })
  }

  function addDistanceConstraint(entity1Id: string, entity2Id: string, value: number) {
    return addConstraint({
      type: 'distance',
      entityIds: [entity1Id, entity2Id],
      value,
      driven: false,
    })
  }

  function addHorizontalConstraint(entityId: string) {
    return addConstraint({
      type: 'horizontal',
      entityIds: [entityId],
      driven: false,
    })
  }

  function addVerticalConstraint(entityId: string) {
    return addConstraint({
      type: 'vertical',
      entityIds: [entityId],
      driven: false,
    })
  }

  // Export sketch data
  function exportSketch() {
    return {
      entities: Array.from(entities.value.entries()),
      constraints: Array.from(constraints.value.entries()),
      profiles: profiles.value,
      workPlane: workPlane.value,
    }
  }

  function importSketch(data: ReturnType<typeof exportSketch>) {
    entities.value = new Map(data.entities)
    constraints.value = new Map(data.constraints)
    profiles.value = data.profiles
    workPlane.value = data.workPlane
  }

  return {
    // State
    activeSketchId,
    entities,
    constraints,
    profiles,
    isEditing,
    workPlane,
    gridSnap,
    constraintSnap,
    currentTool,
    drawingPoints,
    previewEntity,

    // Computed
    entityList,
    constraintList,
    selectedEntities,
    constraintStatus,
    hasUnsavedChanges,

    // Actions
    startSketch,
    finishSketch,
    cancelSketch,
    addEntity,
    updateEntity,
    deleteEntity,
    addConstraint,
    deleteConstraint,
    selectEntity,
    clearSelection,
    setTool,
    addDrawingPoint,
    clearDrawingPoints,
    setPreviewEntity,
    createLine,
    createCircle,
    createArc,
    createRectangle,
    detectProfiles,
    addCoincidentConstraint,
    addDistanceConstraint,
    addHorizontalConstraint,
    addVerticalConstraint,
    exportSketch,
    importSketch,
  }
})
