import { convexHull, dpSimp } from '@shared/lib/image-processing/geometry'
import type { Component, Geometry } from '@entities/primitive'

export function computeGeometry(comp: Component): Geometry {
  const { pixels, area, bbox } = comp
  const { x: bx, y: by, w: bw, h: bh } = bbox
  const cx = bx + bw / 2
  const cy = by + bh / 2

  const pSet = new Set(pixels.map(([px, py]) => py * 100000 + px))
  const border = pixels.filter(
    ([px, py]) =>
      !pSet.has((py - 1) * 100000 + px) ||
      !pSet.has((py + 1) * 100000 + px) ||
      !pSet.has(py * 100000 + px - 1) ||
      !pSet.has(py * 100000 + px + 1),
  )

  const step = Math.max(1, Math.floor(border.length / 500))
  const sparse = border.filter((_, i) => i % step === 0)

  const hull = convexHull(sparse)

  let perim = 0, hArea = 0
  for (let i = 0; i < hull.length; i++) {
    const [x1, y1] = hull[i], [x2, y2] = hull[(i + 1) % hull.length]
    perim += Math.hypot(x2 - x1, y2 - y1)
    hArea += x1 * y2 - x2 * y1
  }
  hArea = Math.abs(hArea) / 2

  const circularity = perim > 0 ? Math.min(1, (4 * Math.PI * hArea) / perim ** 2) : 0

  const eps = Math.max(8, 0.08 * Math.min(bw, bh))
  const simp = dpSimp(hull, eps)
  const nv = simp.length - 1
  const vertices = Math.max(3, nv)

  const simpEdges: number[] = []
  for (let i = 0; i < nv; i++) {
    const [x1, y1] = simp[i], [x2, y2] = simp[(i + 1) % nv]
    simpEdges.push(Math.hypot(x2 - x1, y2 - y1))
  }
  const meanEdge = simpEdges.reduce((s, e) => s + e, 0) / (simpEdges.length || 1)
  const stdEdge = Math.sqrt(
    simpEdges.reduce((s, e) => s + (e - meanEdge) ** 2, 0) / (simpEdges.length || 1),
  )
  const edgeCV = meanEdge > 0 ? stdEdge / meanEdge : 1

  const angles: number[] = []
  for (let i = 0; i < nv; i++) {
    const [ax, ay] = simp[i], [bx2, by2] = simp[(i + 1) % nv], [cx2, cy2] = simp[(i + 2) % nv]
    const ux = ax - bx2, uy = ay - by2, vx = cx2 - bx2, vy = cy2 - by2
    const dot = ux * vx + uy * vy
    const cross = ux * vy - uy * vx
    angles.push((Math.atan2(Math.abs(cross), dot) * 180) / Math.PI)
  }
  const meanAngle = angles.reduce((s, a) => s + a, 0) / (angles.length || 1)
  const aspectRatio = bh > 0 ? bw / bh : 1

  return { area, hullArea: hArea, circularity, vertices, aspectRatio, edgeCV, meanAngle, angles, hull, simp, bbox, center: { x: cx, y: cy } }
}
