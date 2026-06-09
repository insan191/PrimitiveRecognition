import { PrimitivesTable } from '@entities/primitive'
import {
  CanvasViewer,
  ControlPanel,
  PipelinePanel,
  useRecognition,
} from '@features/recognize-primitives'

export function RecognitionPanel() {
  const {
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
  } = useRecognition()

  return (
    <div className='max-w-[1280px] mx-auto px-5 py-[22px] flex flex-col gap-[18px]'>
      <div
        className='grid gap-[18px]'
        style={{ gridTemplateColumns: '290px 1fr' }}
      >
        <ControlPanel
          result={result}
          isRunning={isRunning}
          isDragging={isDragging}
          fileInputRef={fileInputRef}
          onRunDemo={runDemo}
          onLoadFile={loadFile}
          onDragOver={() => setIsDragging(true)}
          onDragLeave={() => setIsDragging(false)}
        />
        <PipelinePanel stepStates={stepStates} logs={logs} />
      </div>

      <CanvasViewer inputRef={inputRef} outputRef={outputRef} />

      <PrimitivesTable primitives={result?.primitives ?? []} />

      <div className='text-center text-[0.58rem] text-blue-50 mt-2 mb-2'>
        Архитектура программной системы для анализа и распознавания примитивных
        образов · Усайыров И.Н. · ПИ-дот-23 · 2026
      </div>

      <canvas ref={hiddenRef} className='hidden' />
    </div>
  )
}
