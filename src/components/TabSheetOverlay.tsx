// src/components/TabSheetOverlay.tsx

import { useEffect, useMemo, useRef, useState } from 'react'
import { GUITAR_TONES, type GuitarToneId } from '../utils/audio'
import type { SavedRiffRecord } from '../utils/dailyRiff'
import { DRUM_GROOVES, type DrumGrooveId } from '../utils/drums'
import {
  TECHNIQUE_CATEGORIES,
  type CuratedLickDef,
  type ResolvedExercise,
} from '../utils/exercises'
import { GENRE_PRESETS } from '../utils/genres'
import { getLicksForGenre } from '../utils/licks'
import { getTuningDef } from '../utils/music'
import { POSITION_SPAN_OPTIONS, type PositionSpan } from '../utils/patterns'
import { getScaleLabel } from '../utils/scales'
import { getSongsForCategory, SONG_CATEGORIES } from '../utils/songs'
import { formatExerciseAsAsciiTab } from '../utils/tab'
import {
  layoutExerciseMeasures,
  packMeasuresIntoRows,
} from '../utils/tabLayout'
import { EngravedTabRow } from './EngravedTabRow'
import type { ExerciseGroupKey, SpeedOption } from './ExerciseBar'

const SPEED_OPTIONS: readonly SpeedOption[] = [0.5, 0.75, 1, 1.25] as const

