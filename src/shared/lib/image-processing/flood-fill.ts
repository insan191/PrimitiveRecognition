import type { Component } from '@entities/primitive'

export function findComponents(bin: Uint8Array, w: number, h: number): Component[] {
  const vis = new Uint8Array(w * h)
  const res: Component[] = []

  for (let sy = 1; sy < h - 1; sy++) {
    for (let sx = 1; sx < w - 1; sx++) {
      if (bin[sy * w + sx] !== 255 || vis[sy * w + sx]) continue

      const stack: [number, number][] = [[sx, sy]]
      const pixels: [number, number][] = []
      let mnX = sx, mxX = sx, mnY = sy, mxY = sy

      while (stack.length) {
        const [cx, cy] = stack.pop()!
        const idx = cy * w + cx
        if (vis[idx] || bin[idx] !== 255) continue
        vis[idx] = 1
        pixels.push([cx, cy])
        if (cx < mnX) mnX = cx
        if (cx > mxX) mxX = cx
        if (cy < mnY) mnY = cy
        if (cy > mxY) mxY = cy
        if (cx + 1 < w - 1 && !vis[cy * w + cx + 1] && bin[cy * w + cx + 1] === 255) stack.push([cx + 1, cy])
        if (cx - 1 > 0 && !vis[cy * w + cx - 1] && bin[cy * w + cx - 1] === 255) stack.push([cx - 1, cy])
        if (cy + 1 < h - 1 && !vis[(cy + 1) * w + cx] && bin[(cy + 1) * w + cx] === 255) stack.push([cx, cy + 1])
        if (cy - 1 > 0 && !vis[(cy - 1) * w + cx] && bin[(cy - 1) * w + cx] === 255) stack.push([cx, cy - 1])
      }

      if (pixels.length >= 150)
        res.push({ pixels, area: pixels.length, bbox: { x: mnX, y: mnY, w: mxX - mnX, h: mxY - mnY } })
    }
  }

  return res.sort((a, b) => b.area - a.area)
}
