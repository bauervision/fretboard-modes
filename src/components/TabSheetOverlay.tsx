// src/components/TabSheetOverlay.tsx

import { useEffect, useMemo, useRef, useState } from 'react'
import { GUITAR_TONES, type GuitarToneId } from '../utils/audio'
import type { CuratedLickDef, ResolvedExercise } from '../utils/exercises'
import { GENRE_PRESETS, type GenreId } from '../utils/genres'
import { getLicksForGenre } from '../utils/licks'
import { getTuningDef } from '../utils/music'
import { getScaleLabel } from '../utils/scales'
import { formatExerciseAsAsciiTab } from '../utils/tab'
import {
  layoutExerciseMeasures,
  packMeasuresIntoRows,
} from '../utils/tabLayout'
import { EngravedTabRow } from './EngravedTabRow'
import type { SpeedOption } from './ExerciseBar'

const SPEED_OPTIONS: readonly SpeedOption[] = [0.5, 0.75, 1, 1.25] as const

export type TabSheetOverlayProps = {
  exercise: ResolvedExercise
  proceduralDrills: readonly ResolvedExercise[]
  activeStepIndex: number
  isPlaying: boolean
  loopEnabled: boolean
  clickEnabled: boolean
  speed: SpeedOption
  tone: GuitarToneId
  onTogglePlay: () => void
  onToggleLoop: () => void
  onToggleClick: () => void
  onSpeedChange: (speed: SpeedOption) => void
  onToneChange: (tone: GuitarToneId) => void
  onSwitchGenre: (genreOrDrills: GenreId | 'drills') => void
  onSelectLick: (lick: CuratedLickDef) => void
  onSelectDrill: (drill: ResolvedExercise) => void
  onSelectStep: (idx: number) => void
  onPrevStep: () => void
  onNextStep: () => void
  onOpenLibrary: () => void
  onDock: () => void
  clsBtn: string
}

