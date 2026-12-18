// src/components/OnboardingModal.tsx

import { useEffect, useState } from 'react'
import { Modal } from './Modal'
import { TAB_SYMBOL_CHEATSHEET } from '../utils/onboarding'

export type OnboardingModalProps = {
  open: boolean
  onClose: () => void
  onStartBeginner: () => void
  onStartDailyJam: () => void
  onStartStudioTour: () => void
  onExploreHome: () => void
  clsBtn: string
  clsBtnPrimary: string
}

const STEPS = [
  { id: 0, shortLabel: '1. Studio' },
  { id: 1, shortLabel: '2. Neck & TAB' },
  { id: 2, shortLabel: '3. Jam Stage' },
  { id: 3, shortLabel: '4. Start Playing' },
] as const

const MINI_NECK_STRINGS = [
  {
    label: 'e',
    hint: '1st · Thin',
    dots: [{ fret: 5, role: 'root' as const }],
  },
  { label: 'B', hint: '', dots: [{ fret: 5, role: 'scale' as const }] },
  { label: 'G', hint: '', dots: [{ fret: 5, role: 'scale' as const }] },
  { label: 'D', hint: '', dots: [{ fret: 5, role: 'flavor' as const }] },
  {
    label: 'A',
    hint: '',
    dots: [
      { fret: 0, role: 'open' as const },
      { fret: 5, role: 'scale' as const },
    ],
  },
  {
    label: 'E',
    hint: '6th · Thick',
    dots: [{ fret: 5, role: 'root' as const }],
  },
]

