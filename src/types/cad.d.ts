// Core CAD domain types

export interface Point2D {
  x: number
  y: number
}

export interface Point3D {
  x: number
  y: number
  z: number
}

export interface Vector3D {
  x: number
  y: number
  z: number
}

export interface Transform {
  position: Point3D
  rotation: { x: number; y: number; z: number; w: number }
  scale: Point3D
}

export interface BoundingBox {
  min: Point3D
  max: Point3D
}

export interface Plane {
  origin: Point3D
  normal: Vector3D
  xAxis: Vector3D
  yAxis: Vector3D
}

// Shape handles for kernel communication
export interface ShapeHandle {
  id: string
  type: ShapeType
}

export type ShapeType = 'solid' | 'shell' | 'face' | 'wire' | 'edge' | 'vertex' | 'compound'

// Geometry types
export interface GeometryHandle {
  shapeId: string
  tessellationId?: string
  boundingBox: BoundingBox
}

// Document structure
export interface Document {
  id: string
  type: 'part' | 'assembly'
  version: string
  units: 'mm' | 'cm' | 'in'
  parts: Part[]
  metadata: DocumentMetadata
}

export interface DocumentMetadata {
  name: string
  description: string
  author: string
  created: string
  modified: string
}

export interface Part {
  id: string
  name: string
  features: Feature[]
  bodies: Body[]
  origin: Transform
}

export interface Body {
  id: string
  partId: string
  name: string
  visible: boolean
  geometry: GeometryHandle
  material?: MaterialProperties
}

export interface MaterialProperties {
  color: string
  metalness: number
  roughness: number
  opacity: number
}

// Feature types
export interface Feature {
  id: string
  name: string
  type: FeatureType
  bodyId: string | null
  parentId: string | null
  parameters: FeatureParameters
  suppressed: boolean
  order: number
}

export type FeatureType =
  | 'sketch'
  | 'extrude'
  | 'revolve'
  | 'boolean'
  | 'fillet'
  | 'chamfer'
  | 'mirror'
  | 'pattern'
  | 'plane'
  | 'shell'
  | 'draft'
  | 'loft'
  | 'sweep'

export type FeatureParameters = Record<string, unknown>

// Extrude parameters
export interface ExtrudeParameters extends FeatureParameters {
  profileIds: string[]
  distance: number
  direction: 'normal' | 'custom'
  customDirection?: Vector3D
  symmetric: boolean
  draft: number
  operation: BooleanOperation
  bodyId?: string
}

// Revolve parameters
export interface RevolveParameters extends FeatureParameters {
  profileIds: string[]
  axisType: 'edge' | 'line' | 'axis'
  axisId?: string
  axisLine?: { point: Point3D; direction: Vector3D }
  angle: number
  symmetric: boolean
  operation: BooleanOperation
  bodyId?: string
}

// Boolean parameters
export interface BooleanParameters extends FeatureParameters {
  targetBodyId: string
  toolBodyIds: string[]
  operation: BooleanOperation
  keepTools: boolean
}

export type BooleanOperation = 'new' | 'join' | 'cut' | 'intersect'

// Fillet/Chamfer parameters
export interface FilletParameters extends FeatureParameters {
  edgeIds: string[]
  radius: number
  variableRadius?: Array<{ edgeId: string; radius: number }>
}

export interface ChamferParameters extends FeatureParameters {
  edgeIds: string[]
  distance: number
  distanceType: 'equal' | 'two-distances' | 'distance-angle'
  distance2?: number
  angle?: number
}

// Mirror/Pattern parameters
export interface MirrorParameters extends FeatureParameters {
  featureIds: string[]
  planeType: 'origin' | 'face' | 'plane'
  planeId?: string
  originPlane?: 'xy' | 'xz' | 'yz'
}

export interface PatternParameters extends FeatureParameters {
  featureIds: string[]
  type: 'linear' | 'circular'
  direction1?: Vector3D
  direction2?: Vector3D
  count1: number
  count2?: number
  spacing1: number
  spacing2?: number
  axis?: { point: Point3D; direction: Vector3D }
  angle?: number
}

// Plane parameters
export interface PlaneParameters extends FeatureParameters {
  type: 'offset' | 'angle' | 'tangent' | 'three-points' | 'perpendicular'
  referenceId?: string
  offset?: number
  angle?: number
  points?: [Point3D, Point3D, Point3D]
}

// Tessellation result
export interface TessellationResult {
  vertices: Float32Array
  normals: Float32Array
  indices: Uint32Array
  faceRanges: FaceRange[]
}

export interface FaceRange {
  start: number
  count: number
  faceId: string
}

// Selection types
export type SelectionType = 'face' | 'edge' | 'vertex' | 'body' | 'feature' | 'sketch-entity'

export interface SelectionItem {
  id: string
  type: SelectionType
  bodyId?: string
  featureId?: string
  data?: unknown
}

// Export formats
export type ExportFormat = 'dxf' | 'stl' | 'step' | 'iges' | 'obj'

// File format
export interface SketchPileFile {
  version: string
  units: 'mm' | 'cm' | 'in'
  metadata: DocumentMetadata
  features: Feature[]
  bodies: Body[]
  sketches: Record<string, SketchData>
}

export interface SketchData {
  entities: SketchEntity[]
  constraints: SketchConstraint[]
  plane: Plane
}

export interface SketchEntity {
  id: string
  type: SketchEntityType
  construction: boolean
  data: Record<string, unknown>
}

export type SketchEntityType = 'point' | 'line' | 'arc' | 'circle' | 'ellipse' | 'spline'

export interface SketchConstraint {
  id: string
  type: ConstraintType
  entityIds: string[]
  value?: number
  driven: boolean
}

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