export function TabSheetOverlay({
  exercise,
  proceduralDrills,
  activeStepIndex,
  isPlaying,
  loopEnabled,
  clickEnabled,
  speed,
  tone,
  onTogglePlay,
  onToggleLoop,
  onToggleClick,
  onSpeedChange,
  onToneChange,
  onSwitchGenre,
  onSelectLick,
  onSelectDrill,
  onSelectStep,
  onPrevStep,
  onNextStep,
  onOpenLibrary,
  onDock,
  clsBtn,
}: TabSheetOverlayProps) {
  const [copied, setCopied] = useState(false)
  const sheetRowsRef = useRef<HTMLDivElement | null>(null)
  const [sheetWidth, setSheetWidth] = useState<number>(960)

  useEffect(() => {
    const el = sheetRowsRef.current
    if (!el) return

    const update = () => {
      const next = Math.max(320, Math.floor(el.clientWidth))
      if (next > 0) setSheetWidth(next)
    }
    update()

    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onDock()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onDock])

  const measures = useMemo(() => layoutExerciseMeasures(exercise), [exercise])
  const rows = useMemo(
    () => packMeasuresIntoRows(measures, sheetWidth, 62),
    [measures, sheetWidth],
  )

  const tuningDef = getTuningDef(exercise.tuning)
  const effectiveBpm = Math.round(exercise.bpm * speed)
  const totalSteps = exercise.steps.length
  const safeIdx = Math.max(0, Math.min(totalSteps - 1, activeStepIndex))

  const currentGroupKey: GenreId | 'drills' = exercise.genre ?? 'drills'
  const genreLicks = exercise.genre ? getLicksForGenre(exercise.genre) : []

  function handleCopyTab() {
    const ascii = formatExerciseAsAsciiTab(exercise)
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(ascii).then(() => {
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1600)
      })
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 fm-studio-bg text-white flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={`${exercise.title} Fullscreen Guitar TAB`}
    >
      {/* Top transport, 1-click genre/lick switchers & navigation header */}
      <header className="shrink-0 px-4 pt-3 pb-2">
        <div className="max-w-[1160px] mx-auto fm-glass-panel rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onDock}
              className={`${clsBtn} text-xs py-1 px-2.5 cursor-pointer shrink-0`}
              title="Return to docked fretboard view (Esc)"
            >
              ← Dock
            </button>

            <select
              aria-label="Switch genre in fullscreen sheet"
              value={currentGroupKey}
              onChange={(e) =>
                onSwitchGenre(e.target.value as GenreId | 'drills')
              }
              className="bg-[color:var(--accent-character)]/16 text-[color:var(--accent-character-glow)] border border-[color:var(--accent-character)]/45 rounded-xl px-2 py-1 text-xs font-bold uppercase tracking-wide cursor-pointer shrink-0"
            >
              {GENRE_PRESETS.map((g) => (
                <option
                  key={g.id}
                  value={g.id}
                  className="bg-[#0b1320] text-white font-semibold normal-case"
                >
                  {g.name}
                </option>
              ))}
              <option
                value="drills"
                className="bg-[#0b1320] text-white font-semibold normal-case"
              >
                Mode Drills
              </option>
            </select>

            <select
              aria-label="Select lick in fullscreen sheet"
              value={exercise.id}
              onChange={(e) => {
                const id = e.target.value
                if (exercise.genre) {
                  const found = genreLicks.find((l) => l.id === id)
                  if (found) onSelectLick(found)
                } else {
                  const found = proceduralDrills.find((d) => d.id === id)
                  if (found) onSelectDrill(found)
                }
              }}
              className="min-w-0 max-w-[230px] lg:max-w-[280px] bg-[#070d16] text-white border border-white/14 rounded-xl px-2 py-1 text-xs font-semibold cursor-pointer truncate"
            >
              {exercise.genre
                ? genreLicks.map((lick, idx) => (
                    <option
                      key={lick.id}
                      value={lick.id}
                      className="bg-[#0b1320] text-white"
                    >
                      {idx + 1}/{genreLicks.length} · {lick.title}
                    </option>
                  ))
                : proceduralDrills.map((drill, idx) => (
                    <option
                      key={drill.id}
                      value={drill.id}
                      className="bg-[#0b1320] text-white"
                    >
                      {idx + 1}/{proceduralDrills.length} · {drill.title}
                    </option>
                  ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold cursor-pointer border border-[#3ce2e8]/35 bg-gradient-to-b from-[#2cd4da] to-[#1aa3a8] hover:from-[#3be1e7] hover:to-[#1fb3b8] text-[#041418] shadow-[0_0_16px_rgba(31,164,169,0.28)]"
            >
              {isPlaying ? '❚❚ Pause' : '▶ Play'}
            </button>

            <button
              type="button"
              onClick={onToggleLoop}
              aria-pressed={loopEnabled}
              className={`px-2 py-1 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                loopEnabled
                  ? 'border-[color:var(--accent-root)]/55 bg-[color:var(--accent-root)]/20 text-[#7ef0f4]'
                  : 'border-white/12 bg-white/[0.04] text-white/60 hover:text-white'
              }`}
            >
              Loop
            </button>

            <select
              aria-label="Playback speed"
              value={speed}
              onChange={(e) =>
                onSpeedChange(Number(e.target.value) as SpeedOption)
              }
              className="bg-[#070d16] text-white text-xs font-mono font-semibold border border-white/14 rounded-xl px-2 py-1 cursor-pointer"
            >
              {SPEED_OPTIONS.map((opt) => (
                <option key={opt} value={opt} className="bg-[#0b1320]">
                  {Math.round(opt * 100)}% ({Math.round(exercise.bpm * opt)}{' '}
                  BPM)
                </option>
              ))}
            </select>

            <select
              aria-label="Guitar tone"
              value={tone}
              onChange={(e) => onToneChange(e.target.value as GuitarToneId)}
              className="bg-[#070d16] text-white text-xs font-medium border border-white/14 rounded-xl px-2 py-1 cursor-pointer"
            >
              {GUITAR_TONES.map((t) => (
                <option key={t.id} value={t.id} className="bg-[#0b1320]">
                  {t.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onToggleClick}
              aria-pressed={clickEnabled}
              className={`px-2 py-1 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                clickEnabled
                  ? 'border-[color:var(--accent-character)]/50 bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)]'
                  : 'border-white/12 bg-white/[0.04] text-white/60 hover:text-white'
              }`}
            >
              Click
            </button>

            <div className="inline-flex items-center rounded-xl border border-white/12 bg-[#070d16] p-0.5">
              <button
                type="button"
                onClick={onPrevStep}
                aria-label="Previous note"
                className="px-1.5 py-0.5 text-xs font-bold text-white/80 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
              >
                ‹
              </button>
              <span className="px-1.5 text-xs font-mono font-semibold text-white/90 min-w-[48px] text-center select-none">
                {safeIdx + 1}/{totalSteps}
              </span>
              <button
                type="button"
                onClick={onNextStep}
                aria-label="Next note"
                className="px-1.5 py-0.5 text-xs font-bold text-white/80 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
              >
                ›
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyTab}
              className={`${clsBtn} text-xs py-1 px-2 cursor-pointer`}
            >
              {copied ? 'Copied ✓' : 'Copy TAB'}
            </button>

            <button
              type="button"
              onClick={onOpenLibrary}
              className={`${clsBtn} text-xs py-1 px-2 cursor-pointer`}
            >
              Browse
            </button>
          </div>
        </div>
      </header>

      {/* Main scrollable engraved Guitar Pro sheet */}
      <main className="flex-1 min-h-0 overflow-y-auto px-4 pb-4">
        <div className="max-w-[1160px] mx-auto rounded-2xl border border-white/12 bg-[#070d16]/95 shadow-[0_24px_64px_rgba(0,0,0,0.55)] px-5 py-4">
          {/* Sheet title & tempo markings */}
          <div className="flex items-end justify-between gap-4 pb-3.5 mb-4 border-b border-white/10 flex-wrap">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                  {exercise.title}
                </h2>
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-[color:var(--accent-root)]/16 text-[#7ef0f4] border border-[color:var(--accent-root)]/35">
                  {exercise.root} {getScaleLabel(exercise.scale)}
                </span>
                <span
                  className={`font-mono text-xs font-semibold px-2 py-0.5 rounded-md border ${
                    exercise.tuning === 'drop_d'
                      ? 'bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)] border-[color:var(--accent-character)]/40'
                      : 'bg-white/6 text-white/75 border-white/12'
                  }`}
                >
                  {tuningDef.label}
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-white/65 max-w-3xl">
                {exercise.whyItSounds}
              </p>
            </div>

            <div className="flex items-center gap-2.5 text-xs font-mono text-white/75 shrink-0">
              <span className="px-2.5 py-1 rounded-lg border border-white/10 bg-white/[0.04]">
                ♩ = <strong className="text-white">{effectiveBpm}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg border border-white/10 bg-white/[0.04] capitalize">
                {exercise.feel === 'swing' ? 'Swing Feel' : 'Straight Feel'}
              </span>
            </div>
          </div>

          {/* Multi-row engraved SVG systems — auto-fit horizontally to real container width */}
          <div
            ref={sheetRowsRef}
            className="w-full space-y-5 overflow-x-hidden"
          >
            {rows.map((rowMeasures, rowIdx) => (
              <div
                key={`row-${rowMeasures[0]?.measureNumber ?? rowIdx}`}
                className="w-full"
              >
                <EngravedTabRow
                  measures={rowMeasures}
                  tuning={exercise.tuning}
                  activeStepIndex={safeIdx}
                  isPlaying={isPlaying}
                  isFinalRow={rowIdx === rows.length - 1}
                  variant="sheet"
                  fitToWidth={sheetWidth}
                  onSelectStep={onSelectStep}
                />
              </div>
            ))}
          </div>

          {/* Compact notation key at bottom of sheet */}
          <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between gap-4 flex-wrap text-xs text-white/55">
            <div className="flex items-center gap-4 flex-wrap font-mono">
              <span>
                <strong className="text-[#7ef0f4]">H / P</strong> Hammer / Pull
              </span>
              <span>
                <strong className="text-[#f8bc54]">/ \</strong> Slide
              </span>
              <span>
                <strong className="text-[#fcc558]">⤴ full / ½</strong> Bend
              </span>
              <span>
                <strong className="text-[#7ef0f4]">〰</strong> Vibrato
              </span>
              <span>
                <strong className="text-[#f8bc54] italic">P.M.</strong> Palm
                Mute
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#35dfe5] inline-block" />
                Root
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#fcc558] inline-block" />
                Mode Tone
              </span>
              <span className="text-white/40">
                Click any note to play · Esc to dock
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
