// src/components/TabViewer.tsx

import { useMemo } from 'react'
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
  const measures = useMemo(() => layoutExerciseMeasures(exercise), [exercise])

  return (
    <div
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
        onSelectStep={onSelectStep}
      />
    </div>
  )
}
