// src/components/StudioTourOverlay.tsx

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  computeTourCardPosition,
  STUDIO_TOUR_STEPS,
  type SimpleRect,
  type StudioTourStep,
} from '../utils/onboarding'

export type StudioTourOverlayProps = {
  open: boolean
  /** Passing activeExercise presence forces re-evaluation of available steps when exercise bar mounts/unmounts */
  hasActiveExercise: boolean
  onFinish: () => void
  onSkip: () => void
  clsBtn: string
  clsBtnPrimary: string
}

const SPOTLIGHT_PAD = 6

function measureTarget(step: StudioTourStep): SimpleRect | null {
  const el = document.querySelector<HTMLElement>(`[data-tour="${step.id}"]`)
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (r.width <= 0 || r.height <= 0) return null
  return {
    left: Math.max(2, r.left - SPOTLIGHT_PAD),
    top: Math.max(2, r.top - SPOTLIGHT_PAD),
    width: Math.min(window.innerWidth - 4, r.width + SPOTLIGHT_PAD * 2),
    height: Math.min(window.innerHeight - 4, r.height + SPOTLIGHT_PAD * 2),
  }
}

export function StudioTourOverlay({
  open,
  hasActiveExercise,
  onFinish,
  onSkip,
  clsBtn,
  clsBtnPrimary,
}: StudioTourOverlayProps) {
  const [stepIndex, setStepIndex] = useState<number>(0)
  const [targetRect, setTargetRect] = useState<SimpleRect | null>(null)
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }))
  const cardRef = useRef<HTMLDivElement>(null)
  const [cardSize, setCardSize] = useState<{ w: number; h: number }>({
    w: 350,
    h: 175,
  })

  // Filter to steps whose target element exists in the current studio layout
  const availableSteps = useMemo(() => {
    if (!open || typeof document === 'undefined') return []
    return STUDIO_TOUR_STEPS.filter(
      (s) =>
        hasActiveExercise ||
        (s.id !== 'play-controls' &&
          s.id !== 'tab-strip' &&
          s.id !== 'practice-controls'),
    )
  }, [open, hasActiveExercise])

  const safeIndex = Math.max(
    0,
    Math.min(Math.max(0, availableSteps.length - 1), stepIndex),
  )
  const activeStep = availableSteps[safeIndex] ?? null

  useEffect(() => {
    if (open) {
      setStepIndex(0)
    }
  }, [open])

  const updateGeometry = useCallback(() => {
    if (!open || !activeStep) return
    setViewport({ w: window.innerWidth, h: window.innerHeight })
    setTargetRect(measureTarget(activeStep))
  }, [open, activeStep])

  useLayoutEffect(() => {
    if (!open || !activeStep) return
    updateGeometry()
    const raf = window.requestAnimationFrame(updateGeometry)
    const timer = window.setTimeout(updateGeometry, 120)
    const el = document.querySelector<HTMLElement>(
      `[data-tour="${activeStep.id}"]`,
    )
    const ro =
      typeof ResizeObserver !== 'undefined' && el
        ? new ResizeObserver(() => updateGeometry())
        : null
    if (ro && el) ro.observe(el)
    window.addEventListener('resize', updateGeometry)
    window.addEventListener('scroll', updateGeometry, true)
    return () => {
      window.cancelAnimationFrame(raf)
      window.clearTimeout(timer)
      ro?.disconnect()
      window.removeEventListener('resize', updateGeometry)
      window.removeEventListener('scroll', updateGeometry, true)
    }
  }, [open, activeStep, updateGeometry])

  useLayoutEffect(() => {
    if (!open || !cardRef.current) return
    const r = cardRef.current.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) {
      setCardSize((prev) =>
        Math.abs(prev.w - r.width) > 2 || Math.abs(prev.h - r.height) > 2
          ? { w: r.width, h: r.height }
          : prev,
      )
    }
  }, [open, safeIndex, targetRect])

  useEffect(() => {
    if (!open) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onSkip()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        if (safeIndex >= availableSteps.length - 1) {
          onFinish()
        } else {
          setStepIndex((i) => Math.min(availableSteps.length - 1, i + 1))
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setStepIndex((i) => Math.max(0, i - 1))
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, safeIndex, availableSteps.length, onFinish, onSkip])

  if (!open || !activeStep) return null

  const isFirst = safeIndex === 0
  const isLast = safeIndex === availableSteps.length - 1

  const rect: SimpleRect = targetRect ?? {
    left: Math.max(12, viewport.w / 2 - 120),
    top: Math.max(12, viewport.h / 2 - 40),
    width: 240,
    height: 80,
  }

  const cardPos = computeTourCardPosition({
    target: rect,
    cardWidth: Math.min(360, viewport.w - 24),
    cardHeight: cardSize.h,
    viewportWidth: viewport.w,
    viewportHeight: viewport.h,
    preferred: activeStep.preferredPlacement,
  })

  const rightEdge = Math.min(viewport.w, rect.left + rect.width)
  const bottomEdge = Math.min(viewport.h, rect.top + rect.height)
  const scrimColor = 'rgba(3, 7, 15, 0.72)'

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-none"
      role="dialog"
      aria-modal="false"
      aria-label={`Studio Tour: ${activeStep.title}`}
    >
      {/* 4-panel scrim framing the spotlighted element so it stays bright and optionally clickable */}
      <div
        className="fixed left-0 right-0 top-0 pointer-events-auto transition-all duration-200"
        style={{
          height: `${Math.max(0, rect.top)}px`,
          backgroundColor: scrimColor,
        }}
        aria-hidden="true"
      />
      <div
        className="fixed left-0 right-0 bottom-0 pointer-events-auto transition-all duration-200"
        style={{
          top: `${bottomEdge}px`,
          backgroundColor: scrimColor,
        }}
        aria-hidden="true"
      />
      <div
        className="fixed left-0 pointer-events-auto transition-all duration-200"
        style={{
          top: `${Math.max(0, rect.top)}px`,
          height: `${Math.max(0, bottomEdge - rect.top)}px`,
          width: `${Math.max(0, rect.left)}px`,
          backgroundColor: scrimColor,
        }}
        aria-hidden="true"
      />
      <div
        className="fixed right-0 pointer-events-auto transition-all duration-200"
        style={{
          top: `${Math.max(0, rect.top)}px`,
          height: `${Math.max(0, bottomEdge - rect.top)}px`,
          left: `${rightEdge}px`,
          backgroundColor: scrimColor,
        }}
        aria-hidden="true"
      />

      {/* Luminous teal spotlight border around the active target */}
      <div
        className={`fixed rounded-xl border-2 border-[#3ad6dc] transition-all duration-200 ${
          activeStep.allowTargetInteraction
            ? 'pointer-events-none'
            : 'pointer-events-auto'
        }`}
        style={{
          left: `${rect.left}px`,
          top: `${rect.top}px`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
          boxShadow:
            '0 0 0 2px rgba(40, 211, 217, 0.25), 0 0 24px rgba(40, 211, 217, 0.45)',
        }}
        aria-hidden="true"
      />

      {/* Floating Tour Callout Card */}
      <div
        ref={cardRef}
        className="fixed pointer-events-auto w-[min(360px,calc(100vw-24px))] rounded-2xl border border-[#3ad6dc]/45 p-3.5 shadow-2xl backdrop-blur-xl transition-all duration-200"
        style={{
          left: `${cardPos.left}px`,
          top: `${cardPos.top}px`,
          background:
            'linear-gradient(180deg, rgba(16, 28, 46, 0.97) 0%, rgba(9, 16, 28, 0.99) 100%)',
          boxShadow:
            'inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 20px 50px rgba(0, 0, 0, 0.7)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[color:var(--accent-root)]/20 text-[#7ef0f4] border border-[color:var(--accent-root)]/40">
            Studio Tour · {safeIndex + 1} of {availableSteps.length}
          </span>

          <button
            type="button"
            onClick={onSkip}
            className="text-[11px] font-medium text-white/50 hover:text-white transition-colors cursor-pointer"
          >
            Skip tour
          </button>
        </div>

        <h3 className="mt-2 text-sm font-bold text-white tracking-tight">
          {activeStep.title}
        </h3>
        <p className="mt-1 text-xs text-white/75 leading-relaxed">
          {activeStep.body}
        </p>

        {activeStep.tip ? (
          <div className="mt-2 rounded-lg border border-[color:var(--accent-character)]/35 bg-[color:var(--accent-character)]/10 px-2.5 py-1.5 text-[11px] font-medium text-[color:var(--accent-character-glow)]">
            {activeStep.tip}
          </div>
        ) : null}

        <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
          {/* Progress dots */}
          <div className="flex items-center gap-1" aria-hidden="true">
            {availableSteps.map((s, idx) => (
              <span
                key={s.id}
                className={`h-1.5 rounded-full transition-all ${
                  idx === safeIndex
                    ? 'w-4 bg-[#3ad6dc]'
                    : idx < safeIndex
                      ? 'w-1.5 bg-[#3ad6dc]/50'
                      : 'w-1.5 bg-white/20'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {!isFirst ? (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className={`${clsBtn} !py-1 !px-2.5 text-xs cursor-pointer`}
              >
                ← Back
              </button>
            ) : null}

            {!isLast ? (
              <button
                type="button"
                onClick={() =>
                  setStepIndex((i) =>
                    Math.min(availableSteps.length - 1, i + 1),
                  )
                }
                className={`${clsBtnPrimary} !py-1 !px-3 text-xs cursor-pointer`}
              >
                Next →
              </button>
            ) : (
              <button
                type="button"
                onClick={onFinish}
                className={`${clsBtnPrimary} !py-1 !px-3 text-xs cursor-pointer`}
              >
                Done — Let&apos;s Play!
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
