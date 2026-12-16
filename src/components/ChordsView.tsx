// src/components/ChordsView.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { guitarAudio } from '../utils/audio'
import {
  BASIC_CHORDS,
  FINGER_NAMES,
  getBasicChord,
  getStrumNotesLowToHigh,
  type BasicChordId,
  type ChordDisplayMode,
  type ChordStringSlot,
} from '../utils/chords'
import { TUNINGS } from '../utils/music'

export type ChordsViewProps = {
  onGoHome: () => void
  onOpenGuide: () => void
  clsPanel: string
  clsBtn: string
  clsBtnPrimary: string
}

const CHORD_FRET_COUNT = 7
const INLAY_FRETS = new Set([3, 5, 7])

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

function StrumIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11.02-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14z" />
    </svg>
  )
}

function getDotStyle(
  slot: Exclude<ChordStringSlot, { kind: 'muted' }>,
  displayMode: ChordDisplayMode,
  isPulsing: boolean,
): React.CSSProperties {
  if (slot.kind === 'open') {
    if (displayMode === 'notes') {
      if (slot.role === 'root') {
        return {
          background: 'linear-gradient(135deg, #35dfe5 0%, #179da2 100%)',
          color: '#031114',
          boxShadow: isPulsing
            ? '0 0 0 4px rgba(58,214,220,0.45), 0 0 22px rgba(40,211,217,0.85)'
            : '0 0 14px rgba(40,211,217,0.45)',
        }
      }
      if (slot.role === 'third') {
        return {
          background: 'linear-gradient(135deg, #fcc558 0%, #e58e26 100%)',
          color: '#190d03',
          boxShadow: isPulsing
            ? '0 0 0 4px rgba(252,197,88,0.45), 0 0 20px rgba(242,165,65,0.85)'
            : '0 0 12px rgba(242,165,65,0.38)',
        }
      }
      return {
        backgroundColor: 'rgba(20, 95, 110, 0.92)',
        border: '1.5px solid rgba(126, 240, 244, 0.45)',
        color: '#effbfd',
        boxShadow: isPulsing
          ? '0 0 0 4px rgba(126,240,244,0.38)'
          : '0 4px 12px rgba(0,0,0,0.35)',
      }
    }

    // Fingers mode open string ring
    return {
      backgroundColor: 'rgba(10, 20, 34, 0.92)',
      border: '2.5px solid #3ad6dc',
      color: '#7ef0f4',
      boxShadow: isPulsing
        ? '0 0 0 4px rgba(58,214,220,0.45), 0 0 18px rgba(40,211,217,0.8)'
        : '0 0 10px rgba(40,211,217,0.28)',
    }
  }

  // Fretted slot
  if (displayMode === 'notes') {
    if (slot.role === 'root') {
      return {
        background: 'linear-gradient(135deg, #35dfe5 0%, #179da2 100%)',
        color: '#031114',
        boxShadow: isPulsing
          ? '0 0 0 4px rgba(58,214,220,0.45), 0 0 22px rgba(40,211,217,0.85)'
          : '0 0 16px rgba(40,211,217,0.52)',
      }
    }
    if (slot.role === 'third') {
      return {
        background: 'linear-gradient(135deg, #fcc558 0%, #e58e26 100%)',
        color: '#190d03',
        boxShadow: isPulsing
          ? '0 0 0 4px rgba(252,197,88,0.45), 0 0 20px rgba(242,165,65,0.85)'
          : '0 0 14px rgba(242,165,65,0.42)',
      }
    }
    return {
      backgroundColor: 'var(--brand-primary)',
      color: '#ffffff',
      boxShadow: isPulsing
        ? '0 0 0 4px rgba(40,211,217,0.42), 0 0 18px rgba(31,164,169,0.75)'
        : '0 4px 14px rgba(0,0,0,0.42)',
    }
  }

  // Fingers mode fretted dot — bright luminous teal (with subtle amber highlight for root vs non-root? Keep clear high-contrast teal for fingers!)
  return {
    background:
      slot.role === 'root'
        ? 'linear-gradient(135deg, #35dfe5 0%, #179da2 100%)'
        : 'linear-gradient(135deg, #259fa8 0%, #156e7b 100%)',
    color: slot.role === 'root' ? '#031114' : '#ffffff',
    border:
      slot.role === 'root'
        ? '1.5px solid rgba(190, 252, 255, 0.7)'
        : '1.5px solid rgba(126, 240, 244, 0.35)',
    boxShadow: isPulsing
      ? '0 0 0 4px rgba(58,214,220,0.48), 0 0 22px rgba(40,211,217,0.85)'
      : slot.role === 'root'
        ? '0 0 16px rgba(40,211,217,0.45)'
        : '0 4px 14px rgba(0,0,0,0.45)',
  }
}

