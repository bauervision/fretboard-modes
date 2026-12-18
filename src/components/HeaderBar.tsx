// src/components/HeaderBar.tsx

import { ScaleControls } from './ScaleControls'
import type { KeyName } from '../utils/keys'
import { TUNING_LIST, type TuningId } from '../utils/music'
import { POSITION_SPAN_OPTIONS, type PositionSpan } from '../utils/patterns'
import type { ScaleKey } from '../utils/scales'

export type HeaderBarProps = {
  focusMode: boolean

  root: KeyName
  scale: ScaleKey
  tuning: TuningId
  onRootChange: (k: KeyName) => void
  onScaleChange: (s: ScaleKey) => void
  onTuningChange: (t: TuningId) => void

  modeLabel: string

  patternEnabled: boolean
  positionLabel: string
  positionSpan: PositionSpan
  onPositionSpanChange: (span: PositionSpan) => void

  canShift: boolean
  onLower: () => void
  onRaise: () => void

  onOpenSettings: () => void
  onOpenExercises: () => void
  onOpenGuide: () => void
  hasActiveExercise: boolean
  jamDrummerOpen?: boolean
  jamDrummerActive?: boolean
  onToggleJamDrummer?: () => void
  onGoHome: () => void

  onEnterFocus: () => void
  onExitFocus: () => void

  btUrl: string | null
  drumJamPlaying?: boolean
  onOpenBackingTrack: () => void

  hasBtForKey?: (k: KeyName) => boolean

  clsPanel: string
  clsChip: string
  clsBtn: string
  clsBtnPrimary: string
}

function iconBtnClass(base: string) {
  return `${base} inline-flex items-center justify-center px-1.5 lg:px-2.5 py-2 cursor-pointer disabled:cursor-not-allowed`
}

function StageToggleIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M15 3h6v6" />
      <path d="M9 21H3v-6" />
      <path d="m21 3-7 7" />
      <path d="m3 21 7-7" />
    </svg>
  )
}

function HomeIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5" />
    </svg>
  )
}

function MusicNoteIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  )
}

function ChevronLeftIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  )
}

function ChevronRightIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  )
}

function HelpGuideIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </svg>
  )
}

function SettingsIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

