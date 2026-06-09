import { PRIMITIVE_COLORS, PRIMITIVE_ICONS } from '../model/primitive.constants'
import type { Primitive } from '../model/primitive.types'

interface PrimitiveRowProps {
  p: Primitive
  idx: number
}

export function PrimitiveRow({ p, idx }: PrimitiveRowProps) {
  const color = PRIMITIVE_COLORS[p.type]
  const icon = PRIMITIVE_ICONS[p.type]
  const pct = Math.round(p.confidence * 100)
  const cc = pct >= 80 ? '#22c55e' : pct >= 60 ? '#f59e0b' : '#ef4444'

  return (
    <tr className='border-b border-border-dark'>
      <td className='px-[10px] py-2 text-muted text-[0.72rem]'>{idx + 1}</td>
      <td className='px-[10px] py-2'>
        <span className='inline-flex items-center gap-[6px]'>
          <span
            className='w-[26px] h-[26px] rounded-[6px] inline-flex items-center justify-center text-[14px] shrink-0'
            style={{ background: color + '22', border: `1px solid ${color}55`, color }}
          >
            {icon}
          </span>
          <span className='text-[0.78rem] text-slate-300 font-semibold'>{p.label}</span>
        </span>
      </td>
      <td className='px-[10px] py-2'>
        <span
          className='rounded-full px-2 py-0.5 text-[0.67rem] font-bold'
          style={{ background: cc + '22', color: cc, border: `1px solid ${cc}44` }}
        >
          {pct}%
        </span>
      </td>
      <td className='px-[10px] py-2 text-[0.72rem] text-muted font-mono'>{p.geom.vertices}</td>
      <td className='px-[10px] py-2 text-[0.72rem] text-muted font-mono'>
        {Math.round(p.geom.hullArea || 0)}
      </td>
      <td className='px-[10px] py-2 text-[0.72rem] text-muted font-mono'>
        {p.geom.circularity.toFixed(2)}
      </td>
      <td className='px-[10px] py-2 text-[0.72rem] text-muted font-mono'>
        {p.geom.edgeCV.toFixed(2)}
      </td>
      <td className='px-[10px] py-2 text-[0.72rem] text-muted font-mono'>
        {p.geom.bbox.w}×{p.geom.bbox.h}
      </td>
    </tr>
  )
}
