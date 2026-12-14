// src/components/SplashScreen.tsx

import * as React from 'react'
import { startTransition } from 'react'

export type SplashScreenProps = {
  onDoneAction: () => void
  durationMs?: number
}

export function SplashScreen({
  onDoneAction,
  durationMs = 1600,
}: SplashScreenProps) {
  const dismissedRef = React.useRef(false)

  const finish = React.useCallback(() => {
    if (dismissedRef.current) return
    dismissedRef.current = true
    startTransition(() => onDoneAction())
  }, [onDoneAction])

  React.useEffect(() => {
    const t = window.setTimeout(finish, durationMs + 60)
    const onKeyDown = () => finish()

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [durationMs, finish])

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center cursor-pointer select-none"
      style={{ backgroundColor: 'var(--bg-fretboard)' }}
      aria-label="Fretboard Modes splash screen"
      onClick={finish}
    >
      <div className="flex flex-col items-center gap-4">
        <img
          src="/Logo.png"
          alt="Fretboard Modes"
          className="fm-splash-logo w-[min(520px,30vw)] h-auto select-none"
          draggable={false}
        />
        <span className="text-xs tracking-wide text-white/35">
          Click or press any key to skip
        </span>
      </div>
    </div>
  )
}
