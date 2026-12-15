// src/components/ExerciseBar.tsx

import { useState } from 'react'
import { GUITAR_TONES, type GuitarToneId } from '../utils/audio'
import {
  TECHNIQUE_CATEGORIES,
  type CuratedLickDef,
  type ResolvedExercise,
  type TechniqueCategoryId,
} from '../utils/exercises'
import { GENRE_PRESETS, type GenreId } from '../utils/genres'
import { getLicksForGenre } from '../utils/licks'
import { formatExerciseAsAsciiTab } from '../utils/tab'
import { TabViewer } from './TabViewer'

export type SpeedOption = 0.5 | 0.75 | 1 | 1.25
export type ExerciseGroupKey =
  `genre:${GenreId}` | `tech:${TechniqueCategoryId}`

const SPEED_OPTIONS: readonly SpeedOption[] = [0.5, 0.75, 1, 1.25] as const

export type ExerciseBarProps = {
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
  onSwitchGroup: (group: ExerciseGroupKey) => void
  onSelectLick: (lick: CuratedLickDef) => void
  onSelectDrill: (drill: ResolvedExercise) => void
  onSelectStep: (idx: number) => void
  onPrevStep: () => void
  onNextStep: () => void
  onOpenFullscreen: () => void
  onOpenLibrary: () => void
  onCloseExercise: () => void
  clsBtn: string
}

function PlayIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M6 4l15 8-15 8V4z" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </svg>
  )
}

function LoopIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <path d="M7 22l-4-4 4-4" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </svg>
  )
}

