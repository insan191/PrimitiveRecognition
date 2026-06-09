import type { Classification, Geometry } from '@entities/primitive'

export function classify(g: Geometry): Classification {
  const { vertices: v, circularity: c, aspectRatio: ar, edgeCV, meanAngle, bbox } = g
  const { w, h } = bbox

  if (ar > 6 || ar < 0.17)
    return { type: 'LINE', label: 'Прямая линия', confidence: 0.87 }

  // Round shapes: high meanAngle + many vertices.
  // Hexagon mimics circle here — distinguish by edgeCV:
  //   Circle:    edgeCV ≈ 0.10–0.20 (curved hull → equal chord lengths)
  //   Hexagon:   edgeCV ≈ 0.27–0.45 (6 equal long edges + noise short edges)
  if (meanAngle > 125 && v > 5) {
    if (edgeCV > 0.26 && c < 0.97) {
      if (ar < 0.70 || ar > 1.40)
        return { type: 'ELLIPSE', label: 'Эллипс', confidence: Math.min(0.88, c) }
      return { type: 'HEXAGON', label: 'Шестиугольник', confidence: 0.84 }
    }
    if (ar > 0.75 && ar < 1.33)
      return { type: 'CIRCLE', label: 'Окружность', confidence: Math.min(0.93, c * 1.05) }
    return { type: 'ELLIPSE', label: 'Эллипс', confidence: Math.min(0.9, c) }
  }

  if (meanAngle > 110 && v > 5 && (ar < 0.68 || ar > 1.48))
    return { type: 'ELLIPSE', label: 'Эллипс', confidence: Math.min(0.87, c) }

  if (v === 3 || meanAngle < 78)
    return { type: 'TRIANGLE', label: 'Треугольник', confidence: 0.91 }

  // Unified quadrilateral block using fillFraction
  // Rhombus:     edgeCV≈0, fillF≈0.50, all edges equal
  // Square:      fillF≈0.97, ar 0.88–1.14
  // Rectangle:   fillF≈0.97, ar outside [0.88, 1.14]
  const ff = g.hullArea / (w * h || 1)
  const rr = w / (h || 1)

  if (edgeCV < 0.08 && ff < 0.70 && rr > 0.60 && rr < 1.60)
    return { type: 'RHOMBUS', label: 'Ромб', confidence: 0.89 }

  if (ff > 0.85 && v <= 7 && meanAngle < 140) {
    return rr > 0.88 && rr < 1.14
      ? { type: 'SQUARE', label: 'Квадрат', confidence: 0.89 }
      : { type: 'RECTANGLE', label: 'Прямоугольник', confidence: 0.89 }
  }

  if (v === 3) return { type: 'TRIANGLE', label: 'Треугольник', confidence: 0.91 }

  if (v === 5 || (meanAngle >= 100 && meanAngle <= 120 && v >= 4 && v <= 6))
    return { type: 'PENTAGON', label: 'Пятиугольник', confidence: 0.86 }

  if (v === 6 || (meanAngle >= 115 && meanAngle <= 133 && v >= 5 && v <= 8)) {
    const ff6 = g.hullArea / (w * h || 1)
    if (ff6 > 0.88) {
      const r6 = w / (h || 1)
      return r6 > 0.88 && r6 < 1.14
        ? { type: 'SQUARE', label: 'Квадрат', confidence: 0.84 }
        : { type: 'RECTANGLE', label: 'Прямоугольник', confidence: 0.84 }
    }
    return { type: 'HEXAGON', label: 'Шестиугольник', confidence: 0.86 }
  }

  if (meanAngle >= 78 && meanAngle <= 108) {
    const ratio = w / (h || 1)
    return ratio > 0.88 && ratio < 1.14
      ? { type: 'SQUARE', label: 'Квадрат', confidence: 0.83 }
      : { type: 'RECTANGLE', label: 'Прямоугольник', confidence: 0.83 }
  }

  if (v === 5) return { type: 'PENTAGON', label: 'Пятиугольник', confidence: 0.8 }
  if (v === 6) return { type: 'HEXAGON', label: 'Шестиугольник', confidence: 0.8 }
  if (v >= 7 && c > 0.72) return { type: 'CIRCLE', label: 'Окружность', confidence: c * 0.82 }
  if (v >= 7) return { type: 'POLYGON', label: 'Многоугольник', confidence: 0.65 }

  return { type: 'UNKNOWN', label: 'Неизвестно', confidence: 0.3 }
}
