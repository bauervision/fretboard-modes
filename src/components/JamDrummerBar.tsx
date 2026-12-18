// src/components/JamDrummerBar.tsx
//
// Ultra-slim 1-row Studio Mini Jam Bar + Stage Countdown Overlay.
// Keeps >80% vertical height for the interactive fretboard even on landscape phones,
// while showing active section, beat lights, fill cue, discreet bottom meter, and
// a 1-tap button to expand into the Fullscreen Jam Stage.

import { GENRE_PRESETS, type GenreId } from '../utils/genres'
import {
  getJamSong,
  type JamPlaybackSnapshot,
  type JamSectionRole,
} from '../utils/jamTracks'

export type JamDrummerBarProps = {
  snapshot: JamPlaybackSnapshot
  isDesktopWorkspace?: boolean
  onTogglePlay: () => void
  onGenreChange: (genreId: GenreId) => void
  onBpmChange: (bpm: number) => void
  onToggleBass: () => void
  onToggleLoopSection?: () => void
  onMatchNeckToGenre?: (genreId: GenreId) => void
  onSelectSection: (index: number) => void
  onOpenStage: () => void
  onClose: () => void
  clsBtn: string
}

function getRoleColor(role: JamSectionRole): string {
  switch (role) {
    case 'intro':
    case 'outro':
      return '#28d3d9'
    case 'prechorus':
      return '#f2a541'
    case 'chorus':
    case 'solo':
      return '#fbbf49'
    case 'breakdown':
      return '#f43f5e'
    case 'verse':
    default:
      return '#1fa4a9'
  }
}

function getRoleBadgeClass(role: JamSectionRole): string {
  switch (role) {
    case 'intro':
    case 'outro':
      return 'border-[#3ce2e8]/50 bg-[#1fa4a9]/20 text-[#8ef5f8]'
    case 'prechorus':
      return 'border-[#f2a541]/55 bg-[#f2a541]/20 text-[#ffd080]'
    case 'chorus':
    case 'solo':
      return 'border-[#fbbf49]/65 bg-[#f2a541]/26 text-[#ffe29e]'
    case 'breakdown':
      return 'border-rose-400/65 bg-rose-500/24 text-rose-200'
    case 'verse':
    default:
      return 'border-[color:var(--accent-root)]/55 bg-[color:var(--accent-root)]/22 text-[#7ef0f4]'
  }
}

function PlayIcon() {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M6 4l15 8-15 8V4z" />
    </svg>
  )
}

function StopIcon() {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect x="5" y="5" width="14" height="14" rx="2" />
    </svg>
  )
}

function ExpandStageIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 3h6v6" />
      <path d="M9 21H3v-6" />
      <path d="m21 3-7 7" />
      <path d="m3 21 7-7" />
    </svg>
  )
}

/**
 * Large translucent on-screen 5-4-3-2-1 countdown badge rendered over the fretboard
 * when playback starts while viewing the Studio neck.
 */
