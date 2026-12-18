// src/components/Fretboard.tsx

import { useMemo } from 'react'
import { TECHNIQUE_BADGE, type ResolvedExercise } from '../utils/exercises'
import { getScaleData, getTuningDef, type TuningId } from '../utils/music'
import { computePatternPositions, type PositionSpan } from '../utils/patterns'
import type { LabelType } from '../utils/storage'

export interface FretboardProps {
  root: string
  scale: string
  tuning?: TuningId
  frets?: number
  labelType: LabelType
  theme: 'dark' | 'light'
  patternEnabled: boolean
  patternOffset: number
  patternSpan?: PositionSpan
  showCharacteristic?: boolean
  activeExercise?: ResolvedExercise | null
  activeStepIndex?: number
  onSelectExerciseStep?: (stepIdx: number) => void
  onPlayFretNote?: (midi: number) => void
  hideLegend?: boolean
  height?: number | string
}

const SINGLE_INLAY_FRETS = new Set([3, 5, 7, 9, 15, 17, 19, 21])
const DOUBLE_INLAY_FRETS = new Set([12, 24])
const MARKER_FRETS = new Set([3, 5, 7, 9, 12, 15, 17, 19, 21, 24])

function getDotSizeClass(frets: number, isInPattern: boolean): string {
  if (frets > 20) {
    return isInPattern
      ? 'h-[min(26px,84%)] lg:h-[min(29px,84%)] aspect-square text-[10px] lg:text-[11px]'
      : 'h-[min(22px,74%)] lg:h-[min(24px,74%)] aspect-square text-[9px] lg:text-[10px]'
  }
  if (frets > 15) {
    return isInPattern
      ? 'h-[min(31px,86%)] lg:h-[min(33px,86%)] aspect-square text-[10px] sm:text-[11px] lg:text-xs'
      : 'h-[min(25px,76%)] lg:h-[min(27px,76%)] aspect-square text-[9px] sm:text-[10px] lg:text-[11px]'
  }
  return isInPattern
    ? 'h-[min(36px,88%)] aspect-square text-xs'
    : 'h-[min(28px,78%)] aspect-square text-[10px]'
}

