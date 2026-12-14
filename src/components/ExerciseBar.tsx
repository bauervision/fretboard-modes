// src/components/ExerciseBar.tsx

import {
  TECHNIQUE_BADGE,
  TECHNIQUE_LABEL,
  type ResolvedExercise,
} from '../utils/exercises'
import { GENRE_PRESETS, type GenreId } from '../utils/genres'
import { getTuningDef } from '../utils/music'

export type ExerciseBarProps = {
  exercise: ResolvedExercise
  activeStepIndex: number
  onSelectStep: (idx: number) => void
  onPrevStep: () => void
  onNextStep: () => void
  onOpenLibrary: () => void
  onCloseExercise: () => void
  clsBtn: string
}

const GENRE_NAME_BY_ID: Readonly<Record<GenreId, string>> = Object.fromEntries(
  GENRE_PRESETS.map((g) => [g.id, g.name]),
) as Record<GenreId, string>

export function ExerciseBar({
  exercise,
  activeStepIndex,
  onSelectStep,
  onPrevStep,
  onNextStep,
  onOpenLibrary,
  onCloseExercise,
  clsBtn,
}: ExerciseBarProps) {
  const totalSteps = exercise.steps.length
  const safeIdx = Math.max(0, Math.min(totalSteps - 1, activeStepIndex))
  const current = exercise.steps[safeIdx]
  const tuningDef = getTuningDef(exercise.tuning)
  const currentStringLabel = current
    ? tuningDef.displayLabelsHighToLow[current.stringIdx]
    : ''

  return (
    <div className="shrink-0 mt-1.5 px-3 py-1.5 rounded-xl fm-glass-panel flex flex-col gap-1.5">
      {/* Row 1: Title, current step cue, step controls, browse/clear */}
      <div className="flex items-center justify-between gap-2 flex-nowrap">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)] shrink-0">
            {exercise.genre ? GENRE_NAME_BY_ID[exercise.genre] : 'Mode Drill'}
          </span>
          <span className="text-sm font-bold text-white truncate">
            {exercise.title}
          </span>
          <span className="hidden xl:inline text-xs text-white/55 truncate max-w-[420px]">
            — {exercise.whyItSounds}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {current ? (
            <div className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#070d16]/85 px-2.5 py-1 text-xs font-mono">
              <span className="text-[#7ef0f4] font-bold">
                {current.note} ({current.interval})
              </span>
              <span className="text-white/40">·</span>
              <span className="text-white/75">
                {currentStringLabel} str fret {current.fret}
              </span>
              {current.technique !== 'pick' ? (
                <>
                  <span className="text-white/40">·</span>
                  <span className="text-[color:var(--accent-character-glow)] font-semibold">
                    {TECHNIQUE_LABEL[current.technique]}
                  </span>
                </>
              ) : null}
            </div>
          ) : null}

          <div className="inline-flex items-center rounded-lg border border-white/12 bg-[#070d16] p-0.5">
            <button
              type="button"
              onClick={onPrevStep}
              aria-label="Previous note"
              title="Previous note"
              className="px-2 py-1 text-xs font-bold text-white/80 hover:text-white hover:bg-white/10 rounded-md cursor-pointer transition-colors"
            >
              ‹
            </button>
            <span className="px-2 text-xs font-mono font-semibold text-white/90 min-w-[74px] text-center select-none">
              {safeIdx + 1} / {totalSteps}
            </span>
            <button
              type="button"
              onClick={onNextStep}
              aria-label="Next note"
              title="Next note"
              className="px-2 py-1 text-xs font-bold text-white/80 hover:text-white hover:bg-white/10 rounded-md cursor-pointer transition-colors"
            >
              ›
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenLibrary}
            className={`${clsBtn} text-xs py-1 px-2.5 cursor-pointer`}
          >
            Browse
          </button>

          <button
            type="button"
            onClick={onCloseExercise}
            aria-label="Close exercise"
            title="Exit run and return to free fretboard"
            className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] hover:bg-white/15 text-white/70 hover:text-white text-sm cursor-pointer transition-colors"
          >
            ×
          </button>
        </div>
      </div>

      {/* Row 2: Clickable step sequence ribbon */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
        {exercise.steps.map((step, idx) => {
          const isCurrent = idx === safeIdx
          const tech = TECHNIQUE_BADGE[step.technique]
          const strLbl = tuningDef.displayLabelsHighToLow[step.stringIdx]

          return (
            <button
              key={`${step.index}-${step.stringIdx}-${step.fret}`}
              type="button"
              onClick={() => onSelectStep(idx)}
              title={`Step ${idx + 1}: ${step.note} (${step.interval}) · ${strLbl} fret ${step.fret} · ${TECHNIQUE_LABEL[step.technique]}`}
              className={`shrink-0 inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-mono transition-all cursor-pointer ${
                isCurrent
                  ? 'border-[#3ce2e8] bg-[#1fa4a9]/30 text-white shadow-[0_0_12px_rgba(40,211,217,0.35)]'
                  : step.isCharacteristic
                    ? 'border-[color:var(--accent-character)]/35 bg-[color:var(--accent-character)]/10 text-[#fccb78] hover:border-[color:var(--accent-character)]/65'
                    : step.isRoot
                      ? 'border-[color:var(--accent-root)]/35 bg-[color:var(--accent-root)]/10 text-[#7ef0f4] hover:border-[color:var(--accent-root)]/65'
                      : 'border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <span className="opacity-55 text-[10px]">
                {strLbl}
                {step.fret}
              </span>
              <span className="font-semibold">{step.note}</span>
              {tech ? (
                <span className="text-[10px] font-bold text-[color:var(--accent-character-glow)]">
                  {tech}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}
