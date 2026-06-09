import type { RefObject } from 'react'

interface CanvasViewerProps {
  inputRef: RefObject<HTMLCanvasElement | null>
  outputRef: RefObject<HTMLCanvasElement | null>
}

const PANELS = [
  { label: '🖼️ Входное изображение', key: 'input' },
  { label: '✅ Результат распознавания', key: 'output' },
]

export function CanvasViewer({ inputRef, outputRef }: CanvasViewerProps) {
  const refs = [inputRef, outputRef]

  return (
    <div className='grid grid-cols-2 gap-[18px]'>
      {PANELS.map(({ label }, i) => (
        <div key={i} className='bg-card border border-border rounded-2xl overflow-hidden'>
          <div className='px-4 py-[10px] text-[0.63rem] font-bold text-dim uppercase tracking-[0.1em] border-b border-border-dark'>
            {label}
          </div>
          <div className='bg-card-dark min-h-[200px] flex items-center justify-center p-1'>
            <canvas
              ref={refs[i]}
              className='max-w-full rounded-[4px]'
              style={{ maxHeight: 420 }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}
