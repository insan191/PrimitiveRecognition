import { PRIMITIVE_COLORS, PRIMITIVE_ICONS } from '@entities/primitive'
import type { Primitive } from '@entities/primitive'

export function drawDemo(canvas: HTMLCanvasElement): void {
  canvas.width = 860
  canvas.height = 560
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#e8edf2'
  ctx.fillRect(0, 0, 860, 560)
  ctx.strokeStyle = '#111'
  ctx.lineWidth = 3

  ctx.beginPath()
  ctx.arc(110, 110, 72, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeRect(228, 42, 178, 138)

  ctx.beginPath()
  ctx.moveTo(538, 175)
  ctx.lineTo(448, 42)
  ctx.lineTo(628, 42)
  ctx.closePath()
  ctx.stroke()

  ctx.strokeRect(678, 42, 138, 138)

  ctx.beginPath()
  ctx.ellipse(118, 390, 102, 54, 0, 0, Math.PI * 2)
  ctx.stroke()

  ctx.beginPath()
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (Math.PI * 2 * i) / 5
    i === 0
      ? ctx.moveTo(368 + 82 * Math.cos(a), 390 + 82 * Math.sin(a))
      : ctx.lineTo(368 + 82 * Math.cos(a), 390 + 82 * Math.sin(a))
  }
  ctx.closePath()
  ctx.stroke()

  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6
    i === 0
      ? ctx.moveTo(582 + 72 * Math.cos(a), 390 + 72 * Math.sin(a))
      : ctx.lineTo(582 + 72 * Math.cos(a), 390 + 72 * Math.sin(a))
  }
  ctx.closePath()
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(778, 308)
  ctx.lineTo(840, 378)
  ctx.lineTo(778, 448)
  ctx.lineTo(716, 378)
  ctx.closePath()
  ctx.stroke()
}

export function drawResults(
  src: HTMLCanvasElement,
  out: HTMLCanvasElement,
  primitives: Primitive[],
): void {
  out.width = src.width
  out.height = src.height
  const ctx = out.getContext('2d')!
  ctx.drawImage(src, 0, 0)

  for (const p of primitives) {
    const color = PRIMITIVE_COLORS[p.type]
    const { x, y, w, h } = p.geom.bbox
    const hull = p.geom.hull

    if (hull.length > 2) {
      ctx.beginPath()
      ctx.moveTo(hull[0][0], hull[0][1])
      for (let i = 1; i < hull.length; i++) ctx.lineTo(hull[i][0], hull[i][1])
      ctx.closePath()
      ctx.strokeStyle = color
      ctx.lineWidth = 2.5
      ctx.stroke()
      ctx.fillStyle = color + '18'
      ctx.fill()
    }

    ctx.strokeStyle = color + '55'
    ctx.lineWidth = 1
    ctx.setLineDash([4, 3])
    ctx.strokeRect(x, y, w, h)
    ctx.setLineDash([])

    const lbl = `${PRIMITIVE_ICONS[p.type]} ${p.label} ${Math.round(p.confidence * 100)}%`
    ctx.font = 'bold 12px monospace'
    const tw = ctx.measureText(lbl).width
    const lx = x, ly = Math.max(y - 8, 14)
    ctx.fillStyle = color + 'ee'
    ctx.fillRect(lx - 2, ly - 13, tw + 10, 16)
    ctx.fillStyle = '#000c'
    ctx.fillText(lbl, lx + 3, ly)
  }

  ctx.fillStyle = '#000b'
  ctx.fillRect(0, out.height - 26, out.width, 26)
  ctx.fillStyle = '#22c55e'
  ctx.font = 'bold 12px monospace'
  ctx.fillText(`▸ Найдено: ${primitives.length} объектов`, 8, out.height - 8)
}
