// src/components/HomeScreen.tsx

import { useState } from 'react'
import type { PwaInstallController } from '../hooks/usePwaInstall'
import type { DailyRiffBundle } from '../utils/dailyRiff'
import { PwaInstallBanner } from './PwaInstallBanner'
import {
  CORE_MODE_CARDS,
  GENRE_PRESETS,
  type GenreId,
  type GenrePreset,
} from '../utils/genres'
import type { TechniqueCategoryId } from '../utils/exercises'
import { KEYS, type KeyName } from '../utils/keys'
import { getTuningDef, type TuningId } from '../utils/music'
import { getScaleLabel, type ScaleKey } from '../utils/scales'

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
  pwaInstall: PwaInstallController
  onResumeStudio: () => void
  onLaunchPreset: (config: HomeLaunchConfig) => void
  onStartBeginner: () => void
  onOpenGuide: () => void
  clsBtnPrimary: string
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

export function HomeScreen({
  savedRoot,
  savedScale,
  savedTuning,
  dailyRiff,
  pwaInstall,
  onResumeStudio,
  onLaunchPreset,
  onStartBeginner,
  onOpenGuide,
  clsBtnPrimary,
}: HomeScreenProps) {
  const [quickKey, setQuickKey] = useState<KeyName | 'auto'>('auto')

  const savedTuningDef = getTuningDef(savedTuning)
  const savedSummary = `${savedRoot} ${getScaleLabel(savedScale)} · ${savedTuningDef.shortLabel}`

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
      <div className="min-h-full w-full max-w-[1380px] mx-auto px-5 py-4 flex flex-col justify-between gap-4">
        {/* TOP HERO HEADER + OPTIONAL PWA INSTALL PROMPT */}
        <div className="shrink-0 flex flex-col gap-2.5">
          <header className="shrink-0 fm-glass-panel rounded-2xl px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl overflow-hidden border border-white/15 bg-[#070d16] shadow-[0_0_24px_rgba(31,164,169,0.28)] shrink-0">
                <img
                  src="/Icon.png"
                  alt="Fretboard Modes"
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold tracking-tight text-white truncate">
                    Fretboard Modes
                  </h1>
                  <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full border border-white/12 bg-white/[0.05] text-white/55 shrink-0">
                    v{__APP_VERSION__}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-white/60 truncate">
                  See where to put your fingers on the neck, tap notes to hear
                  them, and play along with TAB &amp; drums.
                </p>
              </div>
            </div>

            {/* Center: Zero-height-cost Riff of the Day quick-launch pill */}
            <button
              type="button"
              onClick={() =>
                onLaunchPreset({
                  root:
                    quickKey === 'auto' ? dailyRiff.recommendedRoot : quickKey,
                  scale: dailyRiff.lick.scale,
                  tuning: dailyRiff.lick.recommendedTuning,
                  dailyRiff,
                })
              }
              title={`Play today's generated riff (${dailyRiff.dateKey})`}
              className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-[color:var(--accent-character)]/40 bg-[color:var(--accent-character)]/10 hover:bg-[color:var(--accent-character)]/18 hover:border-[color:var(--accent-character)]/65 transition-all cursor-pointer group min-w-0 max-w-[420px]"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-[color:var(--accent-character)]/25 text-[color:var(--accent-character-glow)] shrink-0">
                Daily Riff
              </span>
              <span className="text-xs font-semibold text-white truncate">
                {dailyRiff.lick.title}
              </span>
              <span className="text-[11px] font-mono text-[#7ef0f4] shrink-0">
                {quickKey === 'auto' ? dailyRiff.recommendedRoot : quickKey}{' '}
                {getScaleLabel(dailyRiff.lick.scale)}
              </span>
              <ArrowRightIcon />
            </button>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="hidden xl:flex flex-col items-end leading-tight">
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
                  title="Install Fretboard Modes for offline fullscreen practice"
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
                onClick={onOpenGuide}
                title="Open Quick-Start Guide: how to read the fretboard & TAB"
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

              <button
                type="button"
                onClick={onResumeStudio}
                className={`${clsBtnPrimary} inline-flex items-center gap-2 px-4 py-2 cursor-pointer group`}
              >
                <span>Open Studio</span>
                <ArrowRightIcon />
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

        {/* MIDDLE: PICK A GENRE & JAM */}
        <section className="shrink-0" aria-labelledby="home-genres-heading">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h2
                id="home-genres-heading"
                className="text-xs font-semibold uppercase tracking-widest text-[color:var(--accent-root-glow)]"
              >
                Pick a Genre &amp; Jam
              </h2>
              <p className="text-xs text-white/55 mt-0.5 truncate">
                Jump straight into the fretboard tuned and scaled for each style
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onStartBeginner}
                title="Start easy in Standard tuning: A Minor Pentatonic, 1 hand box (frets 5-8), slowed to 75%"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[color:var(--accent-root)]/45 bg-[color:var(--accent-root)]/14 hover:bg-[color:var(--accent-root)]/24 hover:border-[color:var(--accent-root)]/70 px-3 py-1.5 text-xs font-semibold text-[#7ef0f4] transition-all cursor-pointer whitespace-nowrap"
              >
                <span aria-hidden="true">★</span>
                <span>Beginner Start</span>
              </button>

              <label className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#070d16]/85 px-3 py-1.5 text-xs shrink-0">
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
                    Genre Default
                  </option>
                  {KEYS.map((k) => (
                    <option
                      key={k}
                      value={k}
                      className="bg-[#0b1320] text-white"
                    >
                      {k}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="mt-2.5 grid grid-cols-2 lg:grid-cols-4 gap-3">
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
                  className="group text-left rounded-2xl fm-glass-panel p-3.5 flex flex-col justify-between transition-all duration-150 hover:border-white/28 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold tracking-tight text-white truncate">
                        {preset.name}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border whitespace-nowrap shrink-0 ${
                          isDropD
                            ? 'border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/16 text-[color:var(--accent-character-glow)]'
                            : 'border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/14 text-[#7ef0f4]'
                        }`}
                      >
                        {isDropD ? 'Drop D' : 'Std'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-snug text-white/60 line-clamp-2">
                      {preset.tagline}
                    </p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-white/8 flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-mono font-semibold truncate ${
                        isAmber
                          ? 'text-[color:var(--accent-character-glow)]'
                          : 'text-[#7ef0f4]'
                      }`}
                    >
                      {effectiveKey} {getScaleLabel(preset.scale)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-white/55 group-hover:text-white transition-colors shrink-0">
                      Jam <ArrowRightIcon />
                    </span>
                  </div>
                </button>
              )
            })}

            {/* 8th tile: Technique Lab (20 procedural exercises) */}
            <button
              type="button"
              onClick={() =>
                onLaunchPreset({
                  root: quickKey === 'auto' ? savedRoot : quickKey,
                  scale: savedScale,
                  tuning: savedTuning,
                  techniqueCategory: 'sweep_picking',
                })
              }
              className="group text-left rounded-2xl border border-dashed border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/[0.07] hover:bg-[color:var(--accent-root)]/[0.14] hover:border-[color:var(--accent-root)]/65 p-3.5 flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold tracking-tight text-[#8bf2f6] truncate">
                    Technique Lab
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/15 text-[#7ef0f4] whitespace-nowrap shrink-0">
                    20 Drills
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-snug text-white/65 line-clamp-2">
                  Sweep picking, fast ascending arpeggios, legato bursts,
                  picking speed &amp; string skipping.
                </p>
              </div>

              <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-xs text-[#7ef0f4] font-semibold">
                <span className="truncate">
                  {quickKey === 'auto' ? savedRoot : quickKey} Sweeps &amp; Arps
                </span>
                <span className="inline-flex items-center gap-1 shrink-0">
                  Train <ArrowRightIcon />
                </span>
              </div>
            </button>
          </div>
        </section>

        {/* BOTTOM: 7 CORE MODES STRIP */}
        <section className="shrink-0" aria-labelledby="home-modes-heading">
          <div className="flex items-center justify-between gap-4">
            <h2
              id="home-modes-heading"
              className="text-xs font-semibold uppercase tracking-widest text-white/55 shrink-0"
            >
              Explore the 7 Modes
            </h2>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-white/45 truncate">
              <span
                className="w-2 h-2 rounded-full inline-block shrink-0"
                style={{ backgroundColor: 'var(--accent-character)' }}
              />
              Amber badge highlights each mode&apos;s signature color tone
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
