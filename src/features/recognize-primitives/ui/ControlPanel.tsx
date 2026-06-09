import type { RefObject } from 'react'
import type { PipelineResult } from '@entities/primitive'

interface StatProps {
  value: string | number
  label: string
  accent: string
}

function Stat({ value, label, accent }: StatProps) {
  return (
    <div
      className='bg-surface border border-border rounded-xl p-3 text-center'
      style={{ borderTop: `2px solid ${accent}` }}
    >
      <div className='text-[1.8rem] font-extrabold font-mono leading-none' style={{ color: accent }}>
        {value}
      </div>
      <div className='text-[0.6rem] text-muted mt-1 uppercase tracking-[0.08em]'>{label}</div>
    </div>
  )
}

interface ControlPanelProps {
  result: PipelineResult | null
  isRunning: boolean
  isDragging: boolean
  fileInputRef: RefObject<HTMLInputElement | null>
  onRunDemo: () => void
  onLoadFile: (file: File | null | undefined) => void
  onDragOver: () => void
  onDragLeave: () => void
}

export function ControlPanel({
  result,
  isRunning,
  isDragging,
  fileInputRef,
  onRunDemo,
  onLoadFile,
  onDragOver,
  onDragLeave,
}: ControlPanelProps) {
  const avg =
    result?.primitives.length
      ? Math.round(
          (result.primitives.reduce((s, p) => s + p.confidence, 0) / result.primitives.length) *
            100,
        )
      : 0

  return (
    <div className='bg-card border border-border rounded-2xl p-[18px]'>
      <div className='text-[0.63rem] font-bold text-dim uppercase tracking-[0.1em] mb-[14px]'>
        ▸ Входные данные
      </div>

      <div
        className='rounded-xl p-5 text-center cursor-pointer transition-all duration-200 mb-[10px]'
        style={{
          border: `2px dashed ${isDragging ? '#3b82f6' : '#1e2d3d'}`,
          background: isDragging ? '#0f1e35' : 'transparent',
        }}
        onDragOver={(e) => { e.preventDefault(); onDragOver() }}
        onDragLeave={onDragLeave}
        onDrop={(e) => { e.preventDefault(); onDragLeave(); onLoadFile(e.dataTransfer.files[0]) }}
        onClick={() => fileInputRef.current?.click()}
      >
        <div className='text-[28px] mb-2'>🖼️</div>
        <div className='text-[0.73rem] text-muted'>Перетащите изображение</div>
        <div className='text-[0.6rem] text-[#1e2d3d] mt-1'>PNG / JPG / BMP</div>
      </div>

      <input
        ref={fileInputRef}
        type='file'
        accept='image/*'
        className='hidden'
        onChange={(e) => onLoadFile(e.target.files?.[0])}
      />

      <button
        onClick={onRunDemo}
        disabled={isRunning}
        className='w-full py-[10px] rounded-lg text-white text-[0.8rem] font-bold font-mono tracking-[0.05em] transition-opacity cursor-pointer border-none'
        style={{
          background: isRunning ? '#0f1923' : 'linear-gradient(135deg,#1d4ed8,#0891b2)',
          opacity: isRunning ? 0.5 : 1,
          cursor: isRunning ? 'not-allowed' : 'pointer',
        }}
      >
        {isRunning ? '⏳ Обработка...' : '▶ ДЕМО-ИЗОБРАЖЕНИЕ'}
      </button>

      {result && (
        <div className='mt-[14px] grid grid-cols-2 gap-2'>
          <Stat value={result.primitives.length} label='Объектов' accent='#3b82f6' />
          <Stat value={`${result.totalMs.toFixed(0)}мс`} label='Время' accent='#0891b2' />
          <Stat value={`${avg}%`} label='Уверен.' accent='#22c55e' />
          <Stat value={result.stages.length} label='Шагов' accent='#f59e0b' />
        </div>
      )}
    </div>
  )
}