function TuningToggle({
  tuning,
  onChange,
}: {
  tuning: TuningId
  onChange: (t: TuningId) => void
}) {
  return (
    <div className="flex flex-col shrink-0">
      <span className="mb-0.5 text-[10px] font-semibold uppercase tracking-widest text-white/45">
        Tuning
      </span>
      <div
        className="inline-flex items-center rounded-xl border border-white/12 bg-[#070d16] p-0.5"
        role="group"
        aria-label="Guitar tuning"
      >
        {TUNING_LIST.map((t) => {
          const active = tuning === t.id
          const isDropD = t.id === 'drop_d'
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange(t.id)}
              aria-pressed={active}
              title={t.label}
              className={`px-2 py-1 rounded-[9px] text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                active
                  ? isDropD
                    ? 'bg-[color:var(--accent-character)]/22 text-[color:var(--accent-character-glow)] border border-[color:var(--accent-character)]/45 shadow-[0_0_12px_rgba(242,165,65,0.2)]'
                    : 'bg-[color:var(--accent-root)]/22 text-[#7ef0f4] border border-[color:var(--accent-root)]/40'
                  : 'text-white/55 hover:text-white/85 border border-transparent'
              }`}
            >
              {t.shortLabel}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function HeaderBar({
  focusMode,
  root,
  scale,
  tuning,
  onRootChange,
  onScaleChange,
  onTuningChange,
  modeLabel,
  patternEnabled,
  positionLabel,
  positionSpan,
  onPositionSpanChange,
  canShift,
  onLower,
  onRaise,
  onOpenSettings,
  onOpenExercises,
  onOpenGuide,
  hasActiveExercise,
  jamDrummerOpen = false,
  jamDrummerActive = false,
  onToggleJamDrummer,
  onGoHome,
  onEnterFocus,
  onExitFocus,
  btUrl,
  drumJamPlaying = false,
  onOpenBackingTrack,
  hasBtForKey,
  clsPanel,
  clsBtn,
  clsBtnPrimary,
}: HeaderBarProps) {
  const btTitle = drumJamPlaying
    ? 'Studio drums playing — click to adjust groove/BPM or stop'
    : btUrl
      ? 'Open built-in drum kit & backing tracks'
      : 'Open built-in studio drum kit'
  const isFullNeck =
    positionSpan === 'full' || (!patternEnabled && !hasActiveExercise)
  const clsIconBtn = iconBtnClass(clsBtn)

  const positionStepper = (
    <div className="inline-flex items-center rounded-xl border border-white/12 bg-[#070d16]/90 p-0.5 shadow-inner shrink-0">
      {!isFullNeck ? (
        <>
          <button
            type="button"
            onClick={onLower}
            disabled={!canShift}
            className="inline-flex items-center justify-center w-6 h-7 rounded-[8px] text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            title="Lower position"
            aria-label="Lower position"
          >
            <ChevronLeftIcon />
          </button>

          <div
            className="px-1 text-[11px] font-mono font-semibold tracking-tight text-white/90 min-w-[38px] text-center select-none"
            title={`Active scale position (${positionLabel})`}
          >
            {positionLabel}
          </div>

          <button
            type="button"
            onClick={onRaise}
            disabled={!canShift}
            className="inline-flex items-center justify-center w-6 h-7 rounded-[8px] text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            title="Raise position"
            aria-label="Raise position"
          >
            <ChevronRightIcon />
          </button>

          <div className="h-4 w-px bg-white/12 mx-0.5 shrink-0" />
        </>
      ) : null}

      <select
        aria-label="Position span across fretboard"
        title="Stay in 1 shape, connect 2–4 positions, or span the full neck"
        value={positionSpan}
        onChange={(e) => onPositionSpanChange(e.target.value as PositionSpan)}
        className={`h-7 rounded-[8px] px-1.5 text-[11px] font-semibold cursor-pointer focus:outline-none focus:ring-1 focus:ring-[color:var(--accent-root)] ${
          positionSpan === 'full'
            ? 'bg-[color:var(--accent-character)]/16 text-[color:var(--accent-character-glow)]'
            : positionSpan !== '1'
              ? 'bg-[color:var(--accent-root)]/18 text-[#7ef0f4]'
              : 'bg-transparent text-white/80 hover:text-white'
        }`}
      >
        {POSITION_SPAN_OPTIONS.map((opt) => (
          <option
            key={opt.id}
            value={opt.id}
            className="bg-[#0b1320] text-white font-medium"
          >
            {opt.shortLabel}
          </option>
        ))}
      </select>
    </div>
  )

  if (!focusMode) {
    return (
      <header className={`${clsPanel} shrink-0 px-2.5 py-2`}>
        <div className="flex items-center justify-between gap-1.5 whitespace-nowrap overflow-x-auto">
          {/* LEFT: brand emblem (Home) + key/scale + tuning + BT */}
          <div className="flex items-end gap-1.5 shrink-0">
            <button
              type="button"
              data-tour="home-btn"
              onClick={onGoHome}
              title="Back to Home"
              aria-label="Back to Home"
              className="group self-center inline-flex items-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.06] hover:bg-[color:var(--accent-root)]/16 hover:border-[color:var(--accent-root)]/55 text-white/85 hover:text-[#7ef0f4] px-2 py-2 mr-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] cursor-pointer transition-all shrink-0"
            >
              <HomeIcon />
              <span className="hidden xl:inline text-xs font-semibold tracking-tight">
                Home
              </span>
            </button>

            {jamDrummerOpen && onToggleJamDrummer ? (
              <button
                type="button"
                onClick={onToggleJamDrummer}
                title="Back to Fullscreen Jam Stage"
                className={`self-center inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                  jamDrummerActive
                    ? 'border-[color:var(--accent-root-glow)]/70 bg-[color:var(--accent-root)]/22 text-[#8ef5f8] shadow-[0_0_14px_rgba(40,211,217,0.28)]'
                    : 'border-[color:var(--accent-root)]/50 bg-[color:var(--accent-root)]/14 hover:bg-[color:var(--accent-root)]/24 text-[#7ef0f4]'
                }`}
              >
                <StageToggleIcon />
                <span>Stage</span>
              </button>
            ) : null}

            <div
              data-tour="key-scale-tuning"
              className="flex items-end gap-1.5 shrink-0"
            >
              <ScaleControls
                root={root}
                scale={scale}
                onRootChange={onRootChange}
                onScaleChange={onScaleChange}
                compact
                hasBtForKey={hasBtForKey}
              />

              <TuningToggle tuning={tuning} onChange={onTuningChange} />

              <button
                type="button"
                onClick={onOpenBackingTrack}
                className={`${clsIconBtn} ${
                  drumJamPlaying
                    ? '!border-[color:var(--accent-root)]/70 !bg-[color:var(--accent-root)]/20 !text-[#7ef0f4] shadow-[0_0_12px_rgba(40,211,217,0.3)]'
                    : ''
                }`}
                title={btTitle}
                aria-label="Open drum kit and backing tracks"
              >
                <MusicNoteIcon />
              </button>
            </div>
          </div>

          {/* CENTER: unified position stepper & span selector */}
          <div className="flex-1 flex items-center justify-center shrink-0">
            <div data-tour="position-span" className="inline-flex">
              {positionStepper}
            </div>
          </div>

          {/* RIGHT: licks/drills + guide + settings + focus */}
          <div
            data-tour="licks-and-tools"
            className="flex items-center gap-1 lg:gap-1.5 shrink-0"
          >
            {onToggleJamDrummer && !jamDrummerOpen ? (
              <button
                type="button"
                onClick={onToggleJamDrummer}
                className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded-xl border text-[11px] lg:text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                  jamDrummerActive
                    ? 'border-[color:var(--accent-root-glow)]/70 bg-[color:var(--accent-root)]/22 text-[#8ef5f8] shadow-[0_0_14px_rgba(40,211,217,0.28)]'
                    : 'border-white/12 bg-white/[0.06] hover:bg-white/[0.12] hover:border-white/22 text-white/90'
                }`}
                title="Open Virtual Drummer Jam Track (Intro, Verse, Pre-Chorus, Chorus & fills)"
              >
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full ${
                    jamDrummerActive
                      ? 'bg-[#28d3d9] animate-pulse'
                      : 'bg-[color:var(--accent-character-glow)]'
                  }`}
                />
                <span>Jam Track</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={onOpenExercises}
              className={`px-2 py-1.5 rounded-xl border text-[11px] lg:text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                hasActiveExercise
                  ? 'border-[color:var(--accent-character)]/55 bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)] hover:bg-[color:var(--accent-character)]/26'
                  : 'border-white/12 bg-white/[0.06] hover:bg-white/[0.12] hover:border-white/22 text-white/90'
              }`}
              title="Browse Songbook, Fingerstyle, Genre Licks & Drills"
            >
              Songs &amp; Licks
            </button>

            <button
              type="button"
              onClick={onOpenGuide}
              className={clsIconBtn}
              title="Quick-Start Guide & Fretboard Legend"
              aria-label="Open Quick-Start Guide"
            >
              <HelpGuideIcon />
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className={clsIconBtn}
              title="Settings"
              aria-label="Settings"
            >
              <SettingsIcon />
            </button>

            <button
              type="button"
              onClick={onEnterFocus}
              title="Focus Mode: hide menus for a bigger fretboard"
              className={`${clsBtnPrimary} !px-2.5 text-xs cursor-pointer`}
            >
              Focus
            </button>
          </div>
        </div>
      </header>
    )
  }

  // Focus mode
  return (
    <header className={`${clsPanel} px-3 py-1.5`}>
      <div className="flex items-center whitespace-nowrap">
        {/* LEFT: mode label + tuning badge + BT */}
        <div className="min-w-[280px] flex items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#070d16]/80 px-3 py-1">
            <span className="text-sm font-semibold tracking-wide text-white/95">
              {modeLabel}
            </span>
            {tuning === 'drop_d' ? (
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-[color:var(--accent-character)]/20 text-[color:var(--accent-character-glow)] border border-[color:var(--accent-character)]/40">
                Drop D
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onOpenBackingTrack}
            className={`${clsIconBtn} ${
              drumJamPlaying
                ? '!border-[color:var(--accent-root)]/70 !bg-[color:var(--accent-root)]/20 !text-[#7ef0f4]'
                : ''
            }`}
            title={btTitle}
            aria-label="Open drum kit and backing tracks"
          >
            <MusicNoteIcon />
          </button>
        </div>

        {/* CENTER: arrows + position */}
        <div className="flex-1 flex items-center justify-center">
          {positionStepper}
        </div>

        {/* RIGHT: exit */}
        <div className="min-w-[180px] flex justify-end">
          <button
            type="button"
            onClick={onExitFocus}
            className={`${clsBtnPrimary} cursor-pointer`}
          >
            Exit Focus
          </button>
        </div>
      </div>
    </header>
  )
}
