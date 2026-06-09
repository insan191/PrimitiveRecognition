type Point = [number, number]

export function convexHull(pts: Point[]): Point[] {
  if (pts.length < 3) return pts
  let s = 0
  for (let i = 1; i < pts.length; i++)
    if (pts[i][0] < pts[s][0] || (pts[i][0] === pts[s][0] && pts[i][1] > pts[s][1])) s = i
  const hull: Point[] = []
  let cur = s
  do {
    hull.push(pts[cur])
    let nxt = (cur + 1) % pts.length
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[cur], [bx, by] = pts[nxt], [cx, cy] = pts[i]
      if ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax) < 0) nxt = i
    }
    cur = nxt
  } while (cur !== s && hull.length <= pts.length)
  return hull
}

export function dpSimp(pts: Point[], eps: number): Point[] {
  if (pts.length < 3) return pts
  const [x1, y1] = pts[0], [x2, y2] = pts[pts.length - 1]
  const len = Math.hypot(x2 - x1, y2 - y1)
  let mD = 0, mI = 1
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i]
    const d = len > 0
      ? Math.abs((y2 - y1) * px - (x2 - x1) * py + x2 * y1 - y2 * x1) / len
      : Math.hypot(px - x1, py - y1)
    if (d > mD) { mD = d; mI = i }
  }
  if (mD > eps) {
    const L = dpSimp(pts.slice(0, mI + 1), eps)
    const R = dpSimp(pts.slice(mI), eps)
    return [...L.slice(0, -1), ...R]
  }
  return [pts[0], pts[pts.length - 1]]
}
