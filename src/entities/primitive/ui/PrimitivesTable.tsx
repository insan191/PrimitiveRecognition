import type { Primitive } from '../model/primitive.types'
import { PrimitiveRow } from './PrimitiveRow'

const COLUMNS = ['#', 'Тип', 'Уверен.', 'Вершины', 'Площадь', 'Округлость', 'EdgeCV', 'Размер']

interface PrimitivesTableProps {
  primitives: Primitive[]
}

export function PrimitivesTable({ primitives }: PrimitivesTableProps) {
  return (
    <div className='bg-card border border-border rounded-2xl overflow-hidden'>
      <div className='px-[18px] py-3 text-[0.63rem] font-bold text-dim uppercase tracking-[0.1em] border-b border-border-dark'>
        📋 Распознанные объекты
      </div>

      {primitives.length === 0 ? (
        <div className='py-9 text-center text-[#1e3a5f] text-[0.78rem]'>
          Запустите демо или загрузите изображение
        </div>
      ) : (
        <div className='overflow-x-auto'>
          <table className='w-full border-collapse'>
            <thead>
              <tr className='bg-card-dark'>
                {COLUMNS.map((h) => (
                  <th
                    key={h}
                    className='px-[10px] py-2 text-left text-[0.61rem] font-bold text-dim uppercase tracking-[0.08em] border-b border-border-dark'
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {primitives.map((p, i) => (
                <PrimitiveRow key={i} p={p} idx={i} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
