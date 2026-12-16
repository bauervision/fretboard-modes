// src/components/OnboardingModal.tsx

import { useEffect, useState } from 'react'
import { Modal } from './Modal'
import { TAB_SYMBOL_CHEATSHEET } from '../utils/onboarding'

export type OnboardingModalProps = {
  open: boolean
  onClose: () => void
  onStartBeginner: () => void
  onStartStudioTour: () => void
  onExploreHome: () => void
  clsBtn: string
  clsBtnPrimary: string
}

const STEPS = [
  { id: 0, shortLabel: '1. Welcome' },
  { id: 1, shortLabel: '2. Read the Neck' },
  { id: 2, shortLabel: '3. TAB & Play' },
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

export function OnboardingModal({
  open,
  onClose,
  onStartBeginner,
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
              Welcome to Fretboard Modes — Your Interactive Guitar Neck
            </h3>
            <p className="mt-0.5 text-xs text-white/70 leading-snug">
              See exactly where to put your fingers on the guitar neck, tap any
              note to hear it, and practice at your own pace — no music theory
              required.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[color:var(--accent-root)]/30 bg-[color:var(--accent-root)]/[0.08] p-2.5">
              <div className="text-xs font-bold text-[#7ef0f4]">
                1. Follow the Dots
              </div>
              <p className="mt-1 text-[11px] text-white/70 leading-snug">
                Every glowing dot belongs to the key. Stay on the lit dots and
                everything sounds good together.
              </p>
            </div>

            <div className="rounded-xl border border-white/12 bg-white/[0.04] p-2.5">
              <div className="text-xs font-bold text-white">
                2. Tap Any Dot to Hear It
              </div>
              <p className="mt-1 text-[11px] text-white/70 leading-snug">
                Click or tap any glowing note on the neck to hear how it sounds
                on an electric guitar.
              </p>
            </div>

            <div className="rounded-xl border border-[color:var(--accent-character)]/30 bg-[color:var(--accent-character)]/[0.08] p-2.5">
              <div className="text-xs font-bold text-[color:var(--accent-character-glow)]">
                3. Slow Down &amp; Jam
              </div>
              <p className="mt-1 text-[11px] text-white/70 leading-snug">
                Hit Play on any exercise, drop speed to 50%, and turn on the
                built-in drummer when ready.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#070d16]/75 px-3 py-2 text-[11px] text-white/70">
            <strong className="text-white">
              Already know your way around?
            </strong>{' '}
            Skip anytime — you can reopen this guide whenever you want using the{' '}
            <strong className="text-[#7ef0f4]">? Guide</strong> button.
          </div>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="grid grid-cols-1 sm:grid-cols-[1.28fr_1fr] gap-2.5 items-stretch">
          <MiniFretboardDiagram />

          <div className="flex flex-col justify-between gap-1.5">
            <div className="rounded-xl border border-[color:var(--accent-root)]/30 bg-[color:var(--accent-root)]/[0.08] px-2.5 py-1.5 flex items-center gap-2.5">
              <span
                className="w-3.5 h-3.5 rounded-full shrink-0"
                style={{
                  background: 'linear-gradient(135deg, #35dfe5, #179da2)',
                  boxShadow: '0 0 8px rgba(40,211,217,0.55)',
                }}
              />
              <div className="min-w-0 leading-tight">
                <div className="text-xs font-bold text-[#7ef0f4]">
                  Home Note (Root)
                </div>
                <div className="text-[11px] text-white/65">
                  Your anchor — start &amp; end phrases here.
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[color:var(--accent-character)]/30 bg-[color:var(--accent-character)]/[0.08] px-2.5 py-1.5 flex items-center gap-2.5">
              <span
                className="w-3.5 h-3.5 rounded-full shrink-0"
                style={{
                  background: 'linear-gradient(135deg, #fcc558, #e58e26)',
                  boxShadow: '0 0 8px rgba(242,165,65,0.5)',
                }}
              />
              <div className="min-w-0 leading-tight">
                <div className="text-xs font-bold text-[color:var(--accent-character-glow)]">
                  Flavor Note
                </div>
                <div className="text-[11px] text-white/65">
                  Gives each style or mode its signature mood.
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 flex items-center gap-2.5">
              <span
                className="w-3.5 h-3.5 rounded-full shrink-0"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              />
              <div className="min-w-0 leading-tight">
                <div className="text-xs font-bold text-white">
                  Safe Scale Notes (Hand Box)
                </div>
                <div className="text-[11px] text-white/65">
                  Notes right under your hand — play these first.
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1.5 flex items-center gap-2.5">
              <span className="w-3.5 h-3.5 rounded-full border border-white/40 shrink-0" />
              <div className="min-w-0 leading-tight">
                <div className="text-xs font-bold text-white/80">
                  Dimmed Notes (Rest of Neck)
                </div>
                <div className="text-[11px] text-white/60">
                  Same scale on other frets when you roam.
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="grid grid-cols-1 sm:grid-cols-[1.22fr_1fr] gap-2.5 items-stretch">
          <div className="flex flex-col justify-between gap-2">
            <MiniTabDiagram />

            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
              <div className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1.5 leading-tight">
                <div className="font-bold text-[#7ef0f4]">▶ Slow Down</div>
                <div className="text-white/60 mt-0.5">
                  Drop to 50%–75% speed
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1.5 leading-tight">
                <div className="font-bold text-white">🥁 Drums</div>
                <div className="text-white/60 mt-0.5">Jam or mute Gtr part</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1.5 leading-tight">
                <div className="font-bold text-white">1 Pos Box</div>
                <div className="text-white/60 mt-0.5">
                  Stay in one 4-fret area
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#070d16]/80 px-3 py-2.5 flex flex-col justify-between">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-white/50 mb-1.5">
              Quick TAB Symbols Cheat Sheet
            </div>
            <div className="flex-1 flex flex-col justify-between gap-1.5">
              {TAB_SYMBOL_CHEATSHEET.map((item) => (
                <div
                  key={item.symbol}
                  className="flex items-baseline gap-2 text-[11px] leading-snug"
                >
                  <span className="w-8 font-mono font-bold text-[#7ef0f4] shrink-0">
                    {item.symbol}
                  </span>
                  <div className="min-w-0">
                    <span className="text-white font-semibold">
                      {item.name}
                    </span>{' '}
                    <span className="text-white/55">— {item.plain}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm sm:text-base font-bold text-white">
              Choose How You&apos;d Like to Start
            </h3>
            <span className="text-[11px] text-white/55">
              Not sure what to pick? Beginner Start sets everything up for you.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-[color:var(--accent-root)]/45 bg-gradient-to-b from-[color:var(--accent-root)]/15 to-[#0b1422] p-3 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">
                    Beginner Start
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[color:var(--accent-root)]/25 text-[#7ef0f4] border border-[color:var(--accent-root)]/45">
                    Recommended
                  </span>
                </div>

                <p className="mt-1.5 text-xs text-white/75 leading-snug">
                  Starts on{' '}
                  <strong className="text-white">A Minor Pentatonic</strong> —
                  the #1 easiest guitar scale (just 2 notes per string in frets
                  5–8) with a slow, clean up-and-down walk.
                </p>

                <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                  <span className="px-2 py-0.5 rounded-md bg-white/8 text-white/80">
                    Standard Tuning
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white/8 text-white/80">
                    1 Hand Box (Frets 5–8)
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white/8 text-[#7ef0f4]">
                    Slowed to 75%
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onStartBeginner}
                className={`${clsBtnPrimary} w-full justify-center py-1.5 text-xs cursor-pointer`}
              >
                Launch Beginner Start →
              </button>
            </div>

            <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-3 flex flex-col justify-between gap-2.5">
              <div>
                <div className="text-sm font-bold text-white">
                  Explore the Home Screen
                </div>
                <p className="mt-1.5 text-xs text-white/70 leading-snug">
                  Browse all 7 genre jams (Classic Rock, Jazz, Funk, Metalcore,
                  Grunge, 80s Rock, Nu Metal), try the Technique Lab, or pick
                  any of the 7 guitar modes directly.
                </p>
              </div>

              <button
                type="button"
                onClick={onExploreHome}
                className={`${clsBtn} w-full justify-center py-1.5 text-xs cursor-pointer`}
              >
                Go to Home Screen
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
