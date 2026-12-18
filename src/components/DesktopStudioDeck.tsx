// src/components/DesktopStudioDeck.tsx

import { useMemo } from 'react'
import { GUITAR_TONES, type GuitarToneId } from '../utils/audio'
import type { DailyJamBundle } from '../utils/dailyJam'
import type { DailyRiffBundle } from '../utils/dailyRiff'
import { DRUM_GROOVES, type DrumGrooveId } from '../utils/drums'
import type { ResolvedExercise } from '../utils/exercises'
import { CORE_MODE_CARDS } from '../utils/genres'
import { getScaleData } from '../utils/music'
import { getScaleLabel, type ScaleKey } from '../utils/scales'
import { getSongById } from '../utils/songs'

export type DesktopStudioDeckProps = {
  root: string
  scale: ScaleKey
  showCharacteristic: boolean
  patternEnabled: boolean
  tone: GuitarToneId
  onToneChange: (tone: GuitarToneId) => void
  onSelectScale: (scale: ScaleKey) => void
  onPlayNote: (midi: number) => void
  dailyRiff: DailyRiffBundle
  dailyJam: DailyJamBundle
  drumJamPlaying: boolean
  drumGroove: DrumGrooveId
  drumJamBpm: number
  onToggleDrumJam: () => void
  onDrumGrooveChange: (groove: DrumGrooveId) => void
  onDrumJamBpmChange: (bpm: number) => void
  onLaunchDailyRiff: () => void
  onSelectSong: (song: ResolvedExercise) => void
  onOpenJamStage: () => void
  onOpenChords: () => void
}

const FEATURED_SONG_IDS = [
  'song-carol-of-the-bells',
  'song-o-holy-night',
  'song-fur-elise',
  'song-silent-night',
] as const

const NOTE_BASE_MIDI: Readonly<Record<string, number>> = {
  C: 60,
  'C#': 61,
  Db: 61,
  D: 62,
  'D#': 63,
  Eb: 63,
  E: 64,
  F: 65,
  'F#': 66,
  Gb: 66,
  G: 67,
  'G#': 68,
  Ab: 68,
  A: 69,
  'A#': 70,
  Bb: 70,
  B: 71,
}

