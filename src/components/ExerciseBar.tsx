// src/components/ExerciseBar.tsx

import { useState } from 'react'
import { GUITAR_TONES, type GuitarToneId } from '../utils/audio'
import { TECHNIQUE_LABEL, type ResolvedExercise } from '../utils/exercises'
import { GENRE_PRESETS, type GenreId } from '../utils/genres'
import { getTuningDef } from '../utils/music'
import { formatExerciseAsAsciiTab } from '../utils/tab'
import { TabViewer } from './TabViewer'

export type SpeedOption = 0.5 | 0.75 | 1 | 1.25

const SPEED_OPTIONS: readonly SpeedOption[] = [0.5, 0.75, 1, 1.25] as const

export type ExerciseBarProps = {
  exercise: ResolvedExercise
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
  onSelectStep: (idx: number) => void
  onPrevStep: () => void
  onNextStep: () => void
  onOpenFullscreen: () => void
  onOpenLibrary: () => void
  onCloseExercise: () => void
  clsBtn: string
}

const GENRE_NAME_BY_ID: Readonly<Record<GenreId, string>> = Object.fromEntries(
  GENRE_PRESETS.map((g) => [g.id, g.name]),
) as Record<GenreId, string>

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
  const current = exercise.steps[safeIdx]
  const tuningDef = getTuningDef(exercise.tuning)
  const currentStringLabel = current
    ? tuningDef.displayLabelsHighToLow[current.stringIdx]
    : ''
  const effectiveBpm = Math.round(exercise.bpm * speed)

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
      {/* Row 1: Play/Pause transport, title, speed/tone/loop/click, TAB controls */}
      <div className="flex items-center justify-between gap-2 flex-nowrap">
        {/* Left: Play + Loop + Title */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause playback' : 'Play run'}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all shrink-0 border border-[#3ce2e8]/35 bg-gradient-to-b from-[#2cd4da] to-[#1aa3a8] hover:from-[#3be1e7] hover:to-[#1fb3b8] text-[#041418] shadow-[0_0_14px_rgba(31,164,169,0.28)]"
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

          <span className="hidden lg:inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)] shrink-0">
            {exercise.genre ? GENRE_NAME_BY_ID[exercise.genre] : 'Drill'}
          </span>

          <span className="text-xs sm:text-sm font-bold text-white truncate">
            {exercise.title}
          </span>

          {current ? (
            <span className="hidden xl:inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#070d16]/85 px-2 py-0.5 text-[11px] font-mono shrink-0">
              <span className="text-[#7ef0f4] font-bold">
                {current.note} ({current.interval})
              </span>
              <span className="text-white/35">·</span>
              <span className="text-white/75">
                {currentStringLabel}
                {current.fret}
              </span>
              {current.technique !== 'pick' ? (
                <>
                  <span className="text-white/35">·</span>
                  <span className="text-[color:var(--accent-character-glow)] font-semibold">
                    {TECHNIQUE_LABEL[current.technique]}
                  </span>
                </>
              ) : null}
            </span>
          ) : null}
        </div>

        {/* Right: Speed, Tone, Click, Stepper, Copy TAB, Collapse, Browse, Close */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Speed selector */}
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

          {/* Guitar tone selector */}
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

          {/* Metronome click toggle */}
          <button
            type="button"
            onClick={onToggleClick}
            aria-pressed={clickEnabled}
            title="Metronome click (M)"
            className={`px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
              clickEnabled
                ? 'border-[color:var(--accent-character)]/50 bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)]'
                : 'border-white/12 bg-white/[0.04] text-white/55 hover:text-white/85'
            }`}
          >
            Click
          </button>

          {/* Stepper */}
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
            <span className="px-1.5 text-[11px] font-mono font-semibold text-white/90 min-w-[54px] text-center select-none">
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
            className="hidden lg:inline-flex px-2 py-1 rounded-lg border border-white/12 bg-white/[0.05] hover:bg-white/12 text-[11px] font-medium text-white/80 cursor-pointer transition-colors"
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
            className={`${clsBtn} text-[11px] py-1 px-2 cursor-pointer`}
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

      {/* Row 2: Real 6-string Interactive Guitar TAB */}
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