export default function Fretboard({
  root,
  scale,
  tuning = 'standard',
  frets = 20,
  labelType,
  theme,
  patternEnabled,
  patternOffset,
  patternSpan = '1',
  showCharacteristic = true,
  activeExercise = null,
  activeStepIndex = 0,
  onSelectExerciseStep,
  onPlayFretNote,
  hideLegend = false,
  height = '100%',
}: FretboardProps) {
  const scaleData = useMemo(() => getScaleData(root, scale), [root, scale])
  const tuningDef = useMemo(() => getTuningDef(tuning), [tuning])
  const displayOpenMidis = useMemo(
    () => tuningDef.midiLowToHigh.slice().reverse(),
    [tuningDef],
  )

  const exerciseMeta = useMemo(() => {
    if (!activeExercise) return null
    const map = new Map<string, number[]>()
    const noteByKey = new Map<
      string,
      {
        note: string
        interval: string
        isRoot: boolean
        isCharacteristic: boolean
      }
    >()
    const playedFrets = new Set<number>()
    const playedStrings = new Set<number>()

    const registerCell = (
      sIdx: number,
      fret: number,
      stepIdx: number,
      meta: {
        note: string
        interval: string
        isRoot: boolean
        isCharacteristic: boolean
      },
    ) => {
      const k = `${sIdx}-${fret}`
      const existing = map.get(k)
      if (existing) existing.push(stepIdx)
      else map.set(k, [stepIdx])
      if (!noteByKey.has(k)) noteByKey.set(k, meta)
      playedFrets.add(fret)
      playedStrings.add(sIdx)
    }

    activeExercise.steps.forEach((step, idx) => {
      registerCell(step.stringIdx, step.fret, idx, {
        note: step.note,
        interval: step.interval,
        isRoot: step.isRoot,
        isCharacteristic: step.isCharacteristic,
      })
      if (step.extraNotes) {
        for (const extra of step.extraNotes) {
          registerCell(extra.stringIdx, extra.fret, idx, {
            note: extra.note,
            interval: extra.interval,
            isRoot: extra.isRoot,
            isCharacteristic: extra.isCharacteristic,
          })
        }
      }
    })
    return { map, noteByKey, playedFrets, playedStrings }
  }, [activeExercise])

  const exerciseLookup = exerciseMeta?.map ?? null
  const isExerciseMode = activeExercise !== null

  const activeStep = activeExercise
    ? (activeExercise.steps[
        Math.max(0, Math.min(activeExercise.steps.length - 1, activeStepIndex))
      ] ?? null)
    : null

  const activeStepFingerMap = useMemo(() => {
    const fm = new Map<string, string>()
    if (!activeStep) return fm
    fm.set(
      `${activeStep.stringIdx}-${activeStep.fret}`,
      activeStep.finger ?? TECHNIQUE_BADGE[activeStep.technique],
    )
    if (activeStep.extraNotes) {
      for (const extra of activeStep.extraNotes) {
        fm.set(`${extra.stringIdx}-${extra.fret}`, extra.finger ?? '')
      }
    }
    return fm
  }, [activeStep])

  const pattern = useMemo(() => {
    if (!patternEnabled) return null
    return computePatternPositions({
      root,
      scale,
      frets,
      offset: patternOffset,
      tuning,
      span: patternSpan,
    })
  }, [patternEnabled, root, scale, frets, patternOffset, tuning, patternSpan])

  const dark = theme === 'dark'
  const colCount = frets + 1
  const hasCharacteristic =
    showCharacteristic && scaleData.characteristicIntervals.length > 0
  const isDropD = tuning === 'drop_d'

  return (
    <div
      className="w-full h-full flex flex-col min-h-0"
      style={{ height: typeof height === 'number' ? `${height}px` : height }}
    >
      {/* Main fretboard surface */}
      <div data-tour="fretboard" className="flex-1 min-h-0 flex items-stretch">
        {/* Left string-name gutter (separate from open-string scale notes) */}
        <div
          className="w-8 shrink-0 grid pr-2 select-none"
          style={{ gridTemplateRows: 'repeat(6, minmax(0, 1fr))' }}
          aria-hidden="true"
        >
          {tuningDef.displayLabelsHighToLow.map((stringLabel, idx) => {
            const isDroppedString = isDropD && idx === 5
            const isUnusedString =
              isExerciseMode && !exerciseMeta?.playedStrings.has(idx)
            const stringOrderNames = [
              '1st string (thinnest, top of diagram)',
              '2nd string',
              '3rd string',
              '4th string',
              '5th string',
              isDropD
                ? '6th string (thickest, tuned down to Drop D)'
                : '6th string (thickest, bottom of diagram)',
            ]
            return (
              <div
                key={`${stringLabel}-${idx}`}
                className="flex items-center justify-end"
                title={`${stringLabel} — ${stringOrderNames[idx]}`}
              >
                <span
                  className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded-md transition-opacity duration-150 ${
                    isUnusedString
                      ? 'text-white/20 opacity-45'
                      : isDroppedString
                        ? 'text-[color:var(--accent-character-glow)] bg-[color:var(--accent-character)]/15 border border-[color:var(--accent-character)]/35'
                        : 'text-white/55'
                  }`}
                >
                  {stringLabel}
                </span>
              </div>
            )
          })}
        </div>

        {/* Neck area: strings + frets + inlays + note dots */}
        <div className="relative flex-1 min-w-0 h-full">
          {/* Sleek obsidian/ebony fingerboard backing for fretted region (columns 1..frets) */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 right-0 rounded-r-xl fm-neck-surface"
            style={{
              left: `${(1 / colCount) * 100}%`,
            }}
          />

          {/* Exercise spotlight veil: darken unplayed fret columns & unused string rows */}
          {isExerciseMode && exerciseMeta ? (
            <>
              <div
                className="pointer-events-none absolute inset-0 grid rounded-r-xl overflow-hidden"
                style={{
                  gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
                }}
                aria-hidden="true"
              >
                {Array.from({ length: colCount }, (_, fret) => {
                  const isPlayedFret = exerciseMeta.playedFrets.has(fret)
                  return (
                    <div
                      key={`dim-col-${fret}`}
                      style={{
                        backgroundColor: isPlayedFret
                          ? 'transparent'
                          : fret === 0
                            ? 'rgba(3, 6, 12, 0.35)'
                            : 'rgba(2, 5, 11, 0.54)',
                      }}
                    />
                  )
                })}
              </div>

              <div
                className="pointer-events-none absolute inset-0 grid rounded-r-xl overflow-hidden"
                style={{ gridTemplateRows: 'repeat(6, minmax(0, 1fr))' }}
                aria-hidden="true"
              >
                {Array.from({ length: 6 }, (_, sIdx) => {
                  const isPlayedStr = exerciseMeta.playedStrings.has(sIdx)
                  return (
                    <div
                      key={`dim-row-${sIdx}`}
                      style={{
                        backgroundColor: isPlayedStr
                          ? 'transparent'
                          : 'rgba(2, 5, 11, 0.46)',
                      }}
                    />
                  )
                })}
              </div>
            </>
          ) : null}

          {/* Fretboard pearl inlays (single at 3,5,7,9,15,17,19,21; double at 12,24) */}
          <div className="pointer-events-none absolute inset-0">
            {Array.from({ length: colCount }, (_, fret) => {
              if (fret === 0) return null
              const isSingle = SINGLE_INLAY_FRETS.has(fret)
              const isDouble = DOUBLE_INLAY_FRETS.has(fret)
              if (!isSingle && !isDouble) return null

              const centerPct = ((fret + 0.5) / colCount) * 100
              const inlayStyle: React.CSSProperties = {
                background:
                  'radial-gradient(circle at 35% 35%, rgba(235, 245, 250, 0.28), rgba(148, 178, 198, 0.12))',
                boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.15)',
              }

              if (isSingle) {
                return (
                  <div
                    key={`inlay-${fret}`}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full"
                    style={{ ...inlayStyle, left: `${centerPct}%` }}
                  />
                )
              }

              return (
                <div
                  key={`inlay-${fret}`}
                  className="absolute inset-y-0 -translate-x-1/2"
                  style={{ left: `${centerPct}%` }}
                >
                  <div
                    className="absolute top-[33.33%] -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full"
                    style={inlayStyle}
                  />
                  <div
                    className="absolute top-[66.67%] -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full"
                    style={inlayStyle}
                  />
                </div>
              )
            })}
          </div>

          {/* String lines (progressively thicker wound steel toward 6th string) */}
          <div
            className="pointer-events-none absolute inset-0 grid"
            style={{ gridTemplateRows: 'repeat(6, minmax(0, 1fr))' }}
          >
            {Array.from({ length: 6 }).map((_, sIdx) => {
              const thickness = 1 + sIdx * 0.34
              const isDroppedString = isDropD && sIdx === 5
              const isUnusedString =
                isExerciseMode && !exerciseMeta?.playedStrings.has(sIdx)
              return (
                <div key={sIdx} className="relative">
                  <div
                    className="absolute left-0 right-0 top-1/2 -translate-y-1/2 transition-opacity duration-150"
                    style={{
                      height: `${thickness.toFixed(2)}px`,
                      opacity: isUnusedString ? 0.32 : 1,
                      background: isDroppedString
                        ? 'linear-gradient(90deg, rgba(242,165,65,0.45), rgba(210,185,155,0.34))'
                        : dark
                          ? 'linear-gradient(90deg, rgba(185,208,224,0.28), rgba(154,184,204,0.36), rgba(154,184,204,0.22))'
                          : 'rgba(27, 42, 65, 0.22)',
                      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.55)',
                    }}
                  />
                </div>
              )
            })}
          </div>

          {/* Bone nut & metallic fret wires */}
          <div className="pointer-events-none absolute inset-0">
            {Array.from({ length: colCount }, (_, fret) => {
              if (fret === 0) return null

              const isNut = fret === 1
              const isOctave = fret === 12 || fret === 24
              const leftPct = (fret / colCount) * 100
              const widthPx = isNut ? 5 : isOctave ? 2 : 1.5

              const bg = isNut
                ? 'linear-gradient(90deg, #b8c8d4, #eef6fa 50%, #9ab0c0)'
                : isOctave
                  ? 'linear-gradient(180deg, rgba(40, 211, 217, 0.48), rgba(180, 210, 224, 0.28), rgba(40, 211, 217, 0.42))'
                  : 'linear-gradient(180deg, rgba(203, 220, 232, 0.30), rgba(148, 175, 194, 0.15), rgba(203, 220, 232, 0.26))'

              return (
                <div
                  key={`wire-${fret}`}
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${leftPct}%`,
                    width: `${widthPx}px`,
                    transform: 'translateX(-50%)',
                    background: bg,
                    boxShadow: isNut
                      ? '2px 0 8px rgba(0, 0, 0, 0.55)'
                      : undefined,
                  }}
                />
              )
            })}
          </div>

          {/* Note dots grid */}
          <div
            className="grid w-full h-full"
            style={{
              gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
              gridTemplateRows: 'repeat(6, minmax(0, 1fr))',
            }}
          >
            {displayOpenMidis.map((openMidi, sIdx) => {
              const stringLabel = tuningDef.displayLabelsHighToLow[sIdx]
              const patternFrets = pattern?.fretsByDisplayString[sIdx]

              return Array.from({ length: colCount }, (_, fret) => {
                const cellChroma = (openMidi + fret) % 12
                const cellKey = `${sIdx}-${fret}`
                const exerciseStepIndices = exerciseLookup?.get(cellKey)
                const isExercisePathCell =
                  exerciseStepIndices !== undefined &&
                  exerciseStepIndices.length > 0
                const scaleTone = scaleData.byChroma.get(cellChroma)
                const fallbackTone = isExercisePathCell
                  ? exerciseMeta?.noteByKey.get(cellKey)
                  : undefined
                const tone = scaleTone ?? fallbackTone

                if (!tone) {
                  return <div key={cellKey} />
                }

                const isExerciseActiveCell = activeStepFingerMap.has(cellKey)
                const isRecentTrailCell =
                  !isExerciseActiveCell &&
                  activeStep !== null &&
                  (exerciseStepIndices?.some(
                    (idx) =>
                      idx < activeStep.index && idx >= activeStep.index - 2,
                  ) ??
                    false)

                const isInPattern = activeExercise
                  ? isExercisePathCell
                  : patternEnabled
                    ? (patternFrets?.includes(fret) ?? false)
                    : true

                const isRoot = tone.isRoot
                const isChar = showCharacteristic && tone.isCharacteristic
                const label =
                  labelType === 'interval' ? tone.interval : tone.note
                const dotSize = getDotSizeClass(frets, isInPattern)

                const dotClasses = [
                  'flex items-center justify-center rounded-full leading-none font-semibold tracking-tight',
                  'relative z-10 transition-transform duration-150',
                  dotSize,
                ]

                const style: React.CSSProperties = {}

                if (isExerciseActiveCell) {
                  dotClasses.push('scale-115 font-bold text-[#041418]')
                  style.background = isChar
                    ? 'linear-gradient(135deg, #ffe08a 0%, #f59e0b 100%)'
                    : 'linear-gradient(135deg, #6ef7fb 0%, #19c3c9 100%)'
                  style.boxShadow = isChar
                    ? '0 0 0 3px rgba(252, 197, 88, 0.45), 0 0 24px rgba(242, 165, 65, 0.85)'
                    : '0 0 0 3px rgba(110, 247, 251, 0.45), 0 0 24px rgba(40, 211, 217, 0.85)'
                } else if (isInPattern) {
                  if (isRoot) {
                    dotClasses.push('text-[#041418] font-bold')
                    style.background =
                      'linear-gradient(135deg, #35dfe5 0%, #179da2 100%)'
                    style.boxShadow =
                      '0 0 14px rgba(40, 211, 217, 0.45), 0 0 0 1.5px rgba(153, 246, 250, 0.45), 0 3px 8px rgba(0, 0, 0, 0.45)'
                  } else if (isChar) {
                    dotClasses.push('font-bold')
                    style.background =
                      'linear-gradient(135deg, #fcc558 0%, #e58e26 100%)'
                    style.color = 'var(--text-strong)'
                    style.boxShadow =
                      '0 0 14px rgba(242, 165, 65, 0.42), 0 0 0 1.5px rgba(254, 224, 155, 0.5), 0 3px 8px rgba(0, 0, 0, 0.45)'
                  } else {
                    dotClasses.push('text-[#eef7fa]')
                    style.background =
                      'linear-gradient(135deg, #17667a 0%, #0d404f 100%)'
                    style.boxShadow = isRecentTrailCell
                      ? '0 0 0 2px rgba(40, 211, 217, 0.5), 0 0 12px rgba(40, 211, 217, 0.3)'
                      : 'inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 0 0 1px rgba(127, 227, 231, 0.25), 0 3px 8px rgba(0, 0, 0, 0.42)'
                  }
                } else if (isExerciseMode) {
                  // Heavily recessed ghost scale tones so the active drill path pops immediately
                  dotClasses.push('border opacity-25 hover:opacity-75')
                  style.borderColor = isRoot
                    ? 'rgba(40, 211, 217, 0.32)'
                    : isChar
                      ? 'rgba(242, 165, 65, 0.28)'
                      : 'rgba(154, 184, 204, 0.14)'
                  style.backgroundColor = 'rgba(4, 8, 15, 0.72)'
                  style.color = isRoot
                    ? 'rgba(109, 232, 236, 0.65)'
                    : isChar
                      ? 'rgba(248, 197, 122, 0.6)'
                      : 'rgba(200, 218, 232, 0.38)'
                } else {
                  if (isRoot) {
                    dotClasses.push('border-[1.5px]')
                    style.borderColor = 'rgba(40, 211, 217, 0.72)'
                    style.color = '#6de8ec'
                    style.backgroundColor = 'rgba(7, 16, 26, 0.85)'
                  } else if (isChar) {
                    dotClasses.push('border-[1.5px]')
                    style.borderColor = 'rgba(242, 165, 65, 0.68)'
                    style.color = '#f8c57a'
                    style.backgroundColor = 'rgba(7, 16, 26, 0.85)'
                  } else {
                    dotClasses.push('border')
                    style.borderColor = 'rgba(154, 184, 204, 0.22)'
                    style.backgroundColor = 'rgba(7, 13, 22, 0.78)'
                    style.color = 'rgba(220, 234, 244, 0.42)'
                  }
                }

                const activeTechBadge = isExerciseActiveCell
                  ? (activeStepFingerMap.get(cellKey) ?? '')
                  : ''

                const fretDesc = fret === 0 ? 'open' : `fret ${fret}`
                const titleText = `${tone.note} (${tone.interval}) · ${stringLabel} string, ${fretDesc}`
                const cellMidi = openMidi + fret
                const isInteractive =
                  (isExercisePathCell && !!onSelectExerciseStep) ||
                  !!onPlayFretNote

                function handleDotClick() {
                  if (
                    isExercisePathCell &&
                    onSelectExerciseStep &&
                    exerciseStepIndices
                  ) {
                    onSelectExerciseStep(exerciseStepIndices[0])
                  } else if (onPlayFretNote) {
                    onPlayFretNote(cellMidi)
                  }
                }

                return (
                  <div
                    key={cellKey}
                    className="relative flex items-center justify-center select-none h-full min-h-0"
                  >
                    <div
                      className={`${dotClasses.join(' ')} ${isInteractive ? 'cursor-pointer hover:scale-110' : ''}`}
                      style={style}
                      title={titleText}
                      onClick={isInteractive ? handleDotClick : undefined}
                    >
                      <span>{label}</span>
                      {activeTechBadge ? (
                        <span className="absolute -top-2.5 -right-2.5 px-1 py-0.2 rounded-md text-[9px] font-mono font-extrabold bg-[#070d16] text-[color:var(--accent-character-glow)] border border-[color:var(--accent-character)]/65 shadow-md leading-tight">
                          {activeTechBadge}
                        </span>
                      ) : null}
                    </div>
                  </div>
                )
              })
            })}
          </div>
        </div>
      </div>

      {/* Fret numbers row */}
      <div className="flex items-center mt-2 select-none" aria-hidden="true">
        <div className="w-8 shrink-0" />
        <div
          className="flex-1 grid"
          style={{
            gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: colCount }, (_, fret) => {
            const isOctave = DOUBLE_INLAY_FRETS.has(fret)
            const isMarker = MARKER_FRETS.has(fret)
            const isUnusedFret =
              isExerciseMode && !exerciseMeta?.playedFrets.has(fret)
            return (
              <div
                key={`num-${fret}`}
                title={
                  fret === 0
                    ? 'Open strings (play without pressing a fret)'
                    : `Fret ${fret}`
                }
                className={`text-center font-mono leading-none transition-colors ${
                  fret === 0 ? 'text-[10px]' : 'text-[11px]'
                } ${
                  isUnusedFret
                    ? 'text-white/15'
                    : isExerciseMode
                      ? isOctave
                        ? 'text-[color:var(--accent-root-glow)] font-bold'
                        : 'text-white/85 font-semibold'
                      : fret === 0
                        ? 'text-white/55'
                        : isOctave
                          ? 'text-[color:var(--accent-root-glow)] font-bold'
                          : isMarker
                            ? 'text-white/75 font-semibold'
                            : 'text-white/28'
                }`}
              >
                {fret === 0 ? 'Open' : fret}
              </div>
            )
          })}
        </div>
      </div>

      {/* Compact Scale Formula + Legend strip (hidden when ExerciseBar is docked) */}
      {!hideLegend ? (
        <div className="mt-2.5 px-3 py-2 rounded-xl fm-glass-panel flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto">
            <span className="text-white/45 font-medium uppercase tracking-wider text-[10px] mr-1 shrink-0">
              Scale
            </span>
            {scaleData.notes.map((note, idx) => {
              const interval = scaleData.intervals[idx] ?? ''
              const isRoot = idx === 0
              const isChar =
                showCharacteristic &&
                scaleData.characteristicIntervals.includes(interval)

              return (
                <span
                  key={`${note}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono shrink-0 border"
                  style={{
                    backgroundColor: isRoot
                      ? 'rgba(31, 164, 169, 0.2)'
                      : isChar
                        ? 'rgba(242, 165, 65, 0.18)'
                        : 'rgba(255, 255, 255, 0.04)',
                    borderColor: isRoot
                      ? 'rgba(40, 211, 217, 0.35)'
                      : isChar
                        ? 'rgba(242, 165, 65, 0.35)'
                        : 'rgba(255, 255, 255, 0.08)',
                    color: isRoot
                      ? '#7ef0f4'
                      : isChar
                        ? '#fccb78'
                        : 'rgba(236, 245, 250, 0.86)',
                  }}
                >
                  <span className="font-semibold">{note}</span>
                  <span className="opacity-65 text-[10px]">{interval}</span>
                </span>
              )
            })}
          </div>

          <div className="flex items-center gap-3 shrink-0 text-white/65">
            <span
              className="inline-flex items-center gap-1.5"
              title="Home note (Root) — start and end your melodies here"
            >
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{
                  background: 'linear-gradient(135deg, #35dfe5, #179da2)',
                  boxShadow: '0 0 8px rgba(40, 211, 217, 0.45)',
                }}
              />
              Home (Root)
            </span>

            {hasCharacteristic ? (
              <span
                className="inline-flex items-center gap-1.5"
                title="Signature flavor note that gives this mode its mood"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block"
                  style={{
                    background: 'linear-gradient(135deg, #fcc558, #e58e26)',
                    boxShadow: '0 0 8px rgba(242, 165, 65, 0.45)',
                  }}
                />
                Flavor ({scaleData.characteristicIntervals.join(', ')})
              </span>
            ) : null}

            <span
              className="inline-flex items-center gap-1.5"
              title="Safe notes in your current hand position"
            >
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              />
              {patternEnabled ? 'Hand Box' : 'Scale Note'}
            </span>

            {patternEnabled ? (
              <span
                className="inline-flex items-center gap-1.5"
                title="Same scale notes on other parts of the neck"
              >
                <span className="w-2.5 h-2.5 rounded-full inline-block border border-white/35" />
                Rest of Neck
              </span>
            ) : null}

            <span className="hidden lg:inline-flex items-center gap-1 pl-2 border-l border-white/12 text-[11px] text-[#7ef0f4]/80">
              Tap any dot to hear
            </span>
          </div>
        </div>
      ) : null}
    </div>
  )
}