export function DesktopStudioDeck({
  root,
  scale,
  showCharacteristic,
  patternEnabled,
  tone,
  onToneChange,
  onSelectScale,
  onPlayNote,
  dailyRiff,
  dailyJam,
  drumJamPlaying,
  drumGroove,
  drumJamBpm,
  onToggleDrumJam,
  onDrumGrooveChange,
  onDrumJamBpmChange,
  onLaunchDailyRiff,
  onSelectSong,
  onOpenJamStage,
  onOpenChords,
}: DesktopStudioDeckProps) {
  const scaleData = useMemo(() => getScaleData(root, scale), [root, scale])
  const featuredSongs = useMemo(
    () =>
      FEATURED_SONG_IDS.map((id) => getSongById(id)).filter(
        (s): s is ResolvedExercise => Boolean(s),
      ),
    [],
  )

  const hasCharacteristic =
    showCharacteristic && scaleData.characteristicIntervals.length > 0

  function auditionScaleNote(noteName: string, idx: number) {
    const base = NOTE_BASE_MIDI[noteName] ?? 60
    const rootMidi = NOTE_BASE_MIDI[scaleData.notes[0] ?? 'C'] ?? 60
    const midi = base < rootMidi && idx > 0 ? base + 12 : base
    onPlayNote(midi)
  }

  return (
    <div className="flex-1 min-h-0 mt-2.5 flex flex-col gap-2.5">
      {/* Interactive Scale Formula + Tone & Legend Strip */}
      <div className="shrink-0 px-3.5 py-2 rounded-2xl fm-glass-panel flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto">
          <span className="text-white/45 font-semibold uppercase tracking-wider text-[10px] mr-1 shrink-0">
            {root} {getScaleLabel(scale)}
          </span>
          {scaleData.notes.map((note, idx) => {
            const interval = scaleData.intervals[idx] ?? ''
            const isRoot = idx === 0
            const isChar =
              showCharacteristic &&
              scaleData.characteristicIntervals.includes(interval)

            return (
              <button
                key={`${note}-${idx}`}
                type="button"
                onClick={() => auditionScaleNote(note, idx)}
                title={`Click to hear ${note} (${interval})`}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono shrink-0 border transition-transform hover:scale-105 cursor-pointer"
                style={{
                  backgroundColor: isRoot
                    ? 'rgba(31, 164, 169, 0.22)'
                    : isChar
                      ? 'rgba(242, 165, 65, 0.2)'
                      : 'rgba(255, 255, 255, 0.045)',
                  borderColor: isRoot
                    ? 'rgba(40, 211, 217, 0.4)'
                    : isChar
                      ? 'rgba(242, 165, 65, 0.4)'
                      : 'rgba(255, 255, 255, 0.1)',
                  color: isRoot
                    ? '#7ef0f4'
                    : isChar
                      ? '#fccb78'
                      : 'rgba(236, 245, 250, 0.88)',
                }}
              >
                <span className="font-semibold">{note}</span>
                <span className="opacity-65 text-[10px]">{interval}</span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-3 shrink-0 text-[11px] text-white/65">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{
                background: 'linear-gradient(135deg, #35dfe5, #179da2)',
              }}
            />
            Root
          </span>
          {hasCharacteristic ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{
                  background: 'linear-gradient(135deg, #fcc558, #e58e26)',
                }}
              />
              Flavor ({scaleData.characteristicIntervals.join(', ')})
            </span>
          ) : null}
          <span className="hidden xl:inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            />
            {patternEnabled ? 'Hand Box' : 'Scale'}
          </span>

          <label className="inline-flex items-center gap-1.5 pl-2.5 border-l border-white/12">
            <span className="text-[10px] uppercase tracking-wider text-white/45 font-semibold">
              Tone
            </span>
            <select
              aria-label="Free explore guitar tone"
              value={tone}
              onChange={(e) => onToneChange(e.target.value as GuitarToneId)}
              className="bg-[#070d16] text-white text-[11px] font-semibold border border-white/14 rounded-lg px-2 py-0.5 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[color:var(--accent-root)]"
            >
              {GUITAR_TONES.map((t) => (
                <option key={t.id} value={t.id} className="bg-[#0b1320]">
                  {t.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* 3-Column Desktop Command Deck */}
      <div className="flex-1 min-h-0 grid grid-cols-3 gap-2.5">
        {/* Column 1: 7 Guitar Modes Switcher */}
        <section
          aria-label="Quick Mode Switcher"
          className="rounded-2xl fm-glass-panel p-2.5 xl:p-3 flex flex-col justify-between min-h-0 overflow-hidden"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5 xl:mb-2">
              <h2 className="text-[11px] font-bold uppercase tracking-widest text-[#7ef0f4]">
                Switch Mode Instantly
              </h2>
              <span className="text-[10px] text-white/45 font-mono">
                ← / → shift box
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1 xl:gap-1.5">
              {CORE_MODE_CARDS.map((m) => {
                const isActive = scale === m.scale
                return (
                  <button
                    key={m.scale}
                    type="button"
                    onClick={() => onSelectScale(m.scale)}
                    className={`text-left rounded-lg border px-2 py-1 xl:py-1.5 transition-all cursor-pointer flex items-center justify-between gap-1 ${
                      isActive
                        ? 'border-[color:var(--accent-root)]/70 bg-[color:var(--accent-root)]/18 text-white'
                        : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.07] text-white/80'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-bold leading-tight truncate">
                        {m.shortName}
                      </div>
                      <div className="text-[9.5px] text-white/50 leading-tight truncate">
                        {m.mood}
                      </div>
                    </div>
                    <span
                      className={`text-[9px] font-mono font-bold px-1 py-0.5 rounded shrink-0 ${
                        m.colorTone
                          ? 'bg-[color:var(--accent-character)]/20 text-[color:var(--accent-character-glow)]'
                          : 'bg-[color:var(--accent-root)]/18 text-[#7ef0f4]'
                      }`}
                    >
                      {m.colorTone ?? 'R'}
                    </span>
                  </button>
                )
              })}

              <button
                type="button"
                onClick={onOpenChords}
                className="text-left rounded-lg border border-[color:var(--accent-root)]/35 bg-[color:var(--accent-root)]/10 hover:bg-[color:var(--accent-root)]/20 px-2 py-1 xl:py-1.5 transition-all cursor-pointer flex items-center justify-between gap-1"
              >
                <div className="min-w-0">
                  <div className="text-[11.5px] font-bold text-[#7ef0f4] leading-tight truncate">
                    Chords
                  </div>
                  <div className="text-[9.5px] text-white/55 leading-tight truncate">
                    All 12 Keys
                  </div>
                </div>
                <span className="text-xs text-[#7ef0f4]">→</span>
              </button>
            </div>
          </div>
        </section>

        {/* Column 2: Songbook & Daily Riff Quick Launch */}
        <section
          aria-label="Quick Launch Songs and Daily Riff"
          className="rounded-2xl fm-glass-panel p-3 flex flex-col justify-between gap-2 min-h-0"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
              Jump Into a Song or Riff
            </h2>
            <span className="text-[10px] text-white/45">
              Or pick from left sidebar
            </span>
          </div>

          <button
            type="button"
            onClick={onLaunchDailyRiff}
            className="w-full text-left rounded-xl border border-[color:var(--accent-character)]/45 bg-[color:var(--accent-character)]/12 hover:bg-[color:var(--accent-character)]/22 px-2.5 py-2 transition-all cursor-pointer flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[color:var(--accent-character-glow)]">
                ★ Today&apos;s Daily Riff
              </div>
              <div className="text-xs font-bold text-white truncate">
                {dailyRiff.lick.title}
              </div>
            </div>
            <span className="text-xs font-semibold text-[color:var(--accent-character-glow)] shrink-0">
              Play →
            </span>
          </button>

          <div className="grid grid-cols-2 gap-1.5 flex-1 min-h-0 content-start">
            {featuredSongs.map((song) => (
              <button
                key={song.id}
                type="button"
                onClick={() => onSelectSong(song)}
                className="text-left rounded-lg border border-white/10 bg-white/[0.03] hover:border-emerald-400/45 hover:bg-emerald-400/[0.08] px-2.5 py-1.5 transition-all cursor-pointer flex flex-col justify-between"
              >
                <span className="text-[11.5px] font-semibold text-white truncate">
                  {song.title}
                </span>
                <span className="text-[10px] font-mono text-white/50">
                  {song.root} {song.scale === 'major' ? 'Maj' : 'Min'} ·{' '}
                  {song.timeSignature}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Column 3: Built-In Studio Drums & Fullscreen Jam Stage */}
        <section
          aria-label="Studio Drum Jam Controls"
          className="rounded-2xl fm-glass-panel p-3 flex flex-col justify-between gap-2 min-h-0"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-bold uppercase tracking-widest text-[color:var(--accent-character-glow)]">
              Studio Drummer &amp; Jam Stage
            </h2>
            <span className="text-[10px] font-mono text-white/50">
              {drumJamBpm} BPM
            </span>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#070d16]/85 p-2.5 flex flex-col gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleDrumJam}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer shrink-0 transition-all border ${
                  drumJamPlaying
                    ? 'border-rose-400/55 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                    : 'border-[#3ce2e8]/35 bg-gradient-to-b from-[#2cd4da] to-[#1aa3a8] text-[#041418]'
                }`}
              >
                {drumJamPlaying ? '■ Stop Beat' : '▶ Quick Beat'}
              </button>
              <select
                aria-label="Quick drum groove"
                value={drumGroove}
                onChange={(e) =>
                  onDrumGrooveChange(e.target.value as DrumGrooveId)
                }
                className="flex-1 min-w-0 bg-[#0b1320] text-white text-xs font-semibold border border-white/14 rounded-lg px-2 py-1.5 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[color:var(--accent-root)]"
              >
                {DRUM_GROOVES.map((g) => (
                  <option key={g.id} value={g.id} className="bg-[#0b1320]">
                    {g.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/45 shrink-0">
                Tempo
              </span>
              <input
                type="range"
                min={60}
                max={200}
                value={drumJamBpm}
                onChange={(e) => onDrumJamBpmChange(Number(e.target.value))}
                aria-label="Quick drum beat tempo"
                className="flex-1 accent-[#28d3d9] cursor-pointer"
              />
              <span className="text-[11px] font-mono font-bold text-[#7ef0f4] w-9 text-right shrink-0">
                {drumJamBpm}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenJamStage}
            className="w-full text-left rounded-xl border border-[color:var(--accent-character)]/45 bg-gradient-to-r from-[color:var(--accent-character)]/18 to-[color:var(--accent-root)]/12 hover:border-[color:var(--accent-character)]/75 px-3 py-2 transition-all cursor-pointer flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[color:var(--accent-character-glow)]">
                Fullscreen Virtual Drummer
              </div>
              <div className="text-xs font-bold text-white truncate">
                {dailyJam.title} ({dailyJam.genreName} · {dailyJam.bpm} BPM)
              </div>
            </div>
            <span className="text-xs font-bold text-white shrink-0">
              Stage →
            </span>
          </button>
        </section>
      </div>
    </div>
  )
}
