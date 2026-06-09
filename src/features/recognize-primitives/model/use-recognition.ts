import { useCallback, useRef, useState } from 'react'
import type { PipelineResult } from '@entities/primitive'
import { drawDemo, drawResults } from '../lib/canvas-draw'
import { runPipeline } from '../lib/pipeline'

export type LogEntry = { t: 'ok' | 'info' | 'warn' | 'muted'; m: string }
export type PipelineStepState = 0 | 1 | 2

export function useRecognition() {
  const [result, setResult] = useState<PipelineResult | null>(null)
  const [stepStates, setStepStates] = useState<PipelineStepState[]>([0, 0, 0, 0, 0, 0])
  const [isRunning, setIsRunning] = useState(false)
  const [logs, setLogs] = useState<LogEntry[]>([{ t: 'muted', m: '// Ожидание запуска конвейера...' }])
  const [isDragging, setIsDragging] = useState(false)

  const inputRef = useRef<HTMLCanvasElement>(null)
  const outputRef = useRef<HTMLCanvasElement>(null)
  const hiddenRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const log = useCallback((t: LogEntry['t'], m: string) => {
    setLogs((prev) => [...prev.slice(-14), { t, m }])
  }, [])

  const animate = useCallback(
    (stages: { name: string; ok: boolean }[], ms: number) => {
      setStepStates([0, 0, 0, 0, 0, 0])
      setLogs([])
      const msgs = [
        '📥 Загрузка...',
        '⬜ Gray+Blur',
        '⚫ Otsu+Dilate',
        '🔍 FloodFill',
        '📐 Hull+EdgeCV+DP',
        `📊 Готово ${ms.toFixed(0)}мс`,
      ]
      msgs.forEach((m, i) =>
        setTimeout(() => {
          setStepStates((p) => p.map((_, j) => (j < i ? 2 : j === i ? 1 : 0)) as PipelineStepState[])
          log(i === 5 ? 'ok' : 'info', m)
          if (i === 3) stages.forEach((s) => log('ok', `   ✓ ${s.name}`))
          if (i === 5) setTimeout(() => setStepStates([2, 2, 2, 2, 2, 2]), 400)
        }, i * 380),
      )
    },
    [log],
  )

  const run = useCallback(
    (src: HTMLCanvasElement) => {
      setIsRunning(true)
      const hc = hiddenRef.current!
      hc.width = src.width
      hc.height = src.height
      hc.getContext('2d')!.drawImage(src, 0, 0)
      const imgData = hc.getContext('2d')!.getImageData(0, 0, hc.width, hc.height)

      setTimeout(() => {
        try {
          const res = runPipeline(imgData)
          animate(res.stages, res.totalMs)
          setTimeout(() => {
            drawResults(src, outputRef.current!, res.primitives)
          }, 380 * 6 + 300)
          setResult(res)
        } catch (e) {
          log('warn', '✗ ' + (e instanceof Error ? e.message : String(e)))
        }
        setIsRunning(false)
      }, 30)
    },
    [animate, log],
  )

  const runDemo = useCallback(() => {
    const ic = inputRef.current!
    drawDemo(ic)
    const oc = outputRef.current!
    oc.width = ic.width
    oc.height = ic.height
    oc.getContext('2d')!.clearRect(0, 0, oc.width, oc.height)
    run(ic)
  }, [run])

  const loadFile = useCallback(
    (file: File | null | undefined) => {
      if (!file?.type.startsWith('image/')) return
      const img = new Image()
      img.onload = () => {
        const ic = inputRef.current!
        let { width: iw, height: ih } = img
        const mW = 900, mH = 600
        if (iw > mW) { ih = (ih * mW) / iw; iw = mW }
        if (ih > mH) { iw = (iw * mH) / ih; ih = mH }
        ic.width = Math.round(iw)
        ic.height = Math.round(ih)
        ic.getContext('2d')!.drawImage(img, 0, 0, ic.width, ic.height)
        const oc = outputRef.current!
        oc.width = ic.width
        oc.height = ic.height
        oc.getContext('2d')!.clearRect(0, 0, oc.width, oc.height)
        run(ic)
      }
      const reader = new FileReader()
      reader.onload = (e) => { img.src = e.target!.result as string }
      reader.readAsDataURL(file)
    },
    [run],
  )

  return {
    result,
    stepStates,
    isRunning,
    logs,
    isDragging,
    setIsDragging,
    inputRef,
    outputRef,
    hiddenRef,
    fileInputRef,
    runDemo,
    loadFile,
  }
}
