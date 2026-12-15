// src/components/TabViewer.tsx

import { useEffect, useMemo, useRef, useState } from 'react'
import type { ResolvedExercise } from '../utils/exercises'
import { layoutExerciseMeasures } from '../utils/tabLayout'
import { EngravedTabRow } from './EngravedTabRow'

export type TabViewerProps = {
  exercise: ResolvedExercise
  activeStepIndex: number
  isPlaying: boolean
  onSelectStep: (idx: number) => void
}

export function TabViewer({
  exercise,
  activeStepIndex,
  isPlaying,
  onSelectStep,
}: TabViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [containerWidth, setContainerWidth] = useState<number>(0)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const update = () => {
      // Subtract horizontal padding (16px) so SVG fits cleanly with zero horizontal scrollbar
      setContainerWidth(Math.max(0, Math.floor(el.clientWidth - 16)))
    }
    update()

    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const measures = useMemo(() => layoutExerciseMeasures(exercise), [exercise])

  return (
    <div
      ref={containerRef}
      className="relative rounded-xl border border-white/10 bg-[#070d16] overflow-x-auto px-2 py-1"
      role="region"
      aria-label="Interactive Guitar TAB"
    >
      <EngravedTabRow
        measures={measures}
        tuning={exercise.tuning}
        activeStepIndex={activeStepIndex}
        isPlaying={isPlaying}
        isFinalRow
        variant="docked"
        fitToWidth={containerWidth > 0 ? containerWidth : undefined}
        onSelectStep={onSelectStep}
      />
    </div>
  )
}
