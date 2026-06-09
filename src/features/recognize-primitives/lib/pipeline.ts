import { findComponents } from '@shared/lib/image-processing/flood-fill'
import { gaussBlur, otsu, toGray } from '@shared/lib/image-processing/preprocessing'
import type { PipelineResult } from '@entities/primitive'
import { classify } from './classify'
import { computeGeometry } from './compute-geometry'

export function runPipeline(imageData: ImageData): PipelineResult {
  const t0 = performance.now()
  const { data, width: w, height: h } = imageData
  const stages: { name: string; ok: boolean }[] = []

  const gray = toGray(data, w, h)
  stages.push({ name: 'GrayscaleConverter', ok: true })

  const blur = gaussBlur(gray, w, h)
  stages.push({ name: 'GaussianBlur(5×5)', ok: true })

  const tVal = otsu(blur, w, h)
  const bin = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) bin[i] = blur[i] < tVal - 4 ? 255 : 0
  stages.push({ name: `OtsuThreshold(t=${tVal})`, ok: true })

  const dil = new Uint8Array(w * h)
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      let m = 0
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) m = Math.max(m, bin[(y + dy) * w + (x + dx)])
      dil[y * w + x] = m
    }
  stages.push({ name: 'Dilate(1px)', ok: true })

  const comps = findComponents(dil, w, h)
  stages.push({ name: `FloodFill → ${comps.length}`, ok: true })

  const imgArea = w * h
  const filtered = comps.filter((c) => {
    const bb = c.bbox
    return bb.w * bb.h < imgArea * 0.8 && bb.w < w * 0.95 && bb.h < h * 0.95
  })

  const primitives = filtered
    .map((comp) => {
      const geom = computeGeometry(comp)
      const cls = classify(geom)
      return { ...cls, geom, comp }
    })
    .filter((p) => p.confidence >= 0.3)

  stages.push({ name: `Classify → ${primitives.length} объектов`, ok: true })

  return { primitives, stages, totalMs: performance.now() - t0 }
}
