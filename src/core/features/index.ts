// Feature exports
export { BaseFeature, FeatureFactory } from './Feature'
export { SketchFeature } from './SketchFeature'
export { ExtrudeFeature } from './ExtrudeFeature'
export { RevolveFeature } from './RevolveFeature'
export { BooleanFeature } from './BooleanFeature'
export { FilletFeature } from './FilletFeature'
export { ChamferFeature } from './ChamferFeature'
export { MirrorFeature } from './MirrorFeature'

// Re-export types
export type {
  Feature,
  FeatureType,
  FeatureParameters,
  ExtrudeParameters,
  RevolveParameters,
  BooleanParameters,
  FilletParameters,
  ChamferParameters,
  MirrorParameters,
  PatternParameters,
  PlaneParameters,
} from '@/types/cad.d'