export function ChordsView({
  onGoHome,
  onOpenGuide,
  clsPanel,
  clsBtn,
  clsBtnPrimary,
}: ChordsViewProps) {
  const [chordId, setChordId] = useState<BasicChordId>('C')
  const [voicingIndex, setVoicingIndex] = useState<number>(0)
  const [displayMode, setDisplayMode] = useState<ChordDisplayMode>('fingers')
  const [pulsingStrings, setPulsingStrings] = useState<Set<number>>(
    () => new Set(),
  )
  const timersRef = useRef<number[]>([])

  const chord = useMemo(() => getBasicChord(chordId), [chordId])
  const safeVoicingIdx = Math.min(voicingIndex, chord.voicings.length - 1)
  const voicing = chord.voicings[safeVoicingIdx] ?? chord.voicings[0]

  const clearScheduledTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id)
    }
    timersRef.current = []
    setPulsingStrings(new Set())
  }, [])

  useEffect(() => {
    return () => {
      clearScheduledTimers()
      guitarAudio.stopAll()
    }
  }, [clearScheduledTimers])

  const triggerPulse = useCallback((stringIdx: number, durationMs = 420) => {
    setPulsingStrings((prev) => {
      const next = new Set(prev)
      next.add(stringIdx)
      return next
    })
    const t = window.setTimeout(() => {
      setPulsingStrings((prev) => {
        if (!prev.has(stringIdx)) return prev
        const next = new Set(prev)
        next.delete(stringIdx)
        return next
      })
    }, durationMs)
    timersRef.current.push(t)
  }, [])

  const handleSelectChord = useCallback(
    (nextId: BasicChordId) => {
      clearScheduledTimers()
      guitarAudio.stopAll()
      setChordId(nextId)
      setVoicingIndex(0)
    },
    [clearScheduledTimers],
  )

  const handlePlaySingleSlot = useCallback(
    (slot: Exclude<ChordStringSlot, { kind: 'muted' }>) => {
      guitarAudio.playNote({
        midi: slot.midi,
        durationSec: 1.5,
        technique: 'pick',
        tone: 'jazz',
        stringIdx: slot.displayStringIdx,
        polyphonic: true,
      })
      triggerPulse(slot.displayStringIdx, 480)
    },
    [triggerPulse],
  )

  const handleStrum = useCallback(
    (staggerMs: number) => {
      clearScheduledTimers()
      guitarAudio.stopAll()

      const notes = getStrumNotesLowToHigh(voicing)
      notes.forEach((n, idx) => {
        const delay = idx * staggerMs
        const timerId = window.setTimeout(() => {
          guitarAudio.playNote({
            midi: n.midi,
            durationSec: staggerMs > 100 ? 1.5 : 2.1,
            technique: 'pick',
            tone: 'jazz',
            stringIdx: n.displayStringIdx,
            polyphonic: true,
          })
          triggerPulse(n.displayStringIdx, staggerMs > 100 ? 450 : 620)
        }, delay)
        timersRef.current.push(timerId)
      })
    },
    [voicing, clearScheduledTimers, triggerPulse],
  )

  // Keyboard shortcuts: Left/Right arrows step through C-D-E-F-G-A-B, Space strums
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return

      if (e.key === 'ArrowRight') {
        e.preventDefault()
        const idx = BASIC_CHORDS.findIndex((c) => c.id === chordId)
        const next = BASIC_CHORDS[(idx + 1) % BASIC_CHORDS.length]
        if (next) handleSelectChord(next.id)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        const idx = BASIC_CHORDS.findIndex((c) => c.id === chordId)
        const prev =
          BASIC_CHORDS[(idx - 1 + BASIC_CHORDS.length) % BASIC_CHORDS.length]
        if (prev) handleSelectChord(prev.id)
      } else if (e.key === ' ') {
        e.preventDefault()
        handleStrum(32)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [chordId, handleSelectChord, handleStrum])

  const activeFrets = useMemo(() => {
    const set = new Set<number>()
    for (const s of voicing.strings) {
      if (s.kind !== 'muted') set.add(s.fret)
    }
    return set
  }, [voicing])

  const colCount = CHORD_FRET_COUNT + 1 // Open (0) + frets 1..7
  const stringLabels = TUNINGS.standard.displayLabelsHighToLow

  return (
    <div className="h-screen overflow-hidden fm-studio-bg text-white flex flex-col px-3.5 py-2.5 gap-2">
      {/* TOP HEADER: Home + Chord Selector (C-D-E-F-G-A-B) + Fingers/Notes Toggle */}
      <header className={`${clsPanel} shrink-0 px-3 py-2`}>
        <div className="flex items-center justify-between gap-2 flex-nowrap overflow-x-auto">
          {/* Left: Home icon + title */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                clearScheduledTimers()
                guitarAudio.stopAll()
                onGoHome()
              }}
              title="Back to Home"
              aria-label="Back to Home"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.06] hover:bg-[color:var(--accent-root)]/16 hover:border-[color:var(--accent-root)]/55 text-white/85 hover:text-[#7ef0f4] px-2 py-1.5 cursor-pointer transition-all shrink-0"
            >
              <HomeIcon />
              <span className="hidden xl:inline text-xs font-semibold">
                Home
              </span>
            </button>

            <div className="hidden lg:flex flex-col leading-tight">
              <span className="text-xs font-bold tracking-tight text-white">
                Basic Chords
              </span>
              <span className="text-[10px] text-white/45">Standard Tuning</span>
            </div>
          </div>

          {/* Center: 7 Basic Chord Buttons (C, D, E, F, G, A, B) */}
          <div
            className="flex items-center gap-1 rounded-xl border border-white/12 bg-[#070d16]/85 p-1 shrink-0"
            role="tablist"
            aria-label="Select basic chord"
          >
            {BASIC_CHORDS.map((c) => {
              const active = c.id === chordId
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectChord(c.id)}
                  className={`min-w-[36px] sm:min-w-[42px] px-2.5 py-1 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-b from-[#3ad6dc] to-[#1fa4a9] text-[#041115] shadow-[0_0_14px_rgba(40,211,217,0.45)]'
                      : 'text-white/75 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {c.id}
                </button>
              )
            })}
          </div>

          {/* Right: Voicing variant (Easy/Barre when available) + Fingers/Notes toggle + Guide */}
          <div className="flex items-center gap-1.5 shrink-0">
            {chord.voicings.length > 1 ? (
              <div
                className="inline-flex rounded-xl border border-white/12 bg-[#070d16]/85 p-0.5 shrink-0"
                role="group"
                aria-label="Chord voicing difficulty"
              >
                {chord.voicings.map((v, idx) => {
                  const active = idx === safeVoicingIdx
                  return (
                    <button
                      key={v.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        clearScheduledTimers()
                        setVoicingIndex(idx)
                      }}
                      className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[color:var(--accent-character)]/25 text-[color:var(--accent-character-glow)] border border-[color:var(--accent-character)]/45'
                          : 'text-white/55 hover:text-white border border-transparent'
                      }`}
                    >
                      {v.label}
                    </button>
                  )
                })}
              </div>
            ) : null}

            {/* Primary Fingers vs Notes Toggle */}
            <div
              className="inline-flex rounded-xl border border-[color:var(--accent-root)]/35 bg-[#070d16]/90 p-0.5 shrink-0"
              role="group"
              aria-label="Chord dot display mode"
            >
              <button
                type="button"
                aria-pressed={displayMode === 'fingers'}
                onClick={() => setDisplayMode('fingers')}
                title="Show which finger (1-4) to press on each fret"
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  displayMode === 'fingers'
                    ? 'bg-[color:var(--accent-root)]/28 text-[#7ef0f4] border border-[color:var(--accent-root)]/50'
                    : 'text-white/60 hover:text-white border border-transparent'
                }`}
              >
                Fingers
              </button>
              <button
                type="button"
                aria-pressed={displayMode === 'notes'}
                onClick={() => setDisplayMode('notes')}
                title="Show the musical note names (C, E, G...) that make up the chord"
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  displayMode === 'notes'
                    ? 'bg-[color:var(--accent-root)]/28 text-[#7ef0f4] border border-[color:var(--accent-root)]/50'
                    : 'text-white/60 hover:text-white border border-transparent'
                }`}
              >
                Notes
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenGuide}
              className={`${clsBtn} inline-flex items-center justify-center px-2 py-1.5 cursor-pointer`}
              title="Quick-Start Guide"
              aria-label="Open Quick-Start Guide"
            >
              <HelpGuideIcon />
            </button>
          </div>
        </div>
      </header>

      {/* HERO CENTER: HORIZONTAL CHORD FRETBOARD (Same top-to-bottom orientation: e on top, E on bottom) */}
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="flex-1 min-h-0 flex items-stretch">
          {/* Left string gutter: string letter + Mute (×) or Open (○) indicator */}
          <div
            className="w-12 sm:w-14 shrink-0 grid pr-2 select-none"
            style={{ gridTemplateRows: 'repeat(6, minmax(0, 1fr))' }}
          >
            {voicing.strings.map((slot, sIdx) => {
              const label = stringLabels[sIdx]
              const isMuted = slot.kind === 'muted'
              const isPulsing = pulsingStrings.has(sIdx)
              return (
                <div
                  key={`${label}-${sIdx}`}
                  className="flex items-center justify-end gap-1.5"
                  title={
                    isMuted
                      ? `${label} string — muted (do not strum)`
                      : slot.kind === 'open'
                        ? `${label} string — play open (${slot.note})`
                        : `${label} string — fret ${slot.fret}, finger ${slot.finger} (${FINGER_NAMES[slot.finger]}), note ${slot.note}`
                  }
                >
                  {isMuted ? (
                    <span
                      className="w-4 h-4 rounded-full bg-rose-500/18 border border-rose-400/45 text-rose-300 text-[10px] font-bold inline-flex items-center justify-center leading-none"
                      aria-label={`Mute ${label} string`}
                    >
                      ×
                    </span>
                  ) : (
                    <span
                      className={`w-2 h-2 rounded-full transition-all ${
                        isPulsing
                          ? 'bg-[#7ef0f4] shadow-[0_0_8px_#7ef0f4] scale-125'
                          : 'bg-[color:var(--accent-root)]/45'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`w-4 text-right text-xs sm:text-sm font-mono font-bold transition-colors ${
                      isMuted
                        ? 'text-white/25'
                        : isPulsing
                          ? 'text-[#7ef0f4]'
                          : 'text-white/75'
                    }`}
                  >
                    {label}
                  </span>
                </div>
              )
            })}
          </div>

          {/* Horizontal Ebony Neck (Open + Frets 1..7) */}
          <div className="relative flex-1 min-w-0 h-full">
            {/* Ebony fingerboard backing for frets 1..7 */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 right-0 rounded-r-2xl fm-neck-surface"
              style={{ left: `${(1 / colCount) * 100}%` }}
            />

            {/* Pearl fret inlays (3, 5, 7) */}
            <div
              className="pointer-events-none absolute inset-0 grid"
              style={{
                gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
              }}
              aria-hidden="true"
            >
              {Array.from({ length: colCount }, (_, fret) => (
                <div
                  key={`inlay-${fret}`}
                  className="relative flex items-center justify-center"
                >
                  {INLAY_FRETS.has(fret) ? (
                    <span className="w-3.5 h-3.5 rounded-full bg-white/[0.11] border border-white/[0.08]" />
                  ) : null}
                </div>
              ))}
            </div>

            {/* 6 Horizontal Strings (thinnest e at top -> thickest E at bottom) */}
            <div
              className="pointer-events-none absolute inset-0 grid"
              style={{ gridTemplateRows: 'repeat(6, minmax(0, 1fr))' }}
              aria-hidden="true"
            >
              {voicing.strings.map((slot, sIdx) => {
                const isMuted = slot.kind === 'muted'
                const isPulsing = pulsingStrings.has(sIdx)
                const thickness = 1.2 + sIdx * 0.45
                return (
                  <div
                    key={`str-${sIdx}`}
                    className="relative flex items-center"
                  >
                    <div
                      className="w-full transition-all duration-150"
                      style={{
                        height: `${thickness}px`,
                        backgroundColor: isMuted
                          ? 'rgba(255, 255, 255, 0.10)'
                          : isPulsing
                            ? 'rgba(126, 240, 244, 0.92)'
                            : 'rgba(220, 238, 248, 0.34)',
                        boxShadow: isPulsing
                          ? '0 0 12px rgba(40, 211, 217, 0.75)'
                          : undefined,
                      }}
                    />
                  </div>
                )
              })}
            </div>

            {/* Nut & Fret Wires */}
            <div
              className="pointer-events-none absolute inset-0"
              aria-hidden="true"
            >
              {Array.from({ length: colCount }, (_, fret) => {
                if (fret === 0) return null
                const isNut = fret === 1
                const leftPct = (fret / colCount) * 100
                return (
                  <div
                    key={`wire-${fret}`}
                    className="absolute top-0 bottom-0"
                    style={{
                      left: `${leftPct}%`,
                      width: isNut ? '5px' : '2px',
                      transform: 'translateX(-50%)',
                      background: isNut
                        ? 'linear-gradient(180deg, #f3f7fa 0%, #c8d6e0 100%)'
                        : 'linear-gradient(180deg, rgba(185,205,220,0.38) 0%, rgba(125,148,165,0.22) 100%)',
                      boxShadow: isNut
                        ? '2px 0 10px rgba(0, 0, 0, 0.55)'
                        : undefined,
                    }}
                  />
                )
              })}
            </div>

            {/* Barre visual pill connecting barred strings behind dots */}
            {voicing.barre ? (
              <div
                className="pointer-events-none absolute rounded-full border border-[#7ef0f4]/55 bg-[#28d3d9]/22 shadow-[0_0_18px_rgba(40,211,217,0.3)]"
                style={{
                  left: `${((voicing.barre.fret + 0.5) / colCount) * 100}%`,
                  transform: 'translateX(-50%)',
                  width: '34px',
                  top: `${((voicing.barre.fromStringIdx + 0.16) / 6) * 100}%`,
                  height: `${((voicing.barre.toStringIdx - voicing.barre.fromStringIdx + 0.68) / 6) * 100}%`,
                }}
                aria-hidden="true"
              />
            ) : null}

            {/* Interactive Chord Dots Grid */}
            <div
              className="relative z-10 grid w-full h-full"
              style={{
                gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
                gridTemplateRows: 'repeat(6, minmax(0, 1fr))',
              }}
            >
              {voicing.strings.map((slot, sIdx) =>
                Array.from({ length: colCount }, (_, fret) => {
                  const isActiveCell =
                    slot.kind !== 'muted' && slot.fret === fret

                  if (!isActiveCell) {
                    return <div key={`${sIdx}-${fret}`} />
                  }

                  const isPulsing = pulsingStrings.has(sIdx)
                  const dotText =
                    displayMode === 'fingers'
                      ? slot.kind === 'open'
                        ? 'O'
                        : String(slot.finger)
                      : slot.note

                  const roleLabel =
                    slot.role === 'root'
                      ? 'Root'
                      : slot.role === 'third'
                        ? '3rd'
                        : '5th'

                  const ariaText =
                    slot.kind === 'open'
                      ? `Open ${stringLabels[sIdx]} string, note ${slot.note} (${roleLabel}) — tap to hear`
                      : `${stringLabels[sIdx]} string, fret ${slot.fret}, finger ${slot.finger} (${FINGER_NAMES[slot.finger]}), note ${slot.note} (${roleLabel}) — tap to hear`

                  return (
                    <div
                      key={`${sIdx}-${fret}`}
                      className="flex items-center justify-center"
                    >
                      <button
                        type="button"
                        onClick={() => handlePlaySingleSlot(slot)}
                        aria-label={ariaText}
                        title={ariaText}
                        className={`h-[min(42px,84%)] aspect-square rounded-full flex items-center justify-center font-bold text-sm sm:text-base leading-none cursor-pointer transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                          isPulsing ? 'scale-115' : ''
                        }`}
                        style={getDotStyle(slot, displayMode, isPulsing)}
                      >
                        {dotText}
                      </button>
                    </div>
                  )
                }),
              )}
            </div>
          </div>
        </div>

        {/* Fret Number Row */}
        <div
          className="flex items-center mt-1.5 select-none"
          aria-hidden="true"
        >
          <div className="w-12 sm:w-14 shrink-0" />
          <div
            className="flex-1 grid"
            style={{
              gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: colCount }, (_, fret) => {
              const used = activeFrets.has(fret)
              return (
                <div
                  key={`c-fret-${fret}`}
                  className={`text-center font-mono text-xs leading-none ${
                    used
                      ? 'text-[#7ef0f4] font-bold'
                      : 'text-white/30 font-medium'
                  }`}
                >
                  {fret === 0 ? 'Open' : fret}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* COMPACT BOTTOM PRACTICE BAR: Strum + Arpeggiate + Chord Formula / Finger Key + Tip */}
      <footer
        className={`${clsPanel} shrink-0 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs`}
      >
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleStrum(32)}
            title="Strum all played strings (Space)"
            className={`${clsBtnPrimary} inline-flex items-center gap-1.5 !py-1.5 !px-3 text-xs cursor-pointer whitespace-nowrap`}
          >
            <StrumIcon />
            <span>Strum {chord.id}</span>
          </button>

          <button
            type="button"
            onClick={() => handleStrum(260)}
            title="Hear each string plucked slowly one-by-one"
            className={`${clsBtn} !py-1.5 !px-2.5 text-xs cursor-pointer whitespace-nowrap`}
          >
            Pick 1-by-1
          </button>
        </div>

        {/* Chord Formula & Legend */}
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="font-bold text-white whitespace-nowrap">
            {chord.name}
          </span>

          <div className="flex items-center gap-1">
            {chord.formulaNotes.map((note, i) => {
              const role = i === 0 ? 'R' : i === 1 ? '3' : '5'
              return (
                <span
                  key={`${note}-${role}`}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] border"
                  style={
                    i === 0
                      ? {
                          backgroundColor: 'rgba(31, 164, 169, 0.2)',
                          borderColor: 'rgba(40, 211, 217, 0.4)',
                          color: '#7ef0f4',
                        }
                      : i === 1
                        ? {
                            backgroundColor: 'rgba(242, 165, 65, 0.18)',
                            borderColor: 'rgba(242, 165, 65, 0.38)',
                            color: '#fccb78',
                          }
                        : {
                            backgroundColor: 'rgba(255, 255, 255, 0.05)',
                            borderColor: 'rgba(255, 255, 255, 0.12)',
                            color: 'rgba(236, 245, 250, 0.85)',
                          }
                  }
                >
                  <span className="font-bold">{note}</span>
                  <span className="opacity-65 text-[10px]">{role}</span>
                </span>
              )
            })}
          </div>

          {displayMode === 'fingers' ? (
            <span className="hidden lg:inline-flex items-center gap-2 pl-2 border-l border-white/12 text-[11px] text-white/65 whitespace-nowrap">
              <span>
                <strong className="text-[#7ef0f4]">1</strong> Index
              </span>
              <span>
                <strong className="text-[#7ef0f4]">2</strong> Middle
              </span>
              <span>
                <strong className="text-[#7ef0f4]">3</strong> Ring
              </span>
              <span>
                <strong className="text-[#7ef0f4]">4</strong> Pinky
              </span>
              <span>
                <strong className="text-[#7ef0f4]">O</strong> Open
              </span>
              <span>
                <strong className="text-rose-300">×</strong> Mute
              </span>
            </span>
          ) : (
            <span className="hidden lg:inline-flex items-center gap-2.5 pl-2 border-l border-white/12 text-[11px] text-white/65 whitespace-nowrap">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#28d3d9] inline-block" />
                Root
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f2a541] inline-block" />
                3rd
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                />
                5th
              </span>
            </span>
          )}
        </div>

        {/* Plain-English Tip */}
        <p
          title={voicing.tip}
          className="hidden xl:block text-[11px] text-white/60 truncate max-w-[340px]"
        >
          {voicing.tip}
        </p>
      </footer>
    </div>
  )
}
