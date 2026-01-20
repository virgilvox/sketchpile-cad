import { ref, computed } from 'vue'
import { useDocumentStore } from '@/stores/document'

export interface SnapPoint {
  type: SnapType
  x: number
  y: number
  entityId?: string
  priority: number
}

export type SnapType =
  | 'grid'
  | 'endpoint'
  | 'midpoint'
  | 'center'
  | 'quadrant'
  | 'intersection'
  | 'perpendicular'
  | 'tangent'
  | 'nearest'

interface SnapConfig {
  enabled: boolean
  types: Set<SnapType>
  threshold: number
}

// Quadtree for spatial indexing
class QuadTree<T extends { x: number; y: number }> {
  private items: T[] = []
  private children: QuadTree<T>[] | null = null
  private maxItems = 10
  private maxDepth = 8

  constructor(
    private bounds: { x: number; y: number; width: number; height: number },
    private depth = 0
  ) {}

  insert(item: T): boolean {
    if (!this.contains(item.x, item.y)) {
      return false
    }

    if (this.children === null && this.items.length < this.maxItems) {
      this.items.push(item)
      return true
    }

    if (this.children === null && this.depth < this.maxDepth) {
      this.subdivide()
    }

    if (this.children !== null) {
      for (const child of this.children) {
        if (child.insert(item)) {
          return true
        }
      }
    }

    this.items.push(item)
    return true
  }

  query(x: number, y: number, radius: number): T[] {
    const results: T[] = []

    if (!this.intersectsCircle(x, y, radius)) {
      return results
    }

    for (const item of this.items) {
      const dist = Math.sqrt((item.x - x) ** 2 + (item.y - y) ** 2)
      if (dist <= radius) {
        results.push(item)
      }
    }

    if (this.children !== null) {
      for (const child of this.children) {
        results.push(...child.query(x, y, radius))
      }
    }

    return results
  }

  clear(): void {
    this.items = []
    this.children = null
  }

  private contains(x: number, y: number): boolean {
    return (
      x >= this.bounds.x &&
      x < this.bounds.x + this.bounds.width &&
      y >= this.bounds.y &&
      y < this.bounds.y + this.bounds.height
    )
  }

  private intersectsCircle(x: number, y: number, radius: number): boolean {
    const closestX = Math.max(this.bounds.x, Math.min(x, this.bounds.x + this.bounds.width))
    const closestY = Math.max(this.bounds.y, Math.min(y, this.bounds.y + this.bounds.height))
    const dist = Math.sqrt((x - closestX) ** 2 + (y - closestY) ** 2)
    return dist <= radius
  }

  private subdivide(): void {
    const halfWidth = this.bounds.width / 2
    const halfHeight = this.bounds.height / 2
    const x = this.bounds.x
    const y = this.bounds.y

    this.children = [
      new QuadTree({ x, y, width: halfWidth, height: halfHeight }, this.depth + 1),
      new QuadTree({ x: x + halfWidth, y, width: halfWidth, height: halfHeight }, this.depth + 1),
      new QuadTree({ x, y: y + halfHeight, width: halfWidth, height: halfHeight }, this.depth + 1),
      new QuadTree(
        { x: x + halfWidth, y: y + halfHeight, width: halfWidth, height: halfHeight },
        this.depth + 1
      ),
    ]

    for (const item of this.items) {
      for (const child of this.children) {
        if (child.insert(item)) {
          break
        }
      }
    }
    this.items = []
  }
}

