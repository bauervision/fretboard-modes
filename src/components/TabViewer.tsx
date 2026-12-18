// src/components/TabViewer.tsx

import { useEffect, useMemo, useRef, useState } from 'react'
import type { ResolvedExercise } from '../utils/exercises'
import {
  layoutExerciseMeasures,
  packMeasuresIntoRows,
} from '../utils/tabLayout'
import { EngravedTabRow } from './EngravedTabRow'

export type TabViewerProps = {
  exercise: ResolvedExercise
  activeStepIndex: number
  isPlaying: boolean
  multiRow?: boolean
  onSelectStep: (idx: number) => void
}

export function TabViewer({
  exercise,
  activeStepIndex,
  isPlaying,
  multiRow = false,
  onSelectStep,
}: TabViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const activeRowRef = useRef<HTMLDivElement | null>(null)
  const [containerWidth, setContainerWidth] = useState<number>(0)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const update = () => {
      // Subtract horizontal padding so SVG fits cleanly with zero horizontal scrollbar
      const pad = multiRow ? 24 : 16
      setContainerWidth(Math.max(0, Math.floor(el.clientWidth - pad)))
    }
    update()

    window.addEventListener('resize', update)
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null
    ro?.observe(el)
    return () => {
      window.removeEventListener('resize', update)
      ro?.disconnect()
    }
  }, [multiRow])

  const measures = useMemo(() => layoutExerciseMeasures(exercise), [exercise])
  const rows = useMemo(() => {
    if (!multiRow) return []
    const rowWidth = containerWidth > 320 ? containerWidth : 880
    return packMeasuresIntoRows(measures, rowWidth, 62)
  }, [multiRow, measures, containerWidth])

  const activeRowIndex = useMemo(() => {
    if (!multiRow) return -1
    return rows.findIndex((row) =>
      row.some((m) => m.nodes.some((n) => n.step.index === activeStepIndex)),
    )
  }, [multiRow, rows, activeStepIndex])

  useEffect(() => {
    if (!multiRow || activeRowIndex < 0) return
    activeRowRef.current?.scrollIntoView({
      behavior: isPlaying ? 'smooth' : 'auto',
      block: 'nearest',
    })
  }, [multiRow, activeRowIndex, isPlaying])

  if (multiRow) {
    return (
      <div
        ref={containerRef}
        className="flex-1 min-h-0 rounded-xl border border-white/10 bg-[#070d16] overflow-y-auto overflow-x-hidden px-3 py-2.5 space-y-2.5"
        role="region"
        aria-label="Interactive Multi-Row Guitar TAB"
      >
        {rows.map((rowMeasures, rowIdx) => (
          <div
            key={`desktop-row-${rowMeasures[0]?.measureNumber ?? rowIdx}`}
            ref={rowIdx === activeRowIndex ? activeRowRef : null}
            className="w-full"
          >
            <EngravedTabRow
              measures={rowMeasures}
              tuning={exercise.tuning}
              activeStepIndex={activeStepIndex}
              isPlaying={isPlaying}
              isFinalRow={rowIdx === rows.length - 1}
              variant="sheet"
              fitToWidth={containerWidth > 320 ? containerWidth : undefined}
              onSelectStep={onSelectStep}
            />
          </div>
        ))}
      </div>
    )
  }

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
