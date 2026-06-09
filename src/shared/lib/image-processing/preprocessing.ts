export function toGray(data: Uint8ClampedArray, w: number, h: number): Uint8Array {
  const g = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++)
    g[i] = Math.round(0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2])
  return g
}

export function gaussBlur(src: Uint8Array, w: number, h: number): Uint8Array {
  const k = [1, 4, 6, 4, 1, 4, 16, 24, 16, 4, 6, 24, 36, 24, 6, 4, 16, 24, 16, 4, 1, 4, 6, 4, 1]
  const dst = new Uint8Array(w * h)
  for (let y = 2; y < h - 2; y++)
    for (let x = 2; x < w - 2; x++) {
      let s = 0
      for (let ky = -2; ky <= 2; ky++)
        for (let kx = -2; kx <= 2; kx++)
          s += src[(y + ky) * w + (x + kx)] * k[(ky + 2) * 5 + (kx + 2)]
      dst[y * w + x] = s >> 8
    }
  return dst
}

export function otsu(g: Uint8Array, w: number, h: number): number {
  const hist = new Int32Array(256)
  for (let i = 0; i < w * h; i++) hist[g[i]]++
  let sum = 0
  for (let i = 0; i < 256; i++) sum += i * hist[i]
  let sB = 0, wB = 0, best = 0, t = 128
  const total = w * h
  for (let i = 0; i < 256; i++) {
    wB += hist[i]
    if (!wB) continue
    const wF = total - wB
    if (!wF) break
    sB += i * hist[i]
    const v = wB * wF * (sB / wB - (sum - sB) / wF) ** 2
    if (v > best) { best = v; t = i }
  }
  return t
}