export function useSnapping() {
  const documentStore = useDocumentStore()

  // Snap configuration
  const config = ref<SnapConfig>({
    enabled: true,
    types: new Set(['grid', 'endpoint', 'midpoint', 'center', 'intersection']),
    threshold: 10,
  })

  // Spatial index for snap points
  const snapIndex = new QuadTree<SnapPoint>(
    { x: -10000, y: -10000, width: 20000, height: 20000 }
  )

  // Snap type priorities (lower is higher priority)
  const snapPriorities: Record<SnapType, number> = {
    endpoint: 1,
    center: 2,
    midpoint: 3,
    intersection: 4,
    quadrant: 5,
    perpendicular: 6,
    tangent: 7,
    grid: 8,
    nearest: 9,
  }

  // Enable/disable snapping
  function setEnabled(enabled: boolean) {
    config.value.enabled = enabled
  }

  // Toggle snap type
  function toggleSnapType(type: SnapType) {
    if (config.value.types.has(type)) {
      config.value.types.delete(type)
    } else {
      config.value.types.add(type)
    }
  }

  // Set threshold
  function setThreshold(threshold: number) {
    config.value.threshold = threshold
  }

  // Add snap point to index
  function addSnapPoint(point: SnapPoint) {
    snapIndex.insert(point)
  }

  // Clear snap index
  function clearSnapPoints() {
    snapIndex.clear()
  }

  // Find best snap point near position
  function findSnap(x: number, y: number): SnapPoint | null {
    if (!config.value.enabled) return null

    // First check geometry snaps
    const geometrySnaps = snapIndex.query(x, y, config.value.threshold)
      .filter(snap => config.value.types.has(snap.type))
      .sort((a, b) => {
        // Sort by priority, then by distance
        if (a.priority !== b.priority) {
          return a.priority - b.priority
        }
        const distA = Math.sqrt((a.x - x) ** 2 + (a.y - y) ** 2)
        const distB = Math.sqrt((b.x - x) ** 2 + (b.y - y) ** 2)
        return distA - distB
      })

    if (geometrySnaps.length > 0) {
      return geometrySnaps[0]
    }

    // Grid snap as fallback
    if (config.value.types.has('grid')) {
      return snapToGrid(x, y)
    }

    return null
  }

  // Snap to grid
  function snapToGrid(x: number, y: number): SnapPoint {
    const gridSize = documentStore.settings.gridSize
    return {
      type: 'grid',
      x: Math.round(x / gridSize) * gridSize,
      y: Math.round(y / gridSize) * gridSize,
      priority: snapPriorities.grid,
    }
  }

  // Find endpoint snaps for a line
  function findLineEndpoints(x1: number, y1: number, x2: number, y2: number, entityId: string): SnapPoint[] {
    return [
      { type: 'endpoint', x: x1, y: y1, entityId, priority: snapPriorities.endpoint },
      { type: 'endpoint', x: x2, y: y2, entityId, priority: snapPriorities.endpoint },
      {
        type: 'midpoint',
        x: (x1 + x2) / 2,
        y: (y1 + y2) / 2,
        entityId,
        priority: snapPriorities.midpoint,
      },
    ]
  }

  // Find center snap for a circle
  function findCircleSnaps(cx: number, cy: number, radius: number, entityId: string): SnapPoint[] {
    return [
      { type: 'center', x: cx, y: cy, entityId, priority: snapPriorities.center },
      { type: 'quadrant', x: cx + radius, y: cy, entityId, priority: snapPriorities.quadrant },
      { type: 'quadrant', x: cx - radius, y: cy, entityId, priority: snapPriorities.quadrant },
      { type: 'quadrant', x: cx, y: cy + radius, entityId, priority: snapPriorities.quadrant },
      { type: 'quadrant', x: cx, y: cy - radius, entityId, priority: snapPriorities.quadrant },
    ]
  }

  // Find intersection of two lines
  function findLineIntersection(
    x1: number, y1: number, x2: number, y2: number,
    x3: number, y3: number, x4: number, y4: number
  ): { x: number; y: number } | null {
    const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4)
    if (Math.abs(denom) < 1e-10) return null

    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom

    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return {
        x: x1 + t * (x2 - x1),
        y: y1 + t * (y2 - y1),
      }
    }

    return null
  }

  // Find nearest point on line to given point
  function findNearestPointOnLine(
    px: number, py: number,
    x1: number, y1: number, x2: number, y2: number
  ): { x: number; y: number } {
    const dx = x2 - x1
    const dy = y2 - y1
    const len2 = dx * dx + dy * dy

    if (len2 === 0) return { x: x1, y: y1 }

    let t = ((px - x1) * dx + (py - y1) * dy) / len2
    t = Math.max(0, Math.min(1, t))

    return {
      x: x1 + t * dx,
      y: y1 + t * dy,
    }
  }

  // Computed
  const isEnabled = computed(() => config.value.enabled)
  const activeSnapTypes = computed(() => Array.from(config.value.types))

  return {
    // Config
    config,
    isEnabled,
    activeSnapTypes,

    // Actions
    setEnabled,
    toggleSnapType,
    setThreshold,
    addSnapPoint,
    clearSnapPoints,
    findSnap,
    snapToGrid,

    // Helpers
    findLineEndpoints,
    findCircleSnaps,
    findLineIntersection,
    findNearestPointOnLine,
  }
}
