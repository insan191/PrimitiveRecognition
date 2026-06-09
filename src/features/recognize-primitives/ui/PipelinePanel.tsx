import type { LogEntry, PipelineStepState } from '../model/use-recognition'

const STEPS = [
  { icon: '📥', name: 'INPUT', desc: 'Загрузка' },
  { icon: '🔲', name: 'PREPROC', desc: 'Gray·Blur' },
  { icon: '⚫', name: 'BINARY', desc: 'Otsu·Dil' },
  { icon: '🔍', name: 'FILL', desc: 'FloodFill' },
  { icon: '📐', name: 'HULL', desc: 'Hull·EdgeCV' },
  { icon: '📊', name: 'RESULT', desc: 'Classify' },
]

interface StepProps {
  icon: string
  name: string
  desc: string
  state: 'idle' | 'active' | 'done'
}

function Step({ icon, name, desc, state }: StepProps) {
  const bg = state === 'active' ? '#1a3a5c' : state === 'done' ? '#0d2b1e' : '#0f1923'
  const bd = state === 'active' ? '#3b82f6' : state === 'done' ? '#22c55e' : '#1e2d3d'
  const gl =
    state === 'active'
      ? '0 0 14px rgba(59,130,246,0.4)'
      : state === 'done'
        ? '0 0 8px rgba(34,197,94,0.2)'
        : 'none'
  const nameColor =
    state === 'done' ? '#22c55e' : state === 'active' ? '#93c5fd' : '#4a6278'

  return (
    <div
      className='flex-1 rounded-xl py-[10px] px-[6px] text-center transition-all duration-400'
      style={{ background: bg, border: `1px solid ${bd}`, boxShadow: gl }}
    >
      <div className='text-[20px] mb-1'>{icon}</div>
      <div className='text-[0.65rem] font-bold font-mono' style={{ color: nameColor }}>
        {name}
      </div>
      <div className='text-[0.55rem] text-muted mt-0.5 leading-[1.3]'>{desc}</div>
    </div>
  )
}

interface PipelinePanelProps {
  stepStates: PipelineStepState[]
  logs: LogEntry[]
}

export function PipelinePanel({ stepStates, logs }: PipelinePanelProps) {
  return (
    <div className='bg-card border border-border rounded-2xl p-[18px] flex flex-col gap-3'>
      <div className='text-[0.63rem] font-bold text-dim uppercase tracking-[0.1em]'>
        ⚙️ Конвейер обработки
      </div>

      <div className='flex gap-1 items-stretch'>
        {STEPS.map((s, i) => (
          <div key={i} className='flex items-center flex-1'>
            <Step
              {...s}
              state={stepStates[i] === 2 ? 'done' : stepStates[i] === 1 ? 'active' : 'idle'}
            />
            {i < 5 && <div className='text-[#1e2d3d] text-[13px] px-0.5 shrink-0'>→</div>}
          </div>
        ))}
      </div>

      <div
        className='bg-card-dark border border-border-dark rounded-lg px-3 py-[10px] font-mono text-[0.67rem] overflow-y-auto'
        style={{ maxHeight: 130, minHeight: 70 }}
      >
        {logs.map((l, i) => (
          <div
            key={i}
            className='mb-px'
            style={{
              color:
                l.t === 'ok'
                  ? '#22c55e'
                  : l.t === 'warn'
                    ? '#ef4444'
                    : l.t === 'muted'
                      ? '#1e3a5f'
                      : '#3b82f6',
            }}
          >
            {l.m}
          </div>
        ))}
      </div>
    </div>
  )
}
