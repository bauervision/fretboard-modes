// src/components/ExerciseBar.tsx

import { useState } from 'react'
import { GUITAR_TONES, type GuitarToneId } from '../utils/audio'
import type { SavedRiffRecord } from '../utils/dailyRiff'
import { DRUM_GROOVES, type DrumGrooveId } from '../utils/drums'
import {
  TECHNIQUE_CATEGORIES,
  type CuratedLickDef,
  type ResolvedExercise,
  type SongCategoryId,
  type TechniqueCategoryId,
} from '../utils/exercises'
import { GENRE_PRESETS, type GenreId } from '../utils/genres'
import { getLicksForGenre } from '../utils/licks'
import { getSongsForCategory, SONG_CATEGORIES } from '../utils/songs'
import { formatExerciseAsAsciiTab } from '../utils/tab'
import { TabViewer } from './TabViewer'

export type SpeedOption = 0.5 | 0.75 | 1 | 1.25
export type ExerciseGroupKey =
  | `genre:${GenreId}`
  | `tech:${TechniqueCategoryId}`
  | `song:${SongCategoryId}`
  | 'daily'
  | 'saved'

const SPEED_OPTIONS: readonly SpeedOption[] = [0.5, 0.75, 1, 1.25] as const

export type ExerciseBarProps = {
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
  onOpenFullscreen: () => void
  onOpenLibrary: () => void
  onCloseExercise: () => void
  isDesktopWorkspace?: boolean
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
  onOpenFullscreen,
  onOpenLibrary,
  onCloseExercise,
  isDesktopWorkspace = false,
}: ExerciseBarProps) {
  const [tabCollapsed, setTabCollapsed] = useState(false)
  const [copied, setCopied] = useState(false)

  const totalSteps = exercise.steps.length
  const safeIdx = Math.max(0, Math.min(totalSteps - 1, activeStepIndex))
  const effectiveBpm = Math.round(exercise.bpm * speed)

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
      className={
        isDesktopWorkspace
          ? 'flex-1 min-h-0 mt-2.5 px-3.5 py-2.5 rounded-2xl fm-glass-panel flex flex-col gap-2'
          : 'shrink-0 mt-1.5 px-3 py-1.5 rounded-xl fm-glass-panel flex flex-col gap-1.5'
      }
    >
      {/* Row 1: Play/Loop, Song/Exercise Switcher (compact on desktop since Left Sidebar browses library), Speed/Tone/Drums/Fullscreen/Close */}
      <div className="shrink-0 flex items-center justify-between gap-1.5 flex-nowrap overflow-x-auto">
        {/* Left: Play + Loop + Title/Switcher */}
        <div
          className={`flex items-center gap-1.5 ${isDesktopWorkspace ? 'min-w-0 flex-1' : 'shrink-0'}`}
        >
          <div
            data-tour="play-controls"
            className="flex items-center gap-1 shrink-0"
          >
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause playback' : 'Play run'}
              title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all shrink-0 border border-[#3ce2e8]/35 bg-gradient-to-b from-[#2cd4da] to-[#1aa3a8] hover:from-[#3be1e7] hover:to-[#1fb3b8] text-[#041418] shadow-[0_0_14px_rgba(31,164,169,0.28)]"
            >
              {isPlaying ? <PauseIcon /> : <PlayIcon />}
              <span>
                {countInBeats !== null
                  ? `In ${countInBeats}`
                  : isPlaying
                    ? 'Pause'
                    : 'Play'}
              </span>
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
          </div>

          {isDesktopWorkspace ? (
            /* Clean Desktop Header: Prev/Next + Readable Title (Full Library lives in Left Sidebar) */
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {!isDailyRiff && currentItemCount > 1 ? (
                <div className="inline-flex items-center rounded-lg border border-white/12 bg-[#070d16] p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCycleItem(-1)}
                    aria-label={isSong ? 'Previous song' : 'Previous exercise'}
                    title={isSong ? 'Previous song' : 'Previous exercise'}
                    className="w-5 h-5 inline-flex items-center justify-center rounded text-white/80 hover:text-white hover:bg-white/10 text-xs font-bold cursor-pointer"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCycleItem(1)}
                    aria-label={isSong ? 'Next song' : 'Next exercise'}
                    title={isSong ? 'Next song' : 'Next exercise'}
                    className="w-5 h-5 inline-flex items-center justify-center rounded text-white/80 hover:text-white hover:bg-white/10 text-xs font-bold cursor-pointer"
                  >
                    ›
                  </button>
                </div>
              ) : null}

              <h2
                title={exercise.whyItSounds}
                className="text-sm font-bold text-white truncate min-w-0"
              >
                {exercise.title}
              </h2>

              {isDailyRiff ? (
                <button
                  type="button"
                  onClick={onRollDailyRiff}
                  title="Generate a fresh playable riff"
                  className="px-2 py-0.5 rounded-lg border border-[color:var(--accent-root)]/45 bg-[color:var(--accent-root)]/15 hover:bg-[color:var(--accent-root)]/25 text-[11px] font-semibold text-[#7ef0f4] cursor-pointer shrink-0 whitespace-nowrap"
                >
                  🎲 New
                </button>
              ) : null}

              {exercise.kind === 'lick' ? (
                <button
                  type="button"
                  onClick={onToggleSaveRiff}
                  aria-pressed={isSavedRiff}
                  title={
                    isSavedRiff
                      ? 'Remove from Saved Riffs'
                      : 'Save this riff to Favorites'
                  }
                  className={`px-2 py-0.5 rounded-lg border text-[11px] font-semibold cursor-pointer shrink-0 whitespace-nowrap transition-colors ${
                    isSavedRiff
                      ? 'border-[color:var(--accent-character)]/55 bg-[color:var(--accent-character)]/22 text-[color:var(--accent-character-glow)]'
                      : 'border-white/14 bg-white/[0.05] text-white/75 hover:text-white'
                  }`}
                >
                  {isSavedRiff ? '★ Saved' : '☆ Save'}
                </button>
              ) : null}
            </div>
          ) : (
            <>
              {/* Mobile/Compact: 1-click Daily / Genre / Songbook / Technique Switcher */}
              <select
                aria-label="Switch genre or technique category"
                title="Switch between Daily Riff, Songbook, Genre Licks, and Technique Exercises"
                value={currentGroupKey}
                onChange={(e) =>
                  onSwitchGroup(e.target.value as ExerciseGroupKey)
                }
                className={`border rounded-lg px-2 py-1 text-[11px] font-bold uppercase tracking-wide cursor-pointer focus:outline-none focus:ring-1 shrink-0 ${
                  isDailyRiff || exercise.genre
                    ? 'bg-[color:var(--accent-character)]/16 text-[color:var(--accent-character-glow)] border-[color:var(--accent-character)]/45 hover:border-[color:var(--accent-character)]/70 focus:ring-[color:var(--accent-character)]'
                    : 'bg-[color:var(--accent-root)]/18 text-[#7ef0f4] border-[color:var(--accent-root)]/45 hover:border-[color:var(--accent-root)]/70 focus:ring-[color:var(--accent-root)]'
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
                <div className="flex items-center gap-1 min-w-0">
                  <span
                    title={exercise.whyItSounds}
                    className="hidden xl:inline text-xs font-semibold text-white truncate max-w-[180px]"
                  >
                    {exercise.title}
                  </span>
                  <button
                    type="button"
                    onClick={onRollDailyRiff}
                    title="Generate a fresh playable riff"
                    className="px-2 py-1 rounded-lg border border-[color:var(--accent-root)]/45 bg-[color:var(--accent-root)]/15 hover:bg-[color:var(--accent-root)]/25 text-[11px] font-semibold text-[#7ef0f4] cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    🎲 New
                  </button>
                  <button
                    type="button"
                    onClick={onToggleSaveRiff}
                    aria-pressed={isSavedRiff}
                    title={
                      isSavedRiff
                        ? 'Remove from Saved Riffs'
                        : 'Save this riff to Favorites'
                    }
                    className={`px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer shrink-0 whitespace-nowrap transition-colors ${
                      isSavedRiff
                        ? 'border-[color:var(--accent-character)]/55 bg-[color:var(--accent-character)]/22 text-[color:var(--accent-character-glow)]'
                        : 'border-white/16 bg-white/[0.06] text-white/85 hover:text-white hover:border-white/30'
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
                      aria-label={
                        isSong ? 'Previous song' : 'Previous exercise'
                      }
                      title={isSong ? 'Previous song' : 'Previous exercise'}
                      className="w-6 h-7 inline-flex items-center justify-center rounded-lg border border-white/14 bg-[#070d16] hover:bg-white/10 text-white/80 hover:text-white text-xs font-bold cursor-pointer shrink-0 transition-colors"
                    >
                      ‹
                    </button>
                  ) : null}
                  <select
                    aria-label={isSong ? 'Select song' : 'Select lick or drill'}
                    title={exercise.whyItSounds}
                    value={exercise.id}
                    onChange={(e) => {
                      const id = e.target.value
                      if (isSong) {
                        const found = categorySongs.find((s) => s.id === id)
                        if (found) onSelectSong(found)
                        return
                      }
                      const savedMatch = savedRiffs.find(
                        (r) => r.lick.id === id,
                      )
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
                    className="min-w-[155px] sm:min-w-[190px] max-w-[215px] xl:max-w-[260px] bg-[#070d16] text-white border border-[color:var(--accent-root)]/40 hover:border-[color:var(--accent-root)]/70 rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer focus:outline-none focus:ring-1 focus:ring-[color:var(--accent-root)] truncate shrink-0"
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
                      className="w-6 h-7 inline-flex items-center justify-center rounded-lg border border-white/14 bg-[#070d16] hover:bg-white/10 text-white/80 hover:text-white text-xs font-bold cursor-pointer shrink-0 transition-colors"
                    >
                      ›
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={onOpenLibrary}
                    title={
                      isSong
                        ? 'Open full Songbook library'
                        : 'Browse all songs, licks & drills'
                    }
                    className="px-2 py-1 rounded-lg border border-white/14 bg-white/[0.06] hover:bg-white/14 text-[11px] font-semibold text-white/85 hover:text-white cursor-pointer shrink-0 whitespace-nowrap transition-colors"
                  >
                    {isSong ? 'All Songs' : 'Browse'}
                  </button>

                  {exercise.kind === 'lick' ? (
                    <button
                      type="button"
                      onClick={onToggleSaveRiff}
                      aria-pressed={isSavedRiff}
                      title={
                        isSavedRiff
                          ? 'Remove from Saved Riffs'
                          : 'Save this riff to Favorites'
                      }
                      className={`px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer shrink-0 whitespace-nowrap transition-colors ${
                        isSavedRiff
                          ? 'border-[color:var(--accent-character)]/55 bg-[color:var(--accent-character)]/22 text-[color:var(--accent-character-glow)]'
                          : 'border-white/14 bg-white/[0.05] text-white/75 hover:text-white'
                      }`}
                    >
                      {isSavedRiff ? '★ Saved' : '☆ Save'}
                    </button>
                  ) : null}
                </div>
              )}
            </>
          )}
        </div>

        {/* Right: Speed, Tone, Drums, Play-Along Mute, Stepper, Fullscreen, TAB, Close */}
        <div
          data-tour="practice-controls"
          className="flex items-center gap-1 shrink-0"
        >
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
            onClick={onToggleDrums}
            aria-pressed={drumsEnabled}
            title={
              drumsEnabled
                ? 'Disable built-in studio drum kit'
                : 'Enable built-in studio drum kit backing track'
            }
            className={`px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              drumsEnabled
                ? 'border-[color:var(--accent-root)]/55 bg-[color:var(--accent-root)]/20 text-[#7ef0f4]'
                : 'border-white/12 bg-white/[0.04] text-white/65 hover:text-white'
            }`}
          >
            🥁
            <span className={drumsEnabled ? 'hidden lg:inline' : ''}>
              {' '}
              Drums
            </span>
          </button>

          {drumsEnabled ? (
            <select
              aria-label="Drum groove"
              title="Drum backing track groove"
              value={drumGroove}
              onChange={(e) =>
                onDrumGrooveChange(e.target.value as DrumGrooveId)
              }
              className="bg-[#070d16] text-[#7ef0f4] text-[11px] font-semibold border border-[color:var(--accent-root)]/35 rounded-lg px-1.5 py-1 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[color:var(--accent-root)]"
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
                ? 'Play-Along Mode: synth guitar muted (click to unmute)'
                : 'Mute synth guitar to play along yourself over drums/TAB'
            }
            className={`px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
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
            title="Metronome click (M)"
            className={`hidden xl:inline-flex px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
              clickEnabled
                ? 'border-[color:var(--accent-character)]/50 bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)]'
                : 'border-white/12 bg-white/[0.04] text-white/55 hover:text-white/85'
            }`}
          >
            Click
          </button>

          <div className="hidden lg:inline-flex items-center rounded-lg border border-white/12 bg-[#070d16] p-0.5">
            <button
              type="button"
              onClick={onPrevStep}
              aria-label="Previous note"
              title="Previous note (←)"
              className="px-1.5 py-0.5 text-xs font-bold text-white/80 hover:text-white hover:bg-white/10 rounded cursor-pointer transition-colors"
            >
              ‹
            </button>
            <span className="px-1 text-[11px] font-mono font-semibold text-white/90 min-w-[40px] text-center select-none">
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
            className="hidden 2xl:inline-flex px-2 py-1 rounded-lg border border-white/12 bg-white/[0.05] hover:bg-white/12 text-[11px] font-medium text-white/80 cursor-pointer transition-colors"
          >
            {copied ? 'Copied ✓' : 'Copy TAB'}
          </button>

          <button
            type="button"
            onClick={onOpenFullscreen}
            title="Open Fullscreen Guitar TAB Sheet"
            className="px-2 py-1 rounded-lg border border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/14 hover:bg-[color:var(--accent-root)]/24 text-[11px] font-semibold text-[#7ef0f4] cursor-pointer transition-colors whitespace-nowrap"
          >
            ⤢<span className="hidden xl:inline"> Fullscreen</span>
          </button>

          {!isDesktopWorkspace ? (
            <button
              type="button"
              onClick={() => setTabCollapsed((v) => !v)}
              aria-expanded={!tabCollapsed}
              title={tabCollapsed ? 'Show Guitar TAB' : 'Hide Guitar TAB'}
              className="hidden lg:inline-flex px-2 py-1 rounded-lg border border-white/12 bg-white/[0.05] hover:bg-white/12 text-[11px] font-semibold text-white/80 cursor-pointer transition-colors"
            >
              {tabCollapsed ? 'Show TAB' : 'TAB ▾'}
            </button>
          ) : null}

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

      {/* Desktop Studio Info Strip: composer, time signature & musical coaching tip */}
      {isDesktopWorkspace ? (
        <div className="shrink-0 flex items-center justify-between gap-3 px-1 text-[11px] text-white/60">
          <div className="flex items-center gap-2 min-w-0">
            {exercise.composer ? (
              <span className="font-semibold text-white/85 shrink-0">
                {exercise.composer}
              </span>
            ) : null}
            {exercise.timeSignature ? (
              <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-[color:var(--accent-character)]/16 text-[color:var(--accent-character-glow)] border border-[color:var(--accent-character)]/35 shrink-0">
                {exercise.timeSignature}
              </span>
            ) : null}
            <span className="truncate" title={exercise.whyItSounds}>
              {exercise.whyItSounds}
            </span>
          </div>
          <div className="hidden xl:flex items-center gap-2.5 shrink-0 font-mono text-[10.5px] text-white/45">
            {exercise.polyphonic ? (
              <span>
                <strong className="text-[#f8bc54]">p</strong> Thumb ·{' '}
                <strong className="text-[#7ef0f4]">i m a</strong> Fingers
              </span>
            ) : (
              <span>
                <strong className="text-[#7ef0f4]">H/P</strong> Legato ·{' '}
                <strong className="text-[#f8bc54]">P.M.</strong> Mute
              </span>
            )}
            <span className="text-white/25">|</span>
            <span>Space Play · ←/→ Step · M Click</span>
          </div>
        </div>
      ) : null}

      {/* Row 2: Auto-fit Engraved 6-string Interactive Guitar TAB */}
      {!tabCollapsed ? (
        <div
          data-tour="tab-strip"
          className={
            isDesktopWorkspace ? 'flex-1 min-h-0 flex flex-col' : undefined
          }
        >
          <TabViewer
            exercise={exercise}
            activeStepIndex={safeIdx}
            isPlaying={isPlaying}
            multiRow={isDesktopWorkspace}
            onSelectStep={onSelectStep}
          />
        </div>
      ) : null}
    </div>
  )
}
