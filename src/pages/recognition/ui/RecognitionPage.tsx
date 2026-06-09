import { RecognitionPanel } from '@widgets/recognition-panel'

export function RecognitionPage() {
  return (
    <div className='min-h-screen bg-page text-slate-300 font-mono'>
      <header
        className='border-b border-border px-7 py-3.5 flex items-center gap-3.5'
        style={{ background: 'linear-gradient(90deg,#0a1628,#0d1f35)' }}
      >
        <div
          className='w-11 h-11 rounded-xl flex items-center justify-center text-[22px] shrink-0'
          style={{ background: 'linear-gradient(135deg,#1d4ed8,#0891b2)' }}
        >
          🔷
        </div>
        <div className='flex-1'>
          <div className='text-[1.05rem] font-extrabold text-slate-100'>
            Система распознавания примитивных образов
          </div>
          <div className='text-[0.64rem] text-dim mt-0.5'>
            <span className='text-blue-700'>Pipeline</span> ·{' '}
            <span className='text-cyan-600'>ConvexHull + EdgeCV</span> ·{' '}
            <span className='text-emerald-600'>
              D-Peucker + Rule Classifier
            </span>
          </div>
        </div>
        <div className='text-[0.6rem] text-cyan-50 text-right leading-[1.8]'>
          <div>КНУ им. Жусупа Баласагына</div>
          <div className='text-blue-500'>Усайыров И.Н. · ПИ-дот-23</div>
        </div>
      </header>

      <RecognitionPanel />
    </div>
  )
}
