import type { PrimitiveType } from './primitive.types'

export const PRIMITIVE_COLORS: Record<PrimitiveType, string> = {
  LINE: '#ff7043',
  CIRCLE: '#26c6da',
  TRIANGLE: '#66bb6a',
  RECTANGLE: '#ef5350',
  SQUARE: '#ab47bc',
  RHOMBUS: '#f97316',
  ELLIPSE: '#42a5f5',
  PENTAGON: '#ffca28',
  HEXAGON: '#26a69a',
  POLYGON: '#8d6e63',
  UNKNOWN: '#bdbdbd',
}

export const PRIMITIVE_ICONS: Record<PrimitiveType, string> = {
  LINE: '╱',
  CIRCLE: '◯',
  TRIANGLE: '△',
  RECTANGLE: '▭',
  SQUARE: '□',
  RHOMBUS: '◇',
  ELLIPSE: '⬭',
  PENTAGON: '⬠',
  HEXAGON: '⬡',
  POLYGON: '⬟',
  UNKNOWN: '?',
}