export function ExerciseBar({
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
  onSwitchGroup,
  onSelectLick,
  onSelectDrill,
  onSelectStep,
  onPrevStep,
  onNextStep,
  onOpenFullscreen,
  onOpenLibrary,
  onCloseExercise,
  clsBtn,
}: ExerciseBarProps) {
  const [tabCollapsed, setTabCollapsed] = useState(false)
  const [copied, setCopied] = useState(false)

  const totalSteps = exercise.steps.length
  const safeIdx = Math.max(0, Math.min(totalSteps - 1, activeStepIndex))
  const effectiveBpm = Math.round(exercise.bpm * speed)

  const currentGroupKey: ExerciseGroupKey = exercise.genre
    ? `genre:${exercise.genre}`
    : `tech:${exercise.techniqueCategory ?? 'sweep_picking'}`
  const genreLicks = exercise.genre ? getLicksForGenre(exercise.genre) : []
  const categoryDrills = exercise.genre
    ? []
    : proceduralDrills.filter(
        (d) =>
          d.techniqueCategory ===
          (exercise.techniqueCategory ?? 'sweep_picking'),
      )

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
    <div className="shrink-0 mt-1.5 px-3 py-1.5 rounded-xl fm-glass-panel flex flex-col gap-1.5">
      {/* Row 1: Play/Loop, 1-click Genre + Lick switcher, Speed/Tone/Click, Fullscreen/TAB */}
      <div className="flex items-center justify-between gap-2 flex-nowrap">
        {/* Left: Play + Loop + Genre switcher + Lick switcher */}
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause playback' : 'Play run'}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all shrink-0 border border-[#3ce2e8]/35 bg-gradient-to-b from-[#2cd4da] to-[#1aa3a8] hover:from-[#3be1e7] hover:to-[#1fb3b8] text-[#041418] shadow-[0_0_14px_rgba(31,164,169,0.28)]"
          >
            {isPlaying ? <PauseIcon /> : <PlayIcon />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLoop}
            aria-pressed={loopEnabled}
            title={loopEnabled ? 'Loop on' : 'Loop off'}
            className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border transition-colors cursor-pointer shrink-0 ${
              loopEnabled
                ? 'border-[color:var(--accent-root)]/55 bg-[color:var(--accent-root)]/20 text-[#7ef0f4]'
                : 'border-white/12 bg-white/[0.04] text-white/50 hover:text-white/85'
            }`}
          >
            <LoopIcon />
          </button>

          {/* 1-click Genre / Technique Category Switcher */}
          <select
            aria-label="Switch genre or technique category"
            title="Switch between Genre Licks and Technique Exercises"
            value={currentGroupKey}
            onChange={(e) => onSwitchGroup(e.target.value as ExerciseGroupKey)}
            className={`border rounded-lg px-2 py-1 text-[11px] font-bold uppercase tracking-wide cursor-pointer focus:outline-none focus:ring-1 shrink-0 ${
              exercise.genre
                ? 'bg-[color:var(--accent-character)]/16 text-[color:var(--accent-character-glow)] border-[color:var(--accent-character)]/45 hover:border-[color:var(--accent-character)]/70 focus:ring-[color:var(--accent-character)]'
                : 'bg-[color:var(--accent-root)]/18 text-[#7ef0f4] border-[color:var(--accent-root)]/45 hover:border-[color:var(--accent-root)]/70 focus:ring-[color:var(--accent-root)]'
            }`}
          >
            <optgroup
              label="Genre Licks"
              className="bg-[#0b1320] text-white/60"
            >
              {GENRE_PRESETS.map((g) => (
                <option
                  key={g.id}
                  value={`genre:${g.id}`}
                  className="bg-[#0b1320] text-white font-semibold normal-case"
                >
                  {g.name}
                </option>
              ))}
            </optgroup>
            <optgroup
              label="Technique Lab"
              className="bg-[#0b1320] text-white/60"
            >
              {TECHNIQUE_CATEGORIES.map((cat) => (
                <option
                  key={cat.id}
                  value={`tech:${cat.id}`}
                  className="bg-[#0b1320] text-white font-semibold normal-case"
                >
                  {cat.shortName}
                </option>
              ))}
            </optgroup>
          </select>

          {/* 1-click Lick / Exercise Switcher within Category */}
          <select
            aria-label="Select lick or drill"
            title={exercise.whyItSounds}
            value={exercise.id}
            onChange={(e) => {
              const id = e.target.value
              if (exercise.genre) {
                const found = genreLicks.find((l) => l.id === id)
                if (found) onSelectLick(found)
              } else {
                const found = categoryDrills.find((d) => d.id === id)
                if (found) onSelectDrill(found)
              }
            }}
            className="min-w-0 max-w-[230px] xl:max-w-[310px] bg-[#070d16] text-white border border-white/14 hover:border-white/25 rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer focus:outline-none focus:ring-1 focus:ring-[color:var(--accent-root)] truncate"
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
              : categoryDrills.map((drill, idx) => (
                  <option
                    key={drill.id}
                    value={drill.id}
                    className="bg-[#0b1320] text-white"
                  >
                    {idx + 1}/{categoryDrills.length} · {drill.title}
                  </option>
                ))}
          </select>
        </div>

        {/* Right: Speed, Tone, Click, Stepper, Copy TAB, Fullscreen, Collapse, Browse, Close */}
        <div className="flex items-center gap-1.5 shrink-0">
          <select
            aria-label="Playback speed"
            title={`Speed (${effectiveBpm} BPM)`}
            value={speed}
            onChange={(e) =>
              onSpeedChange(Number(e.target.value) as SpeedOption)
            }
            className="bg-[#070d16] text-white/90 text-[11px] font-mono font-semibold border border-white/12 rounded-lg px-1.5 py-1 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[color:var(--accent-root)]"
          >
            {SPEED_OPTIONS.map((opt) => (
              <option key={opt} value={opt} className="bg-[#0b1320]">
                {Math.round(opt * 100)}% ({Math.round(exercise.bpm * opt)} BPM)
              </option>
            ))}
          </select>

          <select
            aria-label="Guitar tone"
            title="Guitar audio tone"
            value={tone}
            onChange={(e) => onToneChange(e.target.value as GuitarToneId)}
            className="bg-[#070d16] text-white/90 text-[11px] font-medium border border-white/12 rounded-lg px-1.5 py-1 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[color:var(--accent-root)]"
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
            title="Metronome click (M)"
            className={`hidden md:inline-flex px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
              clickEnabled
                ? 'border-[color:var(--accent-character)]/50 bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)]'
                : 'border-white/12 bg-white/[0.04] text-white/55 hover:text-white/85'
            }`}
          >
            Click
          </button>

          <div className="inline-flex items-center rounded-lg border border-white/12 bg-[#070d16] p-0.5">
            <button
              type="button"
              onClick={onPrevStep}
              aria-label="Previous note"
              title="Previous note (←)"
              className="px-1.5 py-0.5 text-xs font-bold text-white/80 hover:text-white hover:bg-white/10 rounded cursor-pointer transition-colors"
            >
              ‹
            </button>
            <span className="px-1 text-[11px] font-mono font-semibold text-white/90 min-w-[46px] text-center select-none">
              {safeIdx + 1}/{totalSteps}
            </span>
            <button
              type="button"
              onClick={onNextStep}
              aria-label="Next note"
              title="Next note (→)"
              className="px-1.5 py-0.5 text-xs font-bold text-white/80 hover:text-white hover:bg-white/10 rounded cursor-pointer transition-colors"
            >
              ›
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyTab}
            title="Copy ASCII Guitar TAB to clipboard"
            className="hidden xl:inline-flex px-2 py-1 rounded-lg border border-white/12 bg-white/[0.05] hover:bg-white/12 text-[11px] font-medium text-white/80 cursor-pointer transition-colors"
          >
            {copied ? 'Copied ✓' : 'Copy TAB'}
          </button>

          <button
            type="button"
            onClick={onOpenFullscreen}
            title="Open Fullscreen Guitar TAB Sheet"
            className="px-2 py-1 rounded-lg border border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/14 hover:bg-[color:var(--accent-root)]/24 text-[11px] font-semibold text-[#7ef0f4] cursor-pointer transition-colors"
          >
            ⤢ Fullscreen
          </button>

          <button
            type="button"
            onClick={() => setTabCollapsed((v) => !v)}
            aria-expanded={!tabCollapsed}
            title={tabCollapsed ? 'Show Guitar TAB' : 'Hide Guitar TAB'}
            className="px-2 py-1 rounded-lg border border-white/12 bg-white/[0.05] hover:bg-white/12 text-[11px] font-semibold text-white/80 cursor-pointer transition-colors"
          >
            {tabCollapsed ? 'Show TAB' : 'TAB ▾'}
          </button>

          <button
            type="button"
            onClick={onOpenLibrary}
            className={`${clsBtn} hidden lg:inline-flex text-[11px] py-1 px-2 cursor-pointer`}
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

      {/* Row 2: Auto-fit Engraved 6-string Interactive Guitar TAB */}
      {!tabCollapsed ? (
        <TabViewer
          exercise={exercise}
          activeStepIndex={safeIdx}
          isPlaying={isPlaying}
          onSelectStep={onSelectStep}
        />
      ) : null}
    </div>
  )
}
