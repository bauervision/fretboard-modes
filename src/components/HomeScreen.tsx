// src/components/HomeScreen.tsx

import { useState } from 'react'
import {
  CORE_MODE_CARDS,
  GENRE_PRESETS,
  type GenrePreset,
} from '../utils/genres'
import { KEYS, type KeyName } from '../utils/keys'
import { getTuningDef, type TuningId } from '../utils/music'
import { getScaleLabel, type ScaleKey } from '../utils/scales'

export type HomeLaunchConfig = {
  root: KeyName
  scale: ScaleKey
  tuning: TuningId
}

export type HomeScreenProps = {
  savedRoot: KeyName
  savedScale: ScaleKey
  savedTuning: TuningId
  onResumeStudio: () => void
  onLaunchPreset: (config: HomeLaunchConfig) => void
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
      className="transition-transform duration-150 group-hover:translate-x-0.5"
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
  onResumeStudio,
  onLaunchPreset,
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
    <div className="h-screen overflow-hidden fm-studio-bg text-white flex flex-col">
      <div className="flex-1 min-h-0 w-full max-w-[1380px] mx-auto px-6 py-4 flex flex-col justify-between gap-4">
        {/* TOP HERO HEADER */}
        <header className="shrink-0 fm-glass-panel rounded-2xl px-5 py-3.5 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl overflow-hidden border border-white/15 bg-[#070d16] shadow-[0_0_26px_rgba(31,164,169,0.28)] shrink-0">
              <img
                src="/Icon.png"
                alt="Fretboard Modes"
                className="w-full h-full object-cover"
                draggable={false}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-white">
                  Fretboard Modes
                </h1>
                <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full border border-white/12 bg-white/[0.05] text-white/55">
                  v{__APP_VERSION__}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-white/60 truncate">
                Learn guitar modes by genre, master 3NPS &amp; box positions,
                and jam in Standard or Drop D.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden lg:flex flex-col items-end leading-tight">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-white/40">
                Last Session
              </span>
              <span className="text-xs font-medium text-white/80">
                {savedSummary}
              </span>
            </div>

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

        {/* MIDDLE: PICK A GENRE & JAM (4x2 balanced grid) */}
        <section
          className="flex-1 min-h-0 flex flex-col justify-center"
          aria-labelledby="home-genres-heading"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2
                id="home-genres-heading"
                className="text-sm font-semibold uppercase tracking-widest text-[color:var(--accent-root-glow)]"
              >
                Pick a Genre &amp; Jam
              </h2>
              <p className="text-xs text-white/55 mt-0.5">
                Jump straight into the fretboard tuned and scaled for each style
              </p>
            </div>

            <label className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#070d16]/85 px-3 py-1.5 text-xs">
              <span className="text-white/50 font-medium uppercase tracking-wider text-[10px]">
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
                  <option key={k} value={k} className="bg-[#0b1320] text-white">
                    {k}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-3">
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
                  className="group text-left rounded-2xl fm-glass-panel p-4 flex flex-col justify-between min-h-[132px] transition-all duration-150 hover:border-white/28 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-bold tracking-tight text-white">
                        {preset.name}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                          isDropD
                            ? 'border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/16 text-[color:var(--accent-character-glow)]'
                            : 'border-[color:var(--accent-root)]/40 bg-[color:var(--accent-root)]/14 text-[#7ef0f4]'
                        }`}
                      >
                        {isDropD ? 'Drop D' : 'Std'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/60 line-clamp-2">
                      {preset.tagline}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-white/8 flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-mono font-semibold ${
                        isAmber
                          ? 'text-[color:var(--accent-character-glow)]'
                          : 'text-[#7ef0f4]'
                      }`}
                    >
                      {effectiveKey} {getScaleLabel(preset.scale)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-white/55 group-hover:text-white transition-colors">
                      Jam <ArrowRightIcon />
                    </span>
                  </div>
                </button>
              )
            })}

            {/* 8th tile: Custom Studio / Free Explore */}
            <button
              type="button"
              onClick={onResumeStudio}
              className="group text-left rounded-2xl border border-dashed border-[color:var(--accent-root)]/35 bg-[color:var(--accent-root)]/[0.06] hover:bg-[color:var(--accent-root)]/[0.12] hover:border-[color:var(--accent-root)]/60 p-4 flex flex-col justify-between min-h-[132px] transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-bold tracking-tight text-[#8bf2f6]">
                    Free Explore
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border border-white/15 bg-white/5 text-white/70">
                    14 Scales
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                  Jump straight into the interactive fretboard with all 14 keys,
                  pentatonics, blues, diminished, and backing tracks.
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs text-[#7ef0f4] font-semibold">
                <span>Resume {savedRoot}</span>
                <span className="inline-flex items-center gap-1">
                  Open <ArrowRightIcon />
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
              className="text-xs font-semibold uppercase tracking-widest text-white/55"
            >
              Explore the 7 Modes
            </h2>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-white/45">
              <span
                className="w-2 h-2 rounded-full inline-block"
                style={{ backgroundColor: 'var(--accent-character)' }}
              />
              Amber badge highlights each mode&apos;s signature color tone
            </span>
          </div>

          <div className="mt-2 grid grid-cols-7 gap-2.5">
            {CORE_MODE_CARDS.map((mode) => (
              <button
                key={mode.scale}
                type="button"
                onClick={() => handleModeClick(mode.scale)}
                className="group text-left rounded-xl fm-glass-panel px-3 py-2.5 transition-all duration-150 hover:border-[color:var(--accent-root)]/45 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)] cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-sm font-bold text-white group-hover:text-[#7ef0f4] transition-colors">
                    {mode.shortName}
                  </span>
                  {mode.colorTone ? (
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-[color:var(--accent-character)]/20 text-[color:var(--accent-character-glow)] border border-[color:var(--accent-character)]/35">
                      {mode.colorTone}
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-[color:var(--accent-root)]/18 text-[#7ef0f4] border border-[color:var(--accent-root)]/35">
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