export function JamCountdownOverlay({
  snapshot,
}: {
  snapshot: JamPlaybackSnapshot
}) {
  if (snapshot.status !== 'countdown' || snapshot.countdownNumber === null) {
    return null
  }

  const song = getJamSong(snapshot.genreId)
  const genrePreset = GENRE_PRESETS.find((g) => g.id === snapshot.genreId)
  const isFinalBeat = snapshot.countdownNumber === 1

  return (
    <div
      role="status"
      aria-live="assertive"
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center pb-14"
    >
      <div
        className={`flex flex-col items-center rounded-3xl border px-9 py-5 backdrop-blur-md transition-transform duration-150 ${
          isFinalBeat
            ? 'border-[color:var(--accent-character-glow)]/85 bg-[#091220]/90 shadow-[0_0_60px_rgba(251,191,73,0.4)] scale-105'
            : 'border-[color:var(--accent-root-glow)]/70 bg-[#08101d]/88 shadow-[0_0_52px_rgba(40,211,217,0.32)]'
        }`}
      >
        <span className="text-[11px] font-bold uppercase tracking-[0.26em] text-white/65">
          Get Ready · {genrePreset?.name ?? song.title} · {snapshot.bpm} BPM
        </span>

        <div
          key={snapshot.countdownNumber}
          className={`mt-1 text-7xl sm:text-8xl font-mono font-black leading-none tracking-tight ${
            isFinalBeat
              ? 'text-[color:var(--accent-character-glow)] drop-shadow-[0_0_24px_rgba(251,191,73,0.65)]'
              : 'text-[#8ef6fa] drop-shadow-[0_0_22px_rgba(40,211,217,0.55)]'
          }`}
        >
          {snapshot.countdownNumber}
        </div>

        <div className="mt-1.5 text-xs font-semibold text-white/80">
          <span className="font-mono text-[#7ef0f4]">
            NEXT: {snapshot.sectionName.toUpperCase()} (
            {snapshot.totalBarsInSection} bars)
          </span>
        </div>
      </div>
    </div>
  )
}

