// src/components/TabViewer.tsx

import { useEffect, useMemo, useRef } from 'react'
import { TECHNIQUE_LABEL, type ResolvedExercise } from '../utils/exercises'
import { getTuningDef } from '../utils/music'
import { buildTabColumns } from '../utils/tab'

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
  const tuningDef = useMemo(
    () => getTuningDef(exercise.tuning),
    [exercise.tuning],
  )
  const columns = useMemo(() => buildTabColumns(exercise), [exercise])
  const activeColRef = useRef<HTMLButtonElement | null>(null)

  const safeIdx = Math.max(
    0,
    Math.min(Math.max(0, exercise.steps.length - 1), activeStepIndex),
  )

  useEffect(() => {
    activeColRef.current?.scrollIntoView({
      behavior: isPlaying ? 'smooth' : 'auto',
      block: 'nearest',
      inline: 'nearest',
    })
  }, [safeIdx, isPlaying])

  const isDropD = exercise.tuning === 'drop_d'
  const hasAnyPm = columns.some((c) => c.palmMuted)

  return (
    <div
      className="relative flex rounded-lg border border-white/10 bg-[#060b12]/90 overflow-hidden select-none"
      role="region"
      aria-label="Interactive Guitar TAB"
    >
      {/* Sticky left tuning string labels */}
      <div className="shrink-0 w-7 border-r border-white/15 bg-[#09111d] flex flex-col justify-between py-1">
        {hasAnyPm ? <div className="h-[13px]" /> : null}
        {tuningDef.displayLabelsHighToLow.map((label, sIdx) => {
          const isDropped = isDropD && sIdx === 5
          return (
            <div
              key={`${label}-${sIdx}`}
              className={`h-[16px] flex items-center justify-center font-mono text-[10px] font-bold leading-none ${
                isDropped
                  ? 'text-[color:var(--accent-character-glow)]'
                  : 'text-white/50'
              }`}
            >
              {label}
            </div>
          )
        })}
      </div>

      {/* Horizontally scrollable interactive 6-string TAB staff */}
      <div className="flex-1 min-w-0 overflow-x-auto">
        <div className="inline-flex items-stretch min-w-full py-1 px-1.5">
          {columns.map((col, idx) => {
            const isCurrent = idx === safeIdx
            const step = col.step
            const strLabel = tuningDef.displayLabelsHighToLow[step.stringIdx]

            return (
              <div
                key={`${step.index}-${step.stringIdx}-${step.fret}`}
                className="inline-flex items-stretch shrink-0"
              >
                {/* Measure barline every 4 beats */}
                {col.isBarStart ? (
                  <div
                    className="w-px mx-1 my-0.5 bg-white/22 shrink-0 self-stretch"
                    aria-hidden="true"
                  />
                ) : null}

                <button
                  ref={isCurrent ? activeColRef : null}
                  type="button"
                  onClick={() => onSelectStep(idx)}
                  title={`Step ${idx + 1}: ${step.note} (${step.interval}) · ${strLabel} string fret ${step.fret} · ${TECHNIQUE_LABEL[step.technique]}`}
                  className={`group relative flex flex-col items-stretch min-w-[34px] px-0.5 rounded-md transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[color:var(--accent-root)]/18 ring-1 ring-[color:var(--accent-root-glow)]/60'
                      : 'hover:bg-white/[0.06]'
                  }`}
                >
                  {/* Optional Palm-Mute header row */}
                  {hasAnyPm ? (
                    <div className="h-[13px] flex items-center justify-center text-[9px] font-mono font-bold leading-none">
                      {col.palmMuted ? (
                        <span className="text-[color:var(--accent-character-glow)]/90">
                          PM
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  {/* 6 string lines */}
                  {tuningDef.displayLabelsHighToLow.map((_lbl, sIdx) => {
                    const isNoteOnThisString = step.stringIdx === sIdx
                    const isDroppedString = isDropD && sIdx === 5

                    return (
                      <div
                        key={sIdx}
                        className="relative h-[16px] flex items-center justify-center"
                      >
                        {/* Horizontal TAB string wire */}
                        <div
                          className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px"
                          style={{
                            backgroundColor: isDroppedString
                              ? 'rgba(242, 165, 65, 0.34)'
                              : 'rgba(154, 184, 204, 0.22)',
                          }}
                        />

                        {isNoteOnThisString ? (
                          <span
                            className={`relative z-10 px-1 rounded text-[11px] font-mono font-bold leading-tight ${
                              isCurrent
                                ? step.isCharacteristic
                                  ? 'bg-[color:var(--accent-character-glow)] text-[#071019] shadow-[0_0_10px_rgba(242,165,65,0.65)]'
                                  : 'bg-[color:var(--accent-root-glow)] text-[#041418] shadow-[0_0_10px_rgba(40,211,217,0.65)]'
                                : step.isCharacteristic
                                  ? 'bg-[#09111d] text-[color:var(--accent-character-glow)]'
                                  : step.isRoot
                                    ? 'bg-[#09111d] text-[#7ef0f4]'
                                    : 'bg-[#09111d] text-white/90 group-hover:text-white'
                            }`}
                          >
                            {col.token}
                          </span>
                        ) : null}
                      </div>
                    )
                  })}
                </button>
              </div>
            )
          })}

          {/* Ending double barline */}
          <div
            className="ml-1.5 flex items-stretch gap-0.5 py-0.5 shrink-0"
            aria-hidden="true"
          >
            <div className="w-px bg-white/20" />
            <div className="w-[2px] bg-white/35" />
          </div>
        </div>
      </div>
    </div>
  )
}
