// src/components/AppSplashScreen.tsx
//
// Cinematic launch loader for Fretboard Studio:
// 1. Fades the Obsidian Pick emblem in from pure black
// 2. Reveals the "Fretboard Studio" wordmark (Edu VIC WA NT Hand)
// 3. Presents "New User Onboarding" and "Enter the Studio"

import { useEffect, useState } from 'react'

export type AppSplashScreenProps = {
  onStartOnboarding: () => void
  onEnterStudio: () => void
}

export function AppSplashScreen({
  onStartOnboarding,
  onEnterStudio,
}: AppSplashScreenProps) {
  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(() => {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return 3
    }
    return 0
  })

  useEffect(() => {
    if (phase === 3) return

    const t1 = window.setTimeout(() => setPhase((p) => (p < 1 ? 1 : p)), 120)
    const t2 = window.setTimeout(() => setPhase((p) => (p < 2 ? 2 : p)), 1400)
    const t3 = window.setTimeout(() => setPhase(3), 2450)

    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
    }
  }, [phase])

  const showLogo = phase >= 1
  const showTitle = phase >= 2
  const showActions = phase >= 3

  return (
    <div
      onClick={() => {
        if (phase < 3) setPhase(3)
      }}
      aria-label="Fretboard Studio launch screen"
      className="relative h-screen w-full overflow-hidden bg-[#03060a] text-white flex flex-col items-center justify-center px-6 py-4 select-none"
    >
      {/* Subtle studio ambient glow that blooms softly behind the pick */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 ease-out ${
          showLogo ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(520px 320px at 50% 42%, rgba(31, 164, 169, 0.14), transparent 68%), radial-gradient(420px 260px at 54% 52%, rgba(242, 165, 65, 0.08), transparent 64%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-xl">
        {/* PHASE 1: OBSIDIAN PICK LOGO FADES IN FROM BLACK */}
        <div
          className={`transition-all duration-1000 ease-out ${
            showLogo
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-90 translate-y-2'
          }`}
        >
          <div className="w-24 h-24 sm:w-32 sm:h-32 lg:w-44 lg:h-44 rounded-3xl overflow-hidden border border-white/14 bg-[#070d16] shadow-[0_0_60px_rgba(40,211,217,0.22),0_18px_48px_rgba(0,0,0,0.75)]">
            <img
              src="/Icon.png"
              alt="Fretboard Studio"
              className="w-full h-full object-cover"
              draggable={false}
            />
          </div>
        </div>

        {/* PHASE 2: HANDWRITTEN "FRETBOARD STUDIO" LEFT-TO-RIGHT GRADIENT WIPE */}
        <div className="mt-3 sm:mt-5">
          <h1
            className={`fm-brand-font px-2 text-4xl sm:text-5xl lg:text-6xl font-normal tracking-wide text-white/95 leading-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)] ${
              showTitle ? 'fm-wipe-reveal' : 'fm-wipe-hidden'
            }`}
          >
            Fretboard Studio
          </h1>
          <p
            className={`mt-1 text-[11px] sm:text-xs font-medium tracking-[0.16em] uppercase text-white/50 transition-opacity duration-700 delay-300 ${
              showTitle ? 'opacity-100' : 'opacity-0'
            }`}
          >
            Guitar Neck · 12-Key Chords · Daily Riffs · Virtual Drummer
          </p>
        </div>

        {/* PHASE 3: TWO CLEAR ENTRY CHOICES */}
        <div
          className={`mt-4 sm:mt-6 flex items-center justify-center gap-3 flex-wrap transition-all duration-700 ease-out ${
            showActions
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-3 pointer-events-none'
          }`}
        >
          <button
            type="button"
            tabIndex={showActions ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation()
              onStartOnboarding()
            }}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/18 bg-white/[0.06] hover:border-[color:var(--accent-root)]/55 hover:bg-[color:var(--accent-root)]/14 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white/90 hover:text-white transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-root)]"
          >
            <span>New User Onboarding</span>
          </button>

          <button
            type="button"
            tabIndex={showActions ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation()
              onEnterStudio()
            }}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#3ce2e8]/55 bg-gradient-to-b from-[#2cd4da] to-[#1aa3a8] hover:brightness-105 px-6 py-2.5 text-xs sm:text-sm font-extrabold text-[#041418] shadow-[0_8px_28px_rgba(40,211,217,0.34)] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ef5f8]"
          >
            <span>Enter the Studio</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>

        {/* Version stamp in normal flow with clean breathing room so it never collides with buttons */}
        <span
          className={`mt-4 sm:mt-6 text-[11px] font-mono tracking-widest text-white/35 transition-opacity duration-700 ${
            showActions ? 'opacity-100' : 'opacity-0'
          }`}
        >
          v{__APP_VERSION__}
        </span>
      </div>
    </div>
  )
}
