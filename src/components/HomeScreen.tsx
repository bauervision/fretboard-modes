// src/components/HomeScreen.tsx

import { useRef, useState } from 'react'
import type { PwaInstallController } from '../hooks/usePwaInstall'
import type { DailyJamBundle } from '../utils/dailyJam'
import type { DailyRiffBundle } from '../utils/dailyRiff'
import {
  CORE_MODE_CARDS,
  GENRE_PRESETS,
  type GenreId,
  type GenrePreset,
} from '../utils/genres'
import type { SongCategoryId, TechniqueCategoryId } from '../utils/exercises'
import { KEYS, type KeyName } from '../utils/keys'
import { getTuningDef, type TuningId } from '../utils/music'
import { getScaleLabel, type ScaleKey } from '../utils/scales'
import { getSongsForCategory, RESOLVED_SONGS } from '../utils/songs'
import { PwaInstallBanner } from './PwaInstallBanner'

export type HomeLaunchConfig = {
  root: KeyName
  scale: ScaleKey
  tuning: TuningId
  genreId?: GenreId
  techniqueCategory?: TechniqueCategoryId
  dailyRiff?: DailyRiffBundle
}

export type HomeScreenProps = {
  savedRoot: KeyName
  savedScale: ScaleKey
  savedTuning: TuningId
  dailyRiff: DailyRiffBundle
  dailyJam: DailyJamBundle
  savedRiffsCount: number
  pwaInstall: PwaInstallController
  onResumeStudio: () => void
  onLaunchPreset: (config: HomeLaunchConfig) => void
  onStartBeginner: () => void
  onOpenChords: () => void
  onOpenTranscribe: () => void
  onOpenLessons: () => void
  onOpenSongbook: () => void
  onLaunchSongCategory: (category: SongCategoryId) => void
  onStartJamOut: () => void
  onOpenSavedRiffs: () => void
  onOpenGuide: () => void
}

function ArrowRightIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="transition-transform duration-150 group-hover:translate-x-0.5 shrink-0"
    >
      <path d="M5 12h14" />
      <path d="m13 5 7 7-7 7" />
    </svg>
  )
}

function ArrowDownIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M12 5v14" />
      <path d="m19 12-7 7-7-7" />
    </svg>
  )
}

function CompassIcon() {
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
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </svg>
  )
}

function SparklesIcon() {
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
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
    </svg>
  )
}

function BookOpenIcon() {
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
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  )
}

function DrumJamIcon() {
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

function ChordsGridIcon() {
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
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18" />
      <path d="M3 15h18" />
      <path d="M9 4v16" />
      <path d="M15 4v16" />
    </svg>
  )
}

function StudioSlidersIcon() {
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
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
      <circle cx="9" cy="6" r="2" fill="currentColor" />
      <circle cx="15" cy="12" r="2" fill="currentColor" />
      <circle cx="11" cy="18" r="2" fill="currentColor" />
    </svg>
  )
}

