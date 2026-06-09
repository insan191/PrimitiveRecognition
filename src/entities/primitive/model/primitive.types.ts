export type PrimitiveType =
  | 'LINE'
  | 'CIRCLE'
  | 'TRIANGLE'
  | 'RECTANGLE'
  | 'SQUARE'
  | 'RHOMBUS'
  | 'ELLIPSE'
  | 'PENTAGON'
  | 'HEXAGON'
  | 'POLYGON'
  | 'UNKNOWN'

export interface BBox {
  x: number
  y: number
  w: number
  h: number
}

export interface Component {
  pixels: [number, number][]
  area: number
  bbox: BBox
}

export interface Geometry {
  area: number
  hullArea: number
  circularity: number
  vertices: number
  aspectRatio: number
  edgeCV: number
  meanAngle: number
  angles: number[]
  hull: [number, number][]
  simp: [number, number][]
  bbox: BBox
  center: { x: number; y: number }
}

export interface Classification {
  type: PrimitiveType
  label: string
  confidence: number
}

export interface Primitive extends Classification {
  geom: Geometry
  comp: Component
}

export interface PipelineStage {
  name: string
  ok: boolean
}

export interface PipelineResult {
  primitives: Primitive[]
  stages: PipelineStage[]
  totalMs: number
}