export function JamDrummerBar({
  snapshot,
  isDesktopWorkspace = false,
  onTogglePlay,
  onGenreChange,
  onBpmChange,
  onToggleBass,
  onToggleLoopSection,
  onMatchNeckToGenre,
  onSelectSection,
  onOpenStage,
  onClose,
  clsBtn,
}: JamDrummerBarProps) {
  const song = getJamSong(snapshot.genreId)
  const isPlaying = snapshot.status === 'playing'
  const isPaused = snapshot.status === 'paused'
  const isCountdown = snapshot.status === 'countdown'

  const isUrgentChange =
    isPlaying &&
    snapshot.nextSectionName !== null &&
    snapshot.barsRemainingInSection === 1 &&
    (!snapshot.loopSection || snapshot.queuedSectionIndex !== null)

  if (isDesktopWorkspace) {
    return (
      <section
        aria-label="Desktop Virtual Drummer Arrangement Console"
        className="shrink-0 mt-2.5 fm-glass-panel rounded-2xl px-3.5 py-2.5 flex flex-col gap-2.5"
      >
        {/* Top DAW Transport Row */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                isPlaying || isCountdown
                  ? 'border-rose-400/65 bg-rose-500/24 text-rose-100'
                  : 'border-[#3ce2e8]/45 bg-gradient-to-b from-[#2cd4da] to-[#1aa3a8] text-[#041418]'
              }`}
            >
              {isPlaying || isCountdown ? <StopIcon /> : <PlayIcon />}
              <span>
                {isCountdown
                  ? `Count ${snapshot.countdownNumber}`
                  : isPlaying
                    ? 'Pause'
                    : isPaused
                      ? 'Resume'
                      : 'Play Jam'}
              </span>
            </button>

            <select
              aria-label="Virtual drummer genre"
              value={snapshot.genreId}
              onChange={(e) => onGenreChange(e.target.value as GenreId)}
              className="rounded-lg border border-white/14 bg-[#070d16]/90 px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer focus:outline-none"
            >
              {GENRE_PRESETS.map((g) => (
                <option key={g.id} value={g.id} className="bg-[#0b1320]">
                  {g.name}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#070d16]/90 px-2.5 py-1">
              <span className="font-mono text-xs font-bold text-white min-w-[54px] text-center">
                {snapshot.bpm} BPM
              </span>
              <input
                type="range"
                aria-label="Virtual drummer BPM slider"
                min={song.minBpm}
                max={song.maxBpm}
                step={1}
                value={snapshot.bpm}
                onChange={(e) => onBpmChange(Number(e.target.value))}
                className="w-28 xl:w-36 accent-[color:var(--accent-root)] cursor-pointer"
              />
            </div>

            {onMatchNeckToGenre ? (
              <button
                type="button"
                onClick={() => onMatchNeckToGenre(snapshot.genreId)}
                title="Sync fretboard key, scale & tuning to this drum genre"
                className="px-2.5 py-1.5 rounded-lg border border-[color:var(--accent-character)]/40 bg-[color:var(--accent-character)]/12 hover:bg-[color:var(--accent-character)]/22 text-[11px] font-semibold text-[color:var(--accent-character-glow)] cursor-pointer transition-colors"
              >
                Sync Neck
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider ${getRoleBadgeClass(snapshot.sectionRole)}`}
            >
              {snapshot.sectionName} · Bar {snapshot.barInSection}/
              {snapshot.totalBarsInSection}
            </span>

            <div
              className="inline-flex items-center gap-1.5"
              aria-label={`Beat ${snapshot.beatInBar} of 4`}
            >
              {[1, 2, 3, 4].map((b) => {
                const lit = isPlaying && snapshot.beatInBar === b
                return (
                  <span
                    key={b}
                    className={`w-2.5 h-2.5 rounded-full transition-all ${
                      lit
                        ? snapshot.isFillBar
                          ? 'bg-[color:var(--accent-character-glow)] scale-125'
                          : b === 1
                            ? 'bg-[#28d3d9] scale-125'
                            : 'bg-white'
                        : 'bg-white/20'
                    }`}
                  />
                )
              })}
            </div>

            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-md border ${
                isUrgentChange
                  ? 'border-[color:var(--accent-character-glow)] bg-[color:var(--accent-character)]/28 text-[#ffe29e] animate-pulse'
                  : 'border-white/10 bg-white/[0.04] text-white/70'
              }`}
            >
              {isUrgentChange
                ? `FILL → ${snapshot.nextSectionName}`
                : `Up Next: ${snapshot.nextSectionName ?? 'End'}`}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {onToggleLoopSection ? (
              <button
                type="button"
                onClick={onToggleLoopSection}
                aria-pressed={snapshot.loopSection}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  snapshot.loopSection
                    ? 'border-[color:var(--accent-character)]/60 bg-[color:var(--accent-character)]/20 text-[color:var(--accent-character-glow)]'
                    : 'border-white/12 bg-white/[0.05] text-white/65 hover:text-white'
                }`}
              >
                {snapshot.loopSection ? '↻ Looping Part' : '↻ Loop Part'}
              </button>
            ) : null}

            <button
              type="button"
              onClick={onToggleBass}
              aria-pressed={snapshot.bassEnabled}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                snapshot.bassEnabled
                  ? 'border-[color:var(--accent-root)]/55 bg-[color:var(--accent-root)]/18 text-[#8ef5f8]'
                  : 'border-white/12 bg-white/[0.05] text-white/60 hover:text-white'
              }`}
            >
              Bass{' '}
              {snapshot.bassEnabled
                ? (snapshot.currentBassNote ?? 'ON')
                : 'OFF'}
            </button>

            <button
              type="button"
              onClick={onOpenStage}
              title="Expand to Fullscreen Visual Jam Stage"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[color:var(--accent-root)]/55 bg-[color:var(--accent-root)]/18 hover:bg-[color:var(--accent-root)]/28 text-xs font-bold text-[#8ef5f8] transition-colors cursor-pointer"
            >
              <ExpandStageIcon />
              <span>Fullscreen Stage</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Virtual Drummer"
              title="Close Virtual Drummer"
              className={`${clsBtn} !px-2 !py-1.5 text-xs cursor-pointer`}
            >
              ✕
            </button>
          </div>
        </div>

        {/* DAW Arrangement Section Timeline Blocks */}
        <div className="flex items-stretch gap-1.5">
          {song.sections.map((sec, idx) => {
            const isCurrent = idx === snapshot.sectionIndex
            const isPast =
              (isPlaying || isPaused) && idx < snapshot.sectionIndex
            const isQueued = idx === snapshot.queuedSectionIndex
            const color = getRoleColor(sec.role)
            const fillPct = isCurrent
              ? isPlaying || isPaused
                ? Math.min(
                    100,
                    Math.round(
                      (((snapshot.barInSection - 1) * 4 + snapshot.beatInBar) /
                        (sec.bars * 4)) *
                        100,
                    ),
                  )
                : 15
              : isPast
                ? 100
                : 0

            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onSelectSection(idx)}
                style={{ flexGrow: sec.bars }}
                title={`Jump to ${sec.name} (${sec.bars} bars)`}
                className={`relative rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer overflow-hidden flex flex-col justify-between gap-1 ${
                  isCurrent
                    ? 'border-[color:var(--accent-root)]/70 bg-[color:var(--accent-root)]/14 shadow-[0_0_16px_rgba(40,211,217,0.16)]'
                    : isQueued
                      ? 'border-[color:var(--accent-character)]/70 bg-[color:var(--accent-character)]/14'
                      : 'border-white/10 bg-[#070d16]/75 hover:border-white/25 hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider truncate ${
                      isCurrent ? 'text-white' : 'text-white/75'
                    }`}
                  >
                    {sec.name}
                  </span>
                  <span className="text-[10px] font-mono text-white/45 shrink-0">
                    {sec.bars}b
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{
                      width: `${fillPct}%`,
                      backgroundColor: isQueued ? '#fbbf49' : color,
                      opacity: isPast ? 0.5 : 1,
                    }}
                  />
                </div>
              </button>
            )
          })}
        </div>
      </section>
    )
  }

  return (
    <section
      aria-label="Virtual Drummer Mini Bar"
      className="shrink-0 mt-1.5 fm-glass-panel rounded-xl px-2.5 pt-1.5 pb-1 flex flex-col gap-1.5"
    >
      {/* SINGLE ULTRA-SLIM CONTROL & TELEPROMPTER ROW */}
      <div className="flex items-center justify-between gap-2 whitespace-nowrap overflow-x-auto">
        {/* Left: Play/Stop + Genre + BPM */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onTogglePlay}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
              isPlaying || isCountdown
                ? 'border-rose-400/65 bg-rose-500/24 text-rose-100'
                : 'border-[#3ce2e8]/45 bg-gradient-to-b from-[#2cd4da] to-[#1aa3a8] text-[#041418]'
            }`}
            title={
              isPlaying
                ? 'Pause Jam (Space)'
                : isPaused
                  ? 'Resume Jam (Space)'
                  : 'Start Jam (Space)'
            }
          >
            {isPlaying || isCountdown ? <StopIcon /> : <PlayIcon />}
            <span>
              {isCountdown
                ? `Count ${snapshot.countdownNumber}`
                : isPlaying
                  ? 'Pause'
                  : isPaused
                    ? 'Resume'
                    : 'Play'}
            </span>
          </button>

          <select
            aria-label="Virtual drummer genre"
            value={snapshot.genreId}
            onChange={(e) => onGenreChange(e.target.value as GenreId)}
            className="rounded-lg border border-white/14 bg-[#070d16]/90 px-2 py-1 text-[11px] font-semibold text-white cursor-pointer focus:outline-none"
          >
            {GENRE_PRESETS.map((g) => (
              <option key={g.id} value={g.id} className="bg-[#0b1320]">
                {g.name}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#070d16]/90 px-2 py-0.5">
            <span className="font-mono text-[11px] font-bold text-white min-w-[46px] text-center">
              {snapshot.bpm} BPM
            </span>
            <input
              type="range"
              aria-label="Virtual drummer BPM slider"
              min={song.minBpm}
              max={song.maxBpm}
              step={1}
              value={snapshot.bpm}
              onChange={(e) => onBpmChange(Number(e.target.value))}
              className="w-20 sm:w-24 accent-[color:var(--accent-root)] cursor-pointer"
            />
          </div>
        </div>

        {/* Center: Live Section + Bar/Beat + Upcoming Change Cue */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider ${getRoleBadgeClass(snapshot.sectionRole)}`}
          >
            {snapshot.sectionName}
          </span>

          <span className="font-mono text-[11px] font-bold text-white/85">
            {snapshot.barInSection}/{snapshot.totalBarsInSection}
          </span>

          <div
            className="inline-flex items-center gap-1"
            aria-label={`Beat ${snapshot.beatInBar} of 4`}
          >
            {[1, 2, 3, 4].map((b) => {
              const lit = isPlaying && snapshot.beatInBar === b
              return (
                <span
                  key={b}
                  className={`w-2 h-2 rounded-full transition-all ${
                    lit
                      ? snapshot.isFillBar
                        ? 'bg-[color:var(--accent-character-glow)] scale-125'
                        : b === 1
                          ? 'bg-[#28d3d9] scale-125'
                          : 'bg-white'
                      : 'bg-white/20'
                  }`}
                />
              )
            })}
          </div>

          <span
            className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
              isUrgentChange
                ? 'border-[color:var(--accent-character-glow)] bg-[color:var(--accent-character)]/28 text-[#ffe29e] animate-pulse'
                : 'border-white/10 bg-white/[0.04] text-white/65'
            }`}
          >
            {isUrgentChange
              ? `FILL → ${snapshot.nextSectionName}`
              : `Next: ${snapshot.nextSectionName ?? 'End'}`}
          </span>
        </div>

        {/* Right: Bass toggle + Expand to Fullscreen Stage + Close */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleBass}
            aria-pressed={snapshot.bassEnabled}
            className={`hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
              snapshot.bassEnabled
                ? 'border-[color:var(--accent-root)]/55 bg-[color:var(--accent-root)]/18 text-[#8ef5f8]'
                : 'border-white/12 bg-white/[0.05] text-white/55'
            }`}
          >
            Bass{' '}
            {snapshot.bassEnabled ? (snapshot.currentBassNote ?? 'ON') : 'OFF'}
          </button>

          <button
            type="button"
            onClick={onOpenStage}
            title="Expand to Fullscreen Visual Jam Stage"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[color:var(--accent-root)]/55 bg-[color:var(--accent-root)]/18 hover:bg-[color:var(--accent-root)]/28 text-[11px] font-bold text-[#8ef5f8] transition-colors cursor-pointer"
          >
            <ExpandStageIcon />
            <span>Stage</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Virtual Drummer"
            title="Close Virtual Drummer"
            className={`${clsBtn} !px-1.5 !py-1 text-[11px] cursor-pointer`}
          >
            ✕
          </button>
        </div>
      </div>

      {/* DISCREET THIN SEGMENTED SECTION METER ALONG THE BOTTOM */}
      <div className="flex items-center gap-1">
        {song.sections.map((sec, idx) => {
          const isCurrent = idx === snapshot.sectionIndex
          const isPast = (isPlaying || isPaused) && idx < snapshot.sectionIndex
          const isQueued = idx === snapshot.queuedSectionIndex
          const color = getRoleColor(sec.role)
          const fillPct = isCurrent
            ? isPlaying || isPaused
              ? Math.min(
                  100,
                  Math.round(
                    (((snapshot.barInSection - 1) * 4 + snapshot.beatInBar) /
                      (sec.bars * 4)) *
                      100,
                  ),
                )
              : 18
            : isPast
              ? 100
              : 0

          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onSelectSection(idx)}
              style={{ flexGrow: sec.bars }}
              title={`${sec.name} (${sec.bars} bars)`}
              className="group relative h-1.5 rounded-full overflow-hidden bg-white/12 cursor-pointer focus-visible:outline-none"
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 rounded-full transition-all duration-150"
                style={{
                  width: `${fillPct}%`,
                  backgroundColor: isQueued ? '#fbbf49' : color,
                  opacity: isPast ? 0.45 : 1,
                }}
              />
            </button>
          )
        })}
      </div>
    </section>
  )
}