export function HomeScreen({
  savedRoot,
  savedScale,
  savedTuning,
  dailyRiff,
  dailyJam,
  savedRiffsCount,
  pwaInstall,
  onResumeStudio,
  onLaunchPreset,
  onStartBeginner,
  onOpenChords,
  onOpenTranscribe,
  onOpenLessons,
  onOpenSongbook,
  onLaunchSongCategory,
  onStartJamOut,
  onOpenSavedRiffs,
  onOpenGuide,
}: HomeScreenProps) {
  const [quickKey, setQuickKey] = useState<KeyName | 'auto'>('auto')
  const genresSectionRef = useRef<HTMLElement>(null)

  const savedTuningDef = getTuningDef(savedTuning)
  const savedSummary = `${savedRoot} ${getScaleLabel(savedScale)} · ${savedTuningDef.shortLabel}`
  const dailyRoot = quickKey === 'auto' ? dailyRiff.recommendedRoot : quickKey

  function handleGenreClick(preset: GenrePreset) {
    const resolvedKey = quickKey === 'auto' ? preset.defaultKey : quickKey
    onLaunchPreset({
      root: resolvedKey,
      scale: preset.scale,
      tuning: preset.tuning,
      genreId: preset.id,
    })
  }

  function handleModeClick(scale: ScaleKey) {
    const resolvedKey = quickKey === 'auto' ? savedRoot : quickKey
    onLaunchPreset({
      root: resolvedKey,
      scale,
      tuning: savedTuning,
    })
  }

  return (
    <div className="h-screen overflow-y-auto fm-studio-bg text-white">
      <div className="min-h-full w-full max-w-[1380px] mx-auto px-4 sm:px-5 py-2.5 flex flex-col justify-between gap-2.5">
        {/* TOP HERO HEADER + OPTIONAL PWA INSTALL BANNER */}
        <div className="shrink-0 flex flex-col gap-2">
          <header className="shrink-0 fm-glass-panel rounded-2xl px-3.5 py-1.5 sm:py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl overflow-hidden border border-white/15 bg-[#070d16] shadow-[0_0_20px_rgba(31,164,169,0.28)] shrink-0">
                <img
                  src="/Icon.png"
                  alt="Fretboard Studio"
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="fm-brand-font text-xl sm:text-2xl font-medium tracking-wide text-white truncate leading-none">
                    Fretboard Studio
                  </h1>
                  <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full border border-white/12 bg-white/[0.05] text-white/55 shrink-0">
                    v{__APP_VERSION__}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-white/60 truncate">
                  Interactive guitar neck, 12-key chords, fingerstyle songbook,
                  daily riffs &amp; fullscreen virtual drummer.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden xl:flex flex-col items-end leading-tight mr-1">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-white/40">
                  Last Session
                </span>
                <span className="text-xs font-medium text-white/80">
                  {savedSummary}
                </span>
              </div>

              {pwaInstall.mode !== 'none' && pwaInstall.isDismissed ? (
                <button
                  type="button"
                  onClick={() => {
                    if (pwaInstall.mode === 'native') {
                      void pwaInstall.promptInstall()
                    } else {
                      pwaInstall.reopenPrompt()
                    }
                  }}
                  disabled={pwaInstall.isInstalling}
                  title="Install Fretboard Studio for offline fullscreen practice"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/12 hover:bg-[color:var(--accent-root)]/22 hover:border-[color:var(--accent-root)]/65 px-3 py-2 text-xs font-semibold text-[#7ef0f4] transition-all cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 3v12" />
                    <path d="m7 10 5 5 5-5" />
                    <path d="M5 21h14" />
                  </svg>
                  <span>Install</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={onOpenTranscribe}
                title="Transcribe an isolated Suno guitar stem into chords & shiftable TAB"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[color:var(--accent-root)]/50 bg-[color:var(--accent-root)]/15 hover:bg-[color:var(--accent-root)]/25 hover:border-[color:var(--accent-root)]/75 px-3 py-2 text-xs font-semibold text-[#7ef0f4] hover:text-white transition-all cursor-pointer shrink-0 whitespace-nowrap"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2 12h2" />
                  <path d="M6 8v8" />
                  <path d="M10 5v14" />
                  <path d="M14 9v6" />
                  <path d="M18 7v10" />
                  <path d="M22 12h-2" />
                </svg>
                <span>Audio → Tab</span>
                <span className="text-[9px] font-bold uppercase tracking-wider px-1 py-0.5 rounded bg-[color:var(--accent-root)]/25 text-[#9ff7fa]">
                  Lab
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenGuide}
                title="Open Quick-Start Guide & Interactive Tour"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.06] hover:bg-white/[0.13] hover:border-white/25 px-3 py-2 text-xs font-semibold text-white/85 hover:text-white transition-all cursor-pointer shrink-0 whitespace-nowrap"
              >
                <span
                  className="w-4 h-4 rounded-full border border-[color:var(--accent-root)]/55 bg-[color:var(--accent-root)]/15 text-[#7ef0f4] text-[10px] font-bold inline-flex items-center justify-center leading-none"
                  aria-hidden="true"
                >
                  ?
                </span>
                <span>Guide</span>
              </button>
            </div>
          </header>

          {!pwaInstall.isDismissed ? (
            <PwaInstallBanner
              mode={pwaInstall.mode}
              isInstalling={pwaInstall.isInstalling}
              onInstall={() => {
                void pwaInstall.promptInstall()
              }}
              onDismiss={pwaInstall.dismiss}
            />
          ) : null}
        </div>

        {/* PRIMARY HUB: 6 CLEAR WAYS TO USE THE APP */}
        <section className="shrink-0" aria-labelledby="home-start-heading">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2 min-w-0">
              <h2
                id="home-start-heading"
                className="text-xs font-semibold uppercase tracking-widest text-[color:var(--accent-root-glow)] shrink-0"
              >
                Where Would You Like to Start?
              </h2>
              <span className="hidden md:inline text-[11px] text-white/50 truncate">
                Pick a guided lesson, chords, today&apos;s riff, library, drum
                jam, or full studio
              </span>
            </div>

            {savedRiffsCount > 0 ? (
              <button
                type="button"
                onClick={onOpenSavedRiffs}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/14 hover:bg-[color:var(--accent-character)]/24 px-2.5 py-1 text-xs font-semibold text-[color:var(--accent-character-glow)] transition-all cursor-pointer shrink-0 whitespace-nowrap"
              >
                <span aria-hidden="true">★</span>
                <span>Saved Riffs ({savedRiffsCount})</span>
              </button>
            ) : null}
          </div>

          <div className="mt-1.5 grid grid-cols-2 sm:grid-cols-3 gap-2">
            {/* 1. Beginner Start */}
            <button
              type="button"
              onClick={onStartBeginner}
              className="group text-left rounded-2xl border border-[color:var(--accent-root)]/45 bg-gradient-to-b from-[color:var(--accent-root)]/15 via-[#0e1a2b]/95 to-[#0b1320]/95 hover:border-[color:var(--accent-root)]/75 hover:-translate-y-0.5 p-2.5 flex flex-col justify-between transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] cursor-pointer shadow-[0_8px_22px_rgba(0,0,0,0.26)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-lg border border-[color:var(--accent-root)]/45 bg-[color:var(--accent-root)]/20 text-[#7ef0f4] inline-flex items-center justify-center shrink-0">
                      <CompassIcon />
                    </span>
                    <span className="text-sm font-bold tracking-tight text-white truncate">
                      Beginner Start
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border border-[color:var(--accent-root)]/45 bg-[color:var(--accent-root)]/18 text-[#7ef0f4] whitespace-nowrap shrink-0">
                    Start Here
                  </span>
                </div>
                <p className="mt-1 text-xs leading-snug text-white/70">
                  Easy 1-box A Minor Pentatonic scale slowed to 75% with a
                  guided tour.
                </p>
              </div>

              <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-[#7ef0f4] truncate">
                  A Pentatonic · 75%
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-white/80 group-hover:text-white transition-colors shrink-0">
                  Start <ArrowRightIcon />
                </span>
              </div>
            </button>

            {/* 2. Basic Chords (C, D, E, F, G, A, B) */}
            <button
              type="button"
              onClick={onOpenChords}
              className="group text-left rounded-2xl border border-[color:var(--accent-root)]/35 bg-gradient-to-b from-[color:var(--accent-root)]/11 via-[#0e192a]/95 to-[#0b1320]/95 hover:border-[color:var(--accent-root)]/70 hover:-translate-y-0.5 p-2.5 flex flex-col justify-between transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] cursor-pointer shadow-[0_8px_22px_rgba(0,0,0,0.26)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-lg border border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/16 text-[#7ef0f4] inline-flex items-center justify-center shrink-0">
                      <ChordsGridIcon />
                    </span>
                    <span className="text-sm font-bold tracking-tight text-white truncate">
                      Chords
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/15 text-[#7ef0f4] whitespace-nowrap shrink-0">
                    C–B + Jazz
                  </span>
                </div>
                <p className="mt-1 text-xs leading-snug text-white/70">
                  Basic C–B up the neck plus 7ths, m7add9 &amp; jazz chords in
                  all 12 keys.
                </p>
              </div>

              <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-[#7ef0f4] truncate">
                  Fingers or Notes
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-white/80 group-hover:text-white transition-colors shrink-0">
                  Learn <ArrowRightIcon />
                </span>
              </div>
            </button>

            {/* 3. Daily Riff */}
            <button
              type="button"
              onClick={() =>
                onLaunchPreset({
                  root: dailyRoot,
                  scale: dailyRiff.lick.scale,
                  tuning: dailyRiff.lick.recommendedTuning,
                  dailyRiff,
                })
              }
              title={`Play today's generated riff (${dailyRiff.dateKey})`}
              className="group text-left rounded-2xl border border-[color:var(--accent-character)]/40 bg-gradient-to-b from-[color:var(--accent-character)]/14 via-[#0f1929]/95 to-[#0b1320]/95 hover:border-[color:var(--accent-character)]/70 hover:-translate-y-0.5 p-2.5 flex flex-col justify-between transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-character)] cursor-pointer shadow-[0_8px_22px_rgba(0,0,0,0.26)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-lg border border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/20 text-[color:var(--accent-character-glow)] inline-flex items-center justify-center shrink-0">
                      <SparklesIcon />
                    </span>
                    <span className="text-sm font-bold tracking-tight text-white truncate">
                      Daily Riff
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/16 text-[color:var(--accent-character-glow)] whitespace-nowrap shrink-0">
                    New Today
                  </span>
                </div>
                <p className="mt-1 text-xs leading-snug text-white/70">
                  <strong className="text-white/95 font-semibold">
                    {dailyRiff.lick.title}
                  </strong>{' '}
                  — fresh riff with TAB, roll new ideas &amp; save favorites.
                </p>
              </div>

              <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-[color:var(--accent-character-glow)] truncate">
                  {dailyRoot} {getScaleLabel(dailyRiff.lick.scale)}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-white/80 group-hover:text-white transition-colors shrink-0">
                  Play <ArrowRightIcon />
                </span>
              </div>
            </button>

            {/* 4. Lessons & Technique Drills */}
            <button
              type="button"
              onClick={onOpenLessons}
              className="group text-left rounded-2xl fm-glass-panel hover:border-white/30 hover:-translate-y-0.5 p-2.5 flex flex-col justify-between transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-lg border border-white/16 bg-white/[0.07] text-[#7ef0f4] inline-flex items-center justify-center shrink-0">
                      <BookOpenIcon />
                    </span>
                    <span className="text-sm font-bold tracking-tight text-white truncate">
                      Lessons &amp; Drills
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border border-white/14 bg-white/[0.06] text-white/75 whitespace-nowrap shrink-0">
                    55+ Runs
                  </span>
                </div>
                <p className="mt-1 text-xs leading-snug text-white/65">
                  35 genre riffs &amp; 20 technique drills — sweeps, arpeggios,
                  legato &amp; speed.
                </p>
              </div>

              <div className="mt-1.5 pt-1.5 border-t border-white/8 flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-[#7ef0f4] truncate">
                  Licks &amp; Technique Lab
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-white/70 group-hover:text-white transition-colors shrink-0">
                  Browse <ArrowRightIcon />
                </span>
              </div>
            </button>

            {/* 5. Daily Jam (Rotating Fullscreen Virtual Drummer) */}
            <button
              type="button"
              onClick={onStartJamOut}
              title={`Launch ${dailyJam.title} (${dailyJam.genreName} · ${dailyJam.bpm} BPM)`}
              className="group text-left rounded-2xl border border-[color:var(--accent-character)]/38 bg-gradient-to-b from-[color:var(--accent-character)]/12 via-[#0f1929]/95 to-[#0b1320]/95 hover:border-[color:var(--accent-character)]/70 hover:-translate-y-0.5 p-2.5 flex flex-col justify-between transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-character)] cursor-pointer shadow-[0_8px_22px_rgba(0,0,0,0.26)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-lg border border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/18 text-[color:var(--accent-character-glow)] inline-flex items-center justify-center shrink-0">
                      <DrumJamIcon />
                    </span>
                    <span className="text-sm font-bold tracking-tight text-white truncate">
                      Daily Jam
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/16 text-[color:var(--accent-character-glow)] whitespace-nowrap shrink-0">
                    {dailyJam.genreName} · {dailyJam.bpm}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-snug text-white/70">
                  <strong className="text-white/95 font-semibold">
                    {dailyJam.title}
                  </strong>{' '}
                  — rotates genres &amp; BPMs through the day with full song
                  sections &amp; fills.
                </p>
              </div>

              <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-[color:var(--accent-character-glow)] truncate">
                  {dailyJam.root} {getScaleLabel(dailyJam.scale)}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-white/80 group-hover:text-white transition-colors shrink-0">
                  Jam <ArrowRightIcon />
                </span>
              </div>
            </button>

            {/* 6. Open Studio (Full Fretboard Explorer) */}
            <button
              type="button"
              onClick={onResumeStudio}
              className="group text-left rounded-2xl fm-glass-panel hover:border-white/30 hover:-translate-y-0.5 p-2.5 flex flex-col justify-between transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-lg border border-white/16 bg-white/[0.07] text-white/85 inline-flex items-center justify-center shrink-0">
                      <StudioSlidersIcon />
                    </span>
                    <span className="text-sm font-bold tracking-tight text-white truncate">
                      Open Studio
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border border-white/14 bg-white/[0.06] text-white/75 whitespace-nowrap shrink-0">
                    Full Neck
                  </span>
                </div>
                <p className="mt-1 text-xs leading-snug text-white/65">
                  Explore all 14 keys, 14 scales, Standard or Drop D &amp;
                  position boxes freely.
                </p>
              </div>

              <div className="mt-1.5 pt-1.5 border-t border-white/8 flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-white/80 truncate">
                  {savedSummary}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-white/70 group-hover:text-white transition-colors shrink-0">
                  Open <ArrowRightIcon />
                </span>
              </div>
            </button>
          </div>
        </section>

        {/* FINGERSTYLE & PUBLIC-DOMAIN SONGBOOK SPOTLIGHT */}
        <section className="shrink-0" aria-labelledby="home-songbook-heading">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2 min-w-0">
              <h2
                id="home-songbook-heading"
                className="text-xs font-semibold uppercase tracking-widest text-emerald-300/90 shrink-0"
              >
                Fingerstyle &amp; Songbook
              </h2>
              <span className="hidden md:inline text-[11px] text-white/50 truncate">
                Polyphonic chord-melody with p·i·m·a finger guides &amp; warm
                Acoustic tone
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenSongbook}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-400/12 hover:bg-emerald-400/22 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <span>Browse All {RESOLVED_SONGS.length}</span>
              <ArrowRightIcon />
            </button>
          </div>

          <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onLaunchSongCategory('christmas')}
              className="group text-left rounded-xl border border-emerald-400/35 bg-gradient-to-r from-emerald-500/12 via-[#0e1b29]/95 to-[#0b1320]/95 hover:border-emerald-400/65 hover:-translate-y-0.5 px-3 py-2 flex items-center justify-between gap-2.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-bold text-white group-hover:text-emerald-300 transition-colors truncate">
                    Christmas Classics
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border border-emerald-400/40 bg-emerald-400/15 text-emerald-300 shrink-0">
                    {getSongsForCategory('christmas').length} Songs
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-white/60 truncate">
                  O Holy Night, Carol of the Bells, Silent Night &amp; more
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 shrink-0">
                Play <ArrowRightIcon />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onLaunchSongCategory('classical')}
              className="group text-left rounded-xl border border-[color:var(--accent-character)]/35 bg-gradient-to-r from-[color:var(--accent-character)]/11 via-[#0f1929]/95 to-[#0b1320]/95 hover:border-[color:var(--accent-character)]/65 hover:-translate-y-0.5 px-3 py-2 flex items-center justify-between gap-2.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-character)] cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-bold text-white group-hover:text-[color:var(--accent-character-glow)] transition-colors truncate">
                    Classical &amp; Folk
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border border-[color:var(--accent-character)]/40 bg-[color:var(--accent-character)]/15 text-[color:var(--accent-character-glow)] shrink-0">
                    {getSongsForCategory('classical').length} Pieces
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-white/60 truncate">
                  Für Elise, Spanish Romance, Bach Bourrée &amp; Ode to Joy
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[color:var(--accent-character-glow)] shrink-0">
                Play <ArrowRightIcon />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onLaunchSongCategory('fingerstyle')}
              className="group text-left rounded-xl border border-[color:var(--accent-root)]/35 bg-gradient-to-r from-[color:var(--accent-root)]/11 via-[#0e192a]/95 to-[#0b1320]/95 hover:border-[color:var(--accent-root)]/65 hover:-translate-y-0.5 px-3 py-2 flex items-center justify-between gap-2.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-bold text-white group-hover:text-[#7ef0f4] transition-colors truncate">
                    Fingerstyle Drills
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/15 text-[#7ef0f4] shrink-0">
                    p · i · m · a
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-white/60 truncate">
                  P-I-M-A Flow, Travis Picking, Pinch &amp; Roll, Waltz
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#7ef0f4] shrink-0">
                Drill <ArrowRightIcon />
              </span>
            </button>
          </div>
        </section>

        {/* SECONDARY: QUICK-START BY MUSIC STYLE (COMPACT ROW + SCROLL-DOWN CUE) */}
        <section
          ref={genresSectionRef}
          className="shrink-0"
          aria-labelledby="home-genres-heading"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <h2
                id="home-genres-heading"
                className="text-xs font-semibold uppercase tracking-widest text-white/60 shrink-0"
              >
                Or Pick a Music Style
              </h2>

              <button
                type="button"
                onClick={() =>
                  genresSectionRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  })
                }
                title="Scroll down to browse music styles and the 7 guitar modes"
                className="inline-flex items-center gap-1 rounded-full border border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/12 hover:bg-[color:var(--accent-root)]/22 px-2 py-0.5 text-[11px] font-semibold text-[#7ef0f4] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <span>More below</span>
                <span className="animate-bounce inline-flex">
                  <ArrowDownIcon />
                </span>
              </button>

              <span className="hidden lg:inline text-[11px] text-white/45 truncate">
                Auto-loads a matching scale, tuning &amp; signature riff
              </span>
            </div>

            <label className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#070d16]/85 px-2.5 py-1 text-xs shrink-0">
              <span className="text-white/50 font-medium uppercase tracking-wider text-[10px] whitespace-nowrap">
                Jam Key
              </span>
              <select
                value={quickKey}
                onChange={(e) =>
                  setQuickKey(e.target.value as KeyName | 'auto')
                }
                aria-label="Jam Key"
                className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer"
              >
                <option value="auto" className="bg-[#0b1320] text-white">
                  Style Default
                </option>
                {KEYS.map((k) => (
                  <option key={k} value={k} className="bg-[#0b1320] text-white">
                    {k}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {GENRE_PRESETS.map((preset) => {
              const effectiveKey =
                quickKey === 'auto' ? preset.defaultKey : quickKey
              const isDropD = preset.tuning === 'drop_d'
              const isAmber = preset.accent === 'amber'

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleGenreClick(preset)}
                  title={`${preset.name}: ${preset.tagline}`}
                  className="group text-left rounded-xl fm-glass-panel px-2.5 py-2 flex flex-col justify-between gap-1.5 transition-all duration-150 hover:border-white/28 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] cursor-pointer min-w-0"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold tracking-tight text-white group-hover:text-[#7ef0f4] transition-colors truncate">
                      {preset.name}
                    </span>
                    <span
                      className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border whitespace-nowrap shrink-0 ${
                        isDropD
                          ? 'border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/16 text-[color:var(--accent-character-glow)]'
                          : 'border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/14 text-[#7ef0f4]'
                      }`}
                    >
                      {isDropD ? 'Drop D' : 'Std'}
                    </span>
                  </div>

                  <div
                    className={`text-[11px] font-mono font-semibold truncate ${
                      isAmber
                        ? 'text-[color:var(--accent-character-glow)]'
                        : 'text-[#7ef0f4]'
                    }`}
                  >
                    {effectiveKey} {getScaleLabel(preset.scale)}
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* BOTTOM: EXPLORE THE 7 GUITAR MODES */}
        <section className="shrink-0" aria-labelledby="home-modes-heading">
          <div className="flex items-center justify-between gap-4">
            <h2
              id="home-modes-heading"
              className="text-xs font-semibold uppercase tracking-widest text-white/55 shrink-0"
            >
              Explore the 7 Guitar Modes
            </h2>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-white/45 truncate">
              <span
                className="w-2 h-2 rounded-full inline-block shrink-0"
                style={{ backgroundColor: 'var(--accent-character)' }}
              />
              Amber badge highlights each mode&apos;s signature flavor note
            </span>
          </div>

          <div className="mt-2 grid grid-cols-4 sm:grid-cols-7 gap-2">
            {CORE_MODE_CARDS.map((mode) => (
              <button
                key={mode.scale}
                type="button"
                onClick={() => handleModeClick(mode.scale)}
                className="group text-left rounded-xl fm-glass-panel px-2.5 py-2 transition-all duration-150 hover:border-[color:var(--accent-root)]/45 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] cursor-pointer min-w-0"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs sm:text-sm font-bold text-white group-hover:text-[#7ef0f4] transition-colors truncate">
                    {mode.shortName}
                  </span>
                  {mode.colorTone ? (
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-[color:var(--accent-character)]/20 text-[color:var(--accent-character-glow)] border border-[color:var(--accent-character)]/35 shrink-0">
                      {mode.colorTone}
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-[color:var(--accent-root)]/18 text-[#7ef0f4] border border-[color:var(--accent-root)]/35 shrink-0">
                      R
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[11px] text-white/55 truncate">
                  {mode.mood}
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