function MiniFretboardDiagram() {
  const frets = [0, 1, 2, 3, 4, 5]

  return (
    <div className="rounded-xl border border-white/12 bg-[#070d16]/90 p-2.5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 text-[11px] text-white/65 mb-1.5">
        <span className="font-semibold text-[#7ef0f4] truncate">
          Thinnest string (e) on top — like looking down at your guitar
        </span>
      </div>

      <div className="flex items-stretch gap-1.5">
        {/* Left string rail with top/bottom callouts */}
        <div className="w-[70px] shrink-0 grid grid-rows-6 gap-0.5 select-none">
          {MINI_NECK_STRINGS.map((s) => (
            <div
              key={s.label}
              className="flex items-center justify-end gap-1 text-[10px] leading-none"
            >
              {s.hint ? (
                <span className="text-[9px] font-medium uppercase tracking-tight text-white/45 whitespace-nowrap">
                  {s.hint}
                </span>
              ) : null}
              <span className="w-3.5 text-center font-mono font-bold text-white/80">
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {/* Mini neck grid */}
        <div className="relative flex-1 rounded-r-lg border border-white/12 bg-gradient-to-b from-[#111c2d] to-[#0b1320] overflow-hidden">
          <div className="grid grid-cols-6 grid-rows-6 h-[114px]">
            {MINI_NECK_STRINGS.map((s, sIdx) =>
              frets.map((fret) => {
                const dot = s.dots.find((d) => d.fret === fret)
                const isNutRight = fret === 0
                const thickness = 1 + sIdx * 0.35

                return (
                  <div
                    key={`${s.label}-${fret}`}
                    className={`relative flex items-center justify-center ${
                      isNutRight
                        ? 'border-r-[3px] border-r-white/75 bg-[#070d16]/75'
                        : 'border-r border-r-white/15'
                    }`}
                  >
                    {/* String line */}
                    <div
                      className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-white/30"
                      style={{ height: `${thickness}px` }}
                    />

                    {/* Example note dot */}
                    {dot ? (
                      <span
                        className="relative z-10 w-[18px] h-[18px] rounded-full flex items-center justify-center text-[9px] font-bold"
                        style={
                          dot.role === 'root'
                            ? {
                                background:
                                  'linear-gradient(135deg, #35dfe5, #179da2)',
                                color: '#031114',
                                boxShadow: '0 0 10px rgba(40,211,217,0.55)',
                              }
                            : dot.role === 'flavor'
                              ? {
                                  background:
                                    'linear-gradient(135deg, #fcc558, #e58e26)',
                                  color: '#180d03',
                                  boxShadow: '0 0 10px rgba(242,165,65,0.5)',
                                }
                              : dot.role === 'open'
                                ? {
                                    backgroundColor: 'rgba(13,22,36,0.9)',
                                    border:
                                      '1.5px solid rgba(255,255,255,0.45)',
                                    color: 'rgba(255,255,255,0.75)',
                                  }
                                : {
                                    backgroundColor: 'var(--brand-primary)',
                                    color: '#ffffff',
                                  }
                        }
                      >
                        {dot.role === 'root'
                          ? 'A'
                          : dot.role === 'flavor'
                            ? 'G'
                            : dot.role === 'open'
                              ? 'A'
                              : 'C'}
                      </span>
                    ) : null}
                  </div>
                )
              }),
            )}
          </div>
        </div>
      </div>

      {/* Fret number labels */}
      <div className="flex items-center gap-1.5 mt-1">
        <div className="w-[70px] shrink-0 text-right text-[9px] text-white/40 pr-0.5">
          Frets →
        </div>
        <div className="flex-1 grid grid-cols-6 text-center text-[10px] font-mono text-white/55">
          <span className="text-[#7ef0f4] font-semibold">Open</span>
          <span>1</span>
          <span>2</span>
          <span>3</span>
          <span>4</span>
          <span className="text-white/90 font-semibold">5</span>
        </div>
      </div>
    </div>
  )
}

function MiniTabDiagram() {
  const strings = ['e', 'B', 'G', 'D', 'A', 'E']
  const notes = [
    { stringIdx: 5, fret: '5', col: 1, active: true },
    { stringIdx: 5, fret: '8', col: 2, active: false },
    { stringIdx: 4, fret: '5', col: 3, active: false },
    { stringIdx: 4, fret: '7', col: 4, active: false },
    { stringIdx: 3, fret: '5', col: 5, active: false },
    { stringIdx: 3, fret: '7', col: 6, active: false },
  ]

  return (
    <div className="rounded-xl border border-white/12 bg-[#070d16]/90 p-2.5">
      <div className="flex items-center justify-between gap-2 text-[11px] mb-1.5">
        <span className="font-semibold text-[#7ef0f4]">
          6 lines = 6 strings · Numbers = which fret to press
        </span>
        <span className="text-white/45 font-mono text-[10px] shrink-0">
          Left → Right
        </span>
      </div>

      <div className="relative rounded-lg border border-white/10 bg-[#0b1320] px-2.5 py-1.5">
        <div className="grid grid-rows-6 gap-1">
          {strings.map((label, sIdx) => (
            <div key={label} className="relative flex items-center h-3">
              <span className="w-4 text-[10px] font-mono font-bold text-white/55 shrink-0">
                {label}
              </span>
              <div className="relative flex-1 h-[1px] bg-white/22">
                {notes
                  .filter((n) => n.stringIdx === sIdx)
                  .map((n) => (
                    <span
                      key={`${n.stringIdx}-${n.col}`}
                      style={{ left: `${(n.col / 7) * 100}%` }}
                      className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded font-mono text-[10px] font-bold leading-none ${
                        n.active
                          ? 'bg-[#28d3d9] text-[#041115] shadow-[0_0_12px_rgba(40,211,217,0.65)]'
                          : 'bg-[#0b1320] text-white/90'
                      }`}
                    >
                      {n.fret}
                    </span>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-1.5 text-[11px] text-white/60 leading-snug">
        Play <strong className="text-white">fret 5</strong> then{' '}
        <strong className="text-white">8</strong> on the low{' '}
        <strong className="text-white">E</strong> string, then{' '}
        <strong className="text-white">5</strong> and{' '}
        <strong className="text-white">7</strong> on the{' '}
        <strong className="text-white">A</strong> string.
      </p>
    </div>
  )
}

function MiniJamStageDiagram() {
  const segments = [
    { label: 'Intro', color: '#28d3d9', fill: 100, grow: 4 },
    { label: 'Verse', color: '#1fa4a9', fill: 72, grow: 8 },
    { label: 'Pre', color: '#f2a541', fill: 0, grow: 4 },
    { label: 'Chorus', color: '#fbbf49', fill: 0, grow: 8 },
    { label: 'Brkdn', color: '#f43f5e', fill: 0, grow: 4 },
  ]

  return (
    <div className="rounded-xl border border-white/12 bg-[#060c15] p-2.5 flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2 text-[10px]">
        <span className="font-mono font-semibold text-[#7ef0f4]">
          ← Home · Neck
        </span>
        <span className="rounded-md border border-white/12 bg-white/[0.05] px-2 py-0.5 font-mono text-white/75">
          BPM Slider · ↻ New Jam · Bass
        </span>
      </div>

      {/* Mini left / center / right touch-zone schematic */}
      <div className="grid grid-cols-[1fr_1.45fr_1fr] gap-1.5 items-stretch">
        <div className="rounded-xl border border-[#3ce2e8]/30 bg-[#1fa4a9]/10 px-2 py-2.5 flex flex-col items-center justify-center text-center">
          <span className="text-xs font-bold text-[#8ef5f8]">❚❚</span>
          <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-white/90">
            Left / Center
          </span>
          <span className="text-[9px] text-white/55">Pause / Resume</span>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0a1322] px-2 py-2 flex flex-col items-center justify-center text-center">
          <span className="text-[9px] font-bold uppercase tracking-widest text-[color:var(--accent-character-glow)]">
            Daily Jam
          </span>
          <span className="text-base font-black tracking-tight text-[#7ef0f4] leading-tight">
            VERSE
          </span>
          <span className="font-mono text-[10px] text-white/75">
            BAR 6/8 · ● ○ ○ ○
          </span>
          <span className="mt-1 rounded-full border border-[color:var(--accent-character)]/55 bg-[color:var(--accent-character)]/18 px-2 py-0.5 text-[9px] font-bold text-[color:var(--accent-character-glow)]">
            FILL! → Pre-Chorus
          </span>
        </div>

        <div className="rounded-xl border border-[color:var(--accent-character)]/35 bg-[color:var(--accent-character)]/10 px-2 py-2.5 flex flex-col items-center justify-center text-center">
          <span className="text-xs font-bold text-[color:var(--accent-character-glow)]">
            ↻
          </span>
          <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-white/90">
            Right Zone
          </span>
          <span className="text-[9px] text-white/55">Loop Section</span>
        </div>
      </div>

      {/* Discreet bottom segmented song meter */}
      <div className="flex items-end gap-1 pt-0.5">
        {segments.map((seg) => (
          <div
            key={seg.label}
            style={{ flexGrow: seg.grow }}
            className="flex flex-col gap-0.5"
          >
            <span className="text-[9px] font-bold uppercase tracking-wider text-white/55 truncate">
              {seg.label}
            </span>
            <div className="h-1.5 rounded-full bg-white/12 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${seg.fill}%`,
                  backgroundColor: seg.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function OnboardingModal({
  open,
  onClose,
  onStartBeginner,
  onStartDailyJam,
  onStartStudioTour,
  onExploreHome,
  clsBtn,
  clsBtnPrimary,
}: OnboardingModalProps) {
  const [step, setStep] = useState<number>(0)

  useEffect(() => {
    if (open) setStep(0)
  }, [open])

  const isFirst = step === 0
  const isLast = step === STEPS.length - 1

  const headerContent = (
    <div className="flex flex-wrap items-center justify-between gap-2 w-full">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-sm sm:text-base font-bold tracking-tight text-white whitespace-nowrap">
          Quick-Start Guide
        </span>
        <div
          className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#070d16]/85 p-0.5"
          role="tablist"
          aria-label="Guide steps"
        >
          {STEPS.map((s) => {
            const active = s.id === step
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStep(s.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[color:var(--accent-root)]/22 text-[#7ef0f4] border border-[color:var(--accent-root)]/45'
                    : 'text-white/55 hover:text-white/85 border border-transparent'
                }`}
              >
                {s.shortLabel}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )

  const footer = (
    <div className="flex items-center justify-between gap-3 w-full">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-medium text-white/50 hover:text-white/85 transition-colors cursor-pointer"
        >
          Skip guide
        </button>

        <button
          type="button"
          onClick={onStartStudioTour}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#7ef0f4] hover:text-white transition-colors cursor-pointer"
        >
          <span>▶ Take Live Studio Tour</span>
        </button>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[11px] font-mono text-white/45 mr-1">
          Step {step + 1} of {STEPS.length}
        </span>

        {!isFirst ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className={`${clsBtn} !py-1.5 !px-3 text-xs cursor-pointer`}
          >
            ← Back
          </button>
        ) : null}

        {!isLast ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
            className={`${clsBtnPrimary} !py-1.5 !px-3.5 text-xs cursor-pointer`}
          >
            Next →
          </button>
        ) : (
          <button
            type="button"
            onClick={onStartBeginner}
            className={`${clsBtnPrimary} !py-1.5 !px-3.5 text-xs cursor-pointer`}
          >
            Launch Beginner Start →
          </button>
        )}
      </div>
    </div>
  )

  return (
    <Modal
      open={open}
      title="Quick-Start Guide"
      headerContent={headerContent}
      size="wide"
      compact
      footer={footer}
      onClose={onClose}
      clsBtn={clsBtn}
    >
      {step === 0 ? (
        <div className="space-y-2.5">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white">
              Welcome to{' '}
              <span className="fm-brand-font text-lg sm:text-xl font-normal text-[#8ef5f8]">
                Fretboard Studio
              </span>{' '}
              — Your Complete Guitar Practice Suite
            </h3>
            <p className="mt-0.5 text-xs text-white/70 leading-snug">
              Everything you need to learn the neck, master chords, build speed
              with animated TAB, and jam live over a real acoustic studio
              drummer.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-[color:var(--accent-root)]/35 bg-[color:var(--accent-root)]/[0.08] p-2.5">
              <div className="text-xs font-bold text-[#7ef0f4]">
                1. Interactive Neck &amp; 7 Modes
              </div>
              <p className="mt-0.5 text-[11px] text-white/70 leading-snug">
                Tap any glowing dot to hear electric guitar notes across 14
                keys, Standard or Drop D, 1–4 boxes, or Full Neck.
              </p>
            </div>

            <div className="rounded-xl border border-[color:var(--accent-character)]/35 bg-[color:var(--accent-character)]/[0.08] p-2.5">
              <div className="text-xs font-bold text-[color:var(--accent-character-glow)]">
                2. Fullscreen Virtual Drummer &amp; Daily Jam
              </div>
              <p className="mt-0.5 text-[11px] text-white/70 leading-snug">
                Real studio WAV drums with 5-4-3-2-1 count-in, Intro → Verse →
                Chorus → Breakdown fills, key-locked bass &amp; rotating BPMs.
              </p>
            </div>

            <div className="rounded-xl border border-white/12 bg-white/[0.04] p-2.5">
              <div className="text-xs font-bold text-white">
                3. 12-Key Chords Explorer
              </div>
              <p className="mt-0.5 text-[11px] text-white/70 leading-snug">
                Basic C–B chords up the neck plus CAGED barre shapes, 7ths,
                m7add9 &amp; jazz voicings with finger or note labels.
              </p>
            </div>

            <div className="rounded-xl border border-white/12 bg-white/[0.04] p-2.5">
              <div className="text-xs font-bold text-white">
                4. Daily Riff &amp; 55+ TAB Lessons
              </div>
              <p className="mt-0.5 text-[11px] text-white/70 leading-snug">
                Animated SVG TAB with 50%–125% speed, guitar amp tones, daily
                riff rolls, and saved favorites.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="grid grid-cols-1 sm:grid-cols-[1.22fr_1fr] gap-2.5 items-stretch">
          <div className="flex flex-col justify-between gap-2">
            <MiniFretboardDiagram />
            <div className="rounded-xl border border-white/10 bg-[#070d16]/80 px-2.5 py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px]">
              <span className="font-semibold uppercase tracking-wider text-white/45">
                TAB Symbols:
              </span>
              {TAB_SYMBOL_CHEATSHEET.map((item) => (
                <span key={item.symbol} className="text-white/70">
                  <strong className="font-mono text-[#7ef0f4]">
                    {item.symbol}
                  </strong>{' '}
                  {item.name}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-1.5">
            <MiniTabDiagram />

            <div className="grid grid-cols-2 gap-1.5">
              <div className="rounded-lg border border-[color:var(--accent-root)]/30 bg-[color:var(--accent-root)]/[0.08] px-2 py-1.5 flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, #35dfe5, #179da2)',
                  }}
                />
                <div className="min-w-0 leading-tight">
                  <div className="text-[11px] font-bold text-[#7ef0f4]">
                    Root Note
                  </div>
                  <div className="text-[10px] text-white/60 truncate">
                    Home anchor
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[color:var(--accent-character)]/30 bg-[color:var(--accent-character)]/[0.08] px-2 py-1.5 flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, #fcc558, #e58e26)',
                  }}
                />
                <div className="min-w-0 leading-tight">
                  <div className="text-[11px] font-bold text-[color:var(--accent-character-glow)]">
                    Flavor Note
                  </div>
                  <div className="text-[10px] text-white/60 truncate">
                    Mode signature
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="grid grid-cols-1 sm:grid-cols-[1.24fr_1fr] gap-2.5 items-stretch">
          <MiniJamStageDiagram />

          <div className="flex flex-col justify-between gap-1.5">
            <div className="rounded-xl border border-[color:var(--accent-root)]/30 bg-[color:var(--accent-root)]/[0.08] px-2.5 py-1.5">
              <div className="text-xs font-bold text-[#7ef0f4]">
                One-Handed Pause &amp; Loop Hotspots
              </div>
              <p className="text-[11px] text-white/70 leading-snug">
                Tap the left third or center to <strong>Pause / Resume</strong>{' '}
                where you are. Tap the right third to hold{' '}
                <strong>Loop Section</strong> — unlooping finishes the bar &amp;
                fill smoothly into the next part.
              </p>
            </div>

            <div className="rounded-xl border border-[color:var(--accent-character)]/30 bg-[color:var(--accent-character)]/[0.08] px-2.5 py-1.5">
              <div className="text-xs font-bold text-[color:var(--accent-character-glow)]">
                Daily Jam &amp; Live Controls
              </div>
              <p className="text-[11px] text-white/70 leading-snug">
                Rotates genres &amp; BPMs throughout the day. Slide the top{' '}
                <strong>BPM bar</strong>, roll <strong>↻ New Jam</strong>,
                toggle key-locked <strong>Bass</strong>, or tap any bottom
                section to jump.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
              <div className="text-xs font-bold text-white">
                Instant Neck ↔ Stage Toggle + Wake Lock
              </div>
              <p className="text-[11px] text-white/65 leading-snug">
                Flip top-left between <strong>Neck</strong> and{' '}
                <strong>Stage</strong> without stopping the drums. Your screen
                stays awake automatically while jamming.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <h3 className="text-sm sm:text-base font-bold text-white">
              Choose How You&apos;d Like to Start
            </h3>
            <span className="text-[11px] text-white/55">
              Reopen this guide anytime with the{' '}
              <strong className="text-[#7ef0f4]">? Guide</strong> button.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-[color:var(--accent-root)]/45 bg-gradient-to-b from-[color:var(--accent-root)]/15 to-[#0b1422] p-3 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-sm font-bold text-white">
                    Beginner Start
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[color:var(--accent-root)]/25 text-[#7ef0f4] border border-[color:var(--accent-root)]/45">
                    Guided
                  </span>
                </div>

                <p className="mt-1 text-xs text-white/75 leading-snug">
                  A Minor Pentatonic in 1 easy box (frets 5–8) slowed to 75%
                  with an interactive Studio Tour.
                </p>
              </div>

              <button
                type="button"
                onClick={onStartBeginner}
                className={`${clsBtnPrimary} w-full justify-center py-1.5 text-xs cursor-pointer`}
              >
                Beginner Start →
              </button>
            </div>

            <div className="rounded-2xl border border-[color:var(--accent-character)]/45 bg-gradient-to-b from-[color:var(--accent-character)]/14 to-[#0b1422] p-3 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-sm font-bold text-white">
                    Daily Jam Stage
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[color:var(--accent-character)]/20 text-[color:var(--accent-character-glow)] border border-[color:var(--accent-character)]/45">
                    Drummer
                  </span>
                </div>

                <p className="mt-1 text-xs text-white/75 leading-snug">
                  Jump straight into the fullscreen Virtual Drummer with
                  5-4-3-2-1 countdown, real studio kit &amp; fills.
                </p>
              </div>

              <button
                type="button"
                onClick={onStartDailyJam}
                className="w-full inline-flex items-center justify-center rounded-xl border border-[color:var(--accent-character-glow)]/55 bg-[color:var(--accent-character)]/20 hover:bg-[color:var(--accent-character)]/30 px-3 py-1.5 text-xs font-bold text-[color:var(--accent-character-glow)] transition-colors cursor-pointer"
              >
                Launch Daily Jam →
              </button>
            </div>

            <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-3 flex flex-col justify-between gap-2.5">
              <div>
                <div className="text-sm font-bold text-white">
                  Enter Studio Home
                </div>
                <p className="mt-1 text-xs text-white/70 leading-snug">
                  Browse 12-key Chords, Daily Riff, 55+ Lessons &amp; Drills,
                  all 7 music styles, and the 7 guitar modes.
                </p>
              </div>

              <button
                type="button"
                onClick={onExploreHome}
                className={`${clsBtn} w-full justify-center py-1.5 text-xs cursor-pointer`}
              >
                Enter Studio Home
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