export type TabSheetOverlayProps = {
  exercise: ResolvedExercise
  proceduralDrills: readonly ResolvedExercise[]
  savedRiffs: readonly SavedRiffRecord[]
  isDailyRiff: boolean
  isSavedRiff: boolean
  activeStepIndex: number
  isPlaying: boolean
  loopEnabled: boolean
  clickEnabled: boolean
  drumsEnabled: boolean
  drumGroove: DrumGrooveId
  guitarMuted: boolean
  countInBeats: number | null
  speed: SpeedOption
  tone: GuitarToneId
  positionSpan: PositionSpan
  onPositionSpanChange: (span: PositionSpan) => void
  onTogglePlay: () => void
  onToggleLoop: () => void
  onToggleClick: () => void
  onToggleDrums: () => void
  onDrumGrooveChange: (groove: DrumGrooveId) => void
  onToggleGuitarMuted: () => void
  onSpeedChange: (speed: SpeedOption) => void
  onToneChange: (tone: GuitarToneId) => void
  onSwitchGroup: (group: ExerciseGroupKey) => void
  onSelectLick: (lick: CuratedLickDef) => void
  onSelectDrill: (drill: ResolvedExercise) => void
  onSelectSong: (song: ResolvedExercise) => void
  onSelectSavedRiff: (record: SavedRiffRecord) => void
  onRollDailyRiff: () => void
  onToggleSaveRiff: () => void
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
  savedRiffs,
  isDailyRiff,
  isSavedRiff,
  activeStepIndex,
  isPlaying,
  loopEnabled,
  clickEnabled,
  drumsEnabled,
  drumGroove,
  guitarMuted,
  countInBeats,
  speed,
  tone,
  positionSpan,
  onPositionSpanChange,
  onTogglePlay,
  onToggleLoop,
  onToggleClick,
  onToggleDrums,
  onDrumGrooveChange,
  onToggleGuitarMuted,
  onSpeedChange,
  onToneChange,
  onSwitchGroup,
  onSelectLick,
  onSelectDrill,
  onSelectSong,
  onSelectSavedRiff,
  onRollDailyRiff,
  onToggleSaveRiff,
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

  const currentGroupKey: ExerciseGroupKey = isDailyRiff
    ? 'daily'
    : exercise.kind === 'song' && exercise.songCategory
      ? `song:${exercise.songCategory}`
      : exercise.genre
        ? `genre:${exercise.genre}`
        : `tech:${exercise.techniqueCategory ?? 'sweep_picking'}`
  const isSong = exercise.kind === 'song' && Boolean(exercise.songCategory)
  const categorySongs =
    isSong && exercise.songCategory
      ? getSongsForCategory(exercise.songCategory)
      : []
  const genreLicks =
    !isDailyRiff && !isSong && exercise.genre
      ? getLicksForGenre(exercise.genre)
      : []
  const categoryDrills =
    !isDailyRiff && !isSong && !exercise.genre
      ? proceduralDrills.filter(
          (d) =>
            d.techniqueCategory ===
            (exercise.techniqueCategory ?? 'sweep_picking'),
        )
      : []

  const currentItemIdx = isSong
    ? categorySongs.findIndex((s) => s.id === exercise.id)
    : exercise.genre
      ? genreLicks.findIndex((l) => l.id === exercise.id)
      : categoryDrills.findIndex((d) => d.id === exercise.id)
  const currentItemCount = isSong
    ? categorySongs.length
    : exercise.genre
      ? genreLicks.length
      : categoryDrills.length

  function handleCycleItem(delta: -1 | 1) {
    if (currentItemCount <= 1 || currentItemIdx < 0) return
    const nextIdx =
      (currentItemIdx + delta + currentItemCount) % currentItemCount
    if (isSong) {
      const next = categorySongs[nextIdx]
      if (next) onSelectSong(next)
    } else if (exercise.genre) {
      const next = genreLicks[nextIdx]
      if (next) onSelectLick(next)
    } else {
      const next = categoryDrills[nextIdx]
      if (next) onSelectDrill(next)
    }
  }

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
      {/* Single-row compact transport & 1-click switcher bar */}
      <header className="shrink-0 px-3 pt-2 pb-1.5">
        <div className="max-w-[1220px] mx-auto fm-glass-panel rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1.5 flex-nowrap overflow-x-auto">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onDock}
              className={`${clsBtn} !h-7 !px-2 text-[11px] cursor-pointer shrink-0 whitespace-nowrap`}
              title="Return to docked fretboard view (Esc)"
            >
              ← Dock
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex items-center justify-center gap-1 h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer shrink-0 whitespace-nowrap border border-[#3ce2e8]/35 bg-gradient-to-b from-[#2cd4da] to-[#1aa3a8] hover:from-[#3be1e7] hover:to-[#1fb3b8] text-[#041418] shadow-[0_0_14px_rgba(31,164,169,0.28)]"
            >
              {countInBeats !== null
                ? `In ${countInBeats}`
                : isPlaying
                  ? '❚❚ Pause'
                  : '▶ Play'}
            </button>

            <button
              type="button"
              onClick={onToggleLoop}
              aria-pressed={loopEnabled}
              aria-label={loopEnabled ? 'Disable loop' : 'Enable loop'}
              title={loopEnabled ? 'Looping enabled' : 'Loop disabled'}
              className={`h-7 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                loopEnabled
                  ? 'border-[color:var(--accent-root)]/55 bg-[color:var(--accent-root)]/20 text-[#7ef0f4]'
                  : 'border-white/12 bg-white/[0.04] text-white/60 hover:text-white'
              }`}
            >
              ↻
            </button>

            <select
              aria-label="Switch genre or technique in fullscreen sheet"
              value={currentGroupKey}
              onChange={(e) =>
                onSwitchGroup(e.target.value as ExerciseGroupKey)
              }
              className={`h-7 border rounded-lg px-1.5 text-[11px] font-bold uppercase tracking-wide cursor-pointer shrink-0 ${
                isDailyRiff || exercise.genre
                  ? 'bg-[color:var(--accent-character)]/16 text-[color:var(--accent-character-glow)] border-[color:var(--accent-character)]/45'
                  : 'bg-[color:var(--accent-root)]/18 text-[#7ef0f4] border-[color:var(--accent-root)]/45'
              }`}
            >
              <optgroup
                label="Daily & Saved"
                className="bg-[#0b1320] text-white/60"
              >
                <option
                  value="daily"
                  className="bg-[#0b1320] text-white font-semibold normal-case"
                >
                  ★ Daily Riff
                </option>
                {savedRiffs.length > 0 ? (
                  <option
                    value="saved"
                    className="bg-[#0b1320] text-white font-semibold normal-case"
                  >
                    Saved Riffs ({savedRiffs.length})
                  </option>
                ) : null}
              </optgroup>
              <optgroup
                label="Songbook & Fingerstyle"
                className="bg-[#0b1320] text-white/60"
              >
                {SONG_CATEGORIES.map((cat) => (
                  <option
                    key={cat.id}
                    value={`song:${cat.id}`}
                    className="bg-[#0b1320] text-white font-semibold normal-case"
                  >
                    {cat.shortName}
                  </option>
                ))}
              </optgroup>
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

            {isDailyRiff ? (
              <div className="flex items-center gap-1 min-w-0 flex-1">
                <span
                  title={exercise.whyItSounds}
                  className="text-xs font-semibold text-white truncate max-w-[180px]"
                >
                  {exercise.title}
                </span>
                <button
                  type="button"
                  onClick={onRollDailyRiff}
                  title="Generate a fresh playable riff"
                  className="h-7 px-2 rounded-lg border border-[color:var(--accent-root)]/45 bg-[color:var(--accent-root)]/15 hover:bg-[color:var(--accent-root)]/25 text-[11px] font-semibold text-[#7ef0f4] cursor-pointer shrink-0 whitespace-nowrap"
                >
                  🎲 New
                </button>
                <button
                  type="button"
                  onClick={onToggleSaveRiff}
                  aria-pressed={isSavedRiff}
                  title={
                    isSavedRiff ? 'Remove from Saved Riffs' : 'Save this riff'
                  }
                  className={`h-7 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer shrink-0 whitespace-nowrap ${
                    isSavedRiff
                      ? 'border-[color:var(--accent-character)]/55 bg-[color:var(--accent-character)]/20 text-[color:var(--accent-character-glow)]'
                      : 'border-white/14 bg-white/[0.06] text-white/85 hover:text-white'
                  }`}
                >
                  {isSavedRiff ? '★ Saved' : '☆ Save'}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1 shrink-0">
                {currentItemCount > 1 ? (
                  <button
                    type="button"
                    onClick={() => handleCycleItem(-1)}
                    aria-label={isSong ? 'Previous song' : 'Previous exercise'}
                    title={isSong ? 'Previous song' : 'Previous exercise'}
                    className="w-6 h-7 inline-flex items-center justify-center rounded-lg border border-white/14 bg-[#070d16] hover:bg-white/10 text-white/80 hover:text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    ‹
                  </button>
                ) : null}
                <select
                  aria-label={
                    isSong
                      ? 'Select song in fullscreen sheet'
                      : 'Select lick or drill in fullscreen sheet'
                  }
                  title={exercise.whyItSounds}
                  value={exercise.id}
                  onChange={(e) => {
                    const id = e.target.value
                    if (isSong) {
                      const found = categorySongs.find((s) => s.id === id)
                      if (found) onSelectSong(found)
                      return
                    }
                    const savedMatch = savedRiffs.find((r) => r.lick.id === id)
                    if (savedMatch && !genreLicks.some((l) => l.id === id)) {
                      onSelectSavedRiff(savedMatch)
                      return
                    }
                    if (exercise.genre) {
                      const found = genreLicks.find((l) => l.id === id)
                      if (found) onSelectLick(found)
                    } else {
                      const found = categoryDrills.find((d) => d.id === id)
                      if (found) onSelectDrill(found)
                    }
                  }}
                  className="h-7 min-w-[165px] max-w-[235px] bg-[#070d16] text-white border border-[color:var(--accent-root)]/40 rounded-lg px-2 text-[11px] font-semibold cursor-pointer truncate shrink-0"
                >
                  {isSong
                    ? categorySongs.map((song, idx) => (
                        <option
                          key={song.id}
                          value={song.id}
                          className="bg-[#0b1320] text-white"
                        >
                          {song.title} ({idx + 1}/{categorySongs.length})
                        </option>
                      ))
                    : exercise.genre
                      ? genreLicks.map((lick, idx) => (
                          <option
                            key={lick.id}
                            value={lick.id}
                            className="bg-[#0b1320] text-white"
                          >
                            {lick.title} ({idx + 1}/{genreLicks.length})
                          </option>
                        ))
                      : categoryDrills.map((drill, idx) => (
                          <option
                            key={drill.id}
                            value={drill.id}
                            className="bg-[#0b1320] text-white"
                          >
                            {drill.title} ({idx + 1}/{categoryDrills.length})
                          </option>
                        ))}
                </select>
                {currentItemCount > 1 ? (
                  <button
                    type="button"
                    onClick={() => handleCycleItem(1)}
                    aria-label={isSong ? 'Next song' : 'Next exercise'}
                    title={isSong ? 'Next song' : 'Next exercise'}
                    className="w-6 h-7 inline-flex items-center justify-center rounded-lg border border-white/14 bg-[#070d16] hover:bg-white/10 text-white/80 hover:text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    ›
                  </button>
                ) : null}
                {exercise.kind === 'lick' ? (
                  <button
                    type="button"
                    onClick={onToggleSaveRiff}
                    aria-pressed={isSavedRiff}
                    title={
                      isSavedRiff ? 'Remove from Saved Riffs' : 'Save this riff'
                    }
                    className={`h-7 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer shrink-0 whitespace-nowrap ${
                      isSavedRiff
                        ? 'border-[color:var(--accent-character)]/55 bg-[color:var(--accent-character)]/20 text-[color:var(--accent-character-glow)]'
                        : 'border-white/14 bg-white/[0.06] text-white/85 hover:text-white'
                    }`}
                  >
                    {isSavedRiff ? '★ Saved' : '☆ Save'}
                  </button>
                ) : null}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <select
              aria-label="Playback speed"
              value={speed}
              onChange={(e) =>
                onSpeedChange(Number(e.target.value) as SpeedOption)
              }
              className="h-7 bg-[#070d16] text-white text-[11px] font-mono font-semibold border border-white/14 rounded-lg px-1.5 cursor-pointer"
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
              className="h-7 bg-[#070d16] text-white text-[11px] font-medium border border-white/14 rounded-lg px-1.5 cursor-pointer"
            >
              {GUITAR_TONES.map((t) => (
                <option key={t.id} value={t.id} className="bg-[#0b1320]">
                  {t.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onToggleDrums}
              aria-pressed={drumsEnabled}
              title="Toggle built-in studio drum kit backing track"
              className={`h-7 px-2 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                drumsEnabled
                  ? 'border-[color:var(--accent-root)]/55 bg-[color:var(--accent-root)]/20 text-[#7ef0f4]'
                  : 'border-white/12 bg-white/[0.04] text-white/65 hover:text-white'
              }`}
            >
              🥁 Drums
            </button>

            {drumsEnabled ? (
              <select
                aria-label="Drum groove in fullscreen sheet"
                value={drumGroove}
                onChange={(e) =>
                  onDrumGrooveChange(e.target.value as DrumGrooveId)
                }
                className="h-7 bg-[#070d16] text-[#7ef0f4] text-[11px] font-semibold border border-[color:var(--accent-root)]/35 rounded-lg px-1.5 cursor-pointer"
              >
                {DRUM_GROOVES.map((g) => (
                  <option
                    key={g.id}
                    value={g.id}
                    className="bg-[#0b1320] text-white"
                  >
                    {g.shortLabel}
                  </option>
                ))}
              </select>
            ) : null}

            <button
              type="button"
              onClick={onToggleGuitarMuted}
              aria-pressed={guitarMuted}
              title={
                guitarMuted
                  ? 'Play-Along Mode: synth guitar muted'
                  : 'Mute synth guitar to play along over drums'
              }
              className={`h-7 px-2 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                guitarMuted
                  ? 'border-[color:var(--accent-character)]/55 bg-[color:var(--accent-character)]/20 text-[color:var(--accent-character-glow)]'
                  : 'border-white/12 bg-white/[0.04] text-white/60 hover:text-white'
              }`}
            >
              {guitarMuted ? '🔇 Gtr' : '🎸 Gtr'}
            </button>

            <button
              type="button"
              onClick={onToggleClick}
              aria-pressed={clickEnabled}
              className={`h-7 px-2 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                clickEnabled
                  ? 'border-[color:var(--accent-character)]/50 bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)]'
                  : 'border-white/12 bg-white/[0.04] text-white/60 hover:text-white'
              }`}
            >
              Click
            </button>

            <div className="inline-flex items-center h-7 rounded-lg border border-white/12 bg-[#070d16] p-0.5">
              <button
                type="button"
                onClick={onPrevStep}
                aria-label="Previous note"
                className="px-1.5 h-full text-xs font-bold text-white/80 hover:text-white hover:bg-white/10 rounded cursor-pointer"
              >
                ‹
              </button>
              <span className="px-1 text-[11px] font-mono font-semibold text-white/90 min-w-[42px] text-center select-none">
                {safeIdx + 1}/{totalSteps}
              </span>
              <button
                type="button"
                onClick={onNextStep}
                aria-label="Next note"
                className="px-1.5 h-full text-xs font-bold text-white/80 hover:text-white hover:bg-white/10 rounded cursor-pointer"
              >
                ›
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyTab}
              title="Copy ASCII Guitar TAB"
              className={`${clsBtn} !h-7 !px-2 text-[11px] cursor-pointer whitespace-nowrap`}
            >
              {copied ? 'Copied ✓' : 'Copy'}
            </button>

            <button
              type="button"
              onClick={onOpenLibrary}
              className={`${clsBtn} !h-7 !px-2 text-[11px] cursor-pointer whitespace-nowrap`}
            >
              {isSong ? 'All Songs' : 'Browse'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero engraved Guitar TAB sheet */}
      <main className="flex-1 min-h-0 overflow-y-auto px-3 pb-3">
        <div className="max-w-[1220px] mx-auto rounded-2xl border border-white/12 bg-[#070d16]/95 shadow-[0_24px_64px_rgba(0,0,0,0.55)] px-4 py-2.5">
          {/* Minimal 1-line musical context strip */}
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-white/8 text-[11px]">
            <div className="flex items-center gap-1.5 flex-wrap font-mono">
              <span className="font-semibold px-1.5 py-0.5 rounded bg-[color:var(--accent-root)]/16 text-[#7ef0f4] border border-[color:var(--accent-root)]/30">
                {exercise.root} {getScaleLabel(exercise.scale)}
              </span>
              <span
                className={`font-semibold px-1.5 py-0.5 rounded border ${
                  exercise.tuning === 'drop_d'
                    ? 'bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)] border-[color:var(--accent-character)]/35'
                    : 'bg-white/6 text-white/75 border-white/12'
                }`}
              >
                {tuningDef.shortLabel}
              </span>
              {exercise.timeSignature ? (
                <span className="font-semibold px-1.5 py-0.5 rounded bg-[color:var(--accent-character)]/16 text-[color:var(--accent-character-glow)] border border-[color:var(--accent-character)]/35">
                  {exercise.timeSignature}
                </span>
              ) : null}
              {!isSong ? (
                <select
                  aria-label="Position span in fullscreen sheet"
                  title="Stay in 1 shape, connect 2–4 positions, or span the full neck"
                  value={positionSpan}
                  onChange={(e) =>
                    onPositionSpanChange(e.target.value as PositionSpan)
                  }
                  className="bg-[#0b1320] text-[#7ef0f4] border border-white/14 rounded px-1.5 py-0.5 text-[11px] font-semibold cursor-pointer focus:outline-none focus:ring-1 focus:ring-[color:var(--accent-root)]"
                >
                  {POSITION_SPAN_OPTIONS.map((opt) => (
                    <option
                      key={opt.id}
                      value={opt.id}
                      className="bg-[#0b1320] text-white"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : exercise.composer ? (
                <span className="text-white/65 font-sans">
                  {exercise.composer}
                </span>
              ) : null}
              <span className="text-white/60">
                ♩ = <strong className="text-white/90">{effectiveBpm}</strong> ·{' '}
                {exercise.feel === 'swing' ? 'Swing' : 'Straight'}
              </span>
            </div>

            <div className="hidden sm:flex items-center gap-3 text-white/45">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#35dfe5] inline-block" />
                Root
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#fcc558] inline-block" />
                Mode
              </span>
              <span>Click any note to play · Esc to dock</span>
            </div>
          </div>

          {/* Multi-row engraved SVG systems — auto-fit horizontally to real container width */}
          <div
            ref={sheetRowsRef}
            className="w-full space-y-3 overflow-x-hidden"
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
          <div className="mt-3 pt-2 border-t border-white/8 flex items-center justify-between gap-3 flex-wrap text-[11px] text-white/50 font-mono">
            <div className="flex items-center gap-3.5 flex-wrap">
              {exercise.polyphonic ? (
                <>
                  <span>
                    <strong className="text-[#f8bc54]">p</strong> Thumb (bass)
                  </span>
                  <span>
                    <strong className="text-[#7ef0f4]">i</strong> Index
                  </span>
                  <span>
                    <strong className="text-[#7ef0f4]">m</strong> Middle
                  </span>
                  <span>
                    <strong className="text-[#7ef0f4]">a</strong> Ring
                  </span>
                  <span>
                    <strong className="text-[#f8bc54]">p+a / p+m</strong>{' '}
                    Simultaneous Pinch
                  </span>
                </>
              ) : (
                <>
                  <span>
                    <strong className="text-[#7ef0f4]">H / P</strong> Hammer /
                    Pull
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
                  <span>
                    <strong className="text-[#fcc558]">↓</strong> /{' '}
                    <strong className="text-[#7ef0f4]">↑</strong> Sweep
                  </span>
                  <span>
                    <strong className="text-white/80">⊓ / ∨</strong> Down / Up
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
